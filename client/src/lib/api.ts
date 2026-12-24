import { Article } from './types';

// ⚡ BULLETPROOF URL CLEANER
// We strip out any trailing "/api" so it doesn't double-stack with your fetch functions!
import { API_BASE } from './site';
const API_URL = API_BASE;

// Leave the rest of your file (fetchArticles, etc.) exactly as it is below this line!

// One readable sentence for whatever went wrong, instead of raw server text
async function send(url: string, options: RequestInit): Promise<any> {
  let res: Response;
  try {
    res = await fetch(url, { credentials: 'include', ...options });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  if (res.ok) return await res.json();
  const data = await res.json().catch(() => null);
  if (res.status === 401) throw new Error('Your sign-in has ended. Log out and sign in again.');
  const reason = [data?.details].flat().filter(Boolean).join('. ') || data?.message || data?.error;
  throw new Error(data?.message && data?.error ? `${data.message}: ${data.error}` : reason || "The server didn't accept this. Try again in a minute.");
}
const asJson = (method: string, body: unknown): RequestInit => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// 1. Fetch Articles (Now handles category, ward, breaking status, and date)
export async function fetchArticles(
  category: string = 'All', 
  search: string = '', 
  page: number = 1, 
  limit: number = 10,
  status: string = 'published', // Defaults to safe public viewing
  ward: string = 'All Places',  // Brought ward back!
  isBreaking?: boolean,         // <-- NEW: Added breaking parameter
  date?: string,                 // <-- NEW: Added date parameter
  isAdmin: boolean = false
): Promise<{ articles: Article[], totalPages: number, currentPage: number, total?: number }> {
  
  // Readers' browsers go through our own address; the server and the dashboard ask the news server directly
  let url = typeof window !== "undefined" && !isAdmin && status === "published" ? "/api/stories" : `${API_URL}/api/news`;
  
  const params = new URLSearchParams();
  if (category && category !== 'All') params.append('category', category);
  if (search) params.append('search', search);
  if (ward && ward !== 'All Places') params.append('ward', ward); 
  
  // --- NEW FILTERS ---
  if (isBreaking) params.append('isBreaking', 'true');
  if (date) params.append('date', date);
  // -------------------

  params.append('page', page.toString());
  params.append('limit', limit.toString());
  params.append('status', status); 

  url += `?${params.toString()}`;

  // FIX: Applied Option B (ISR) - Cache for 60 seconds on public pages
  const fetchOptions = isAdmin 
    ? { cache: 'no-store' as RequestCache } 
    : { next: { revalidate: 60 } };

  const res = await fetch(url, fetchOptions);
  
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || 'Failed to fetch articles');
  }

  return await res.json();
}

// 2. Fetch a Single Article by ID
export async function fetchArticleById(
  id: string, 
  isEditing: boolean = false // ⚡ NEW: Toggle to bypass cache for admins
): Promise<Article> {
  
  // Admins get fresh data instantly (no-store). Readers get the 60s cache.
  const fetchOptions = isEditing 
    ? { cache: 'no-store' as RequestCache } 
    : { next: { revalidate: 60 } };

  const res = await fetch(`${API_URL}/api/news/${id}`, fetchOptions);
  
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || `Failed to fetch article: ${res.status}`);
  }
  
  return await res.json();
}

// 3. Create Article (Tunnel)
export async function createArticle(articleData: Partial<Article>): Promise<any> {
  return send('/backend/news', asJson('POST', articleData));
}

// 4. Update Article (Tunnel)
export async function updateArticle(id: string, articleData: Partial<Article>): Promise<Article> {
  return send(`/backend/news/${id}`, asJson('PUT', articleData));
}

// 5. Delete Article (Tunnel)
export async function deleteArticle(id: string): Promise<{ message: string }> {
  return send(`/backend/news/${id}`, { method: 'DELETE' });
}

// 6. Upload Image (Tunnel)
export async function uploadImage(file: File, headline: string): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('headline', headline || 'Untitled-Story');
  return (await send('/backend/media/upload', { method: 'POST', body: formData })).url;
}


// 7. Fetch Admin Dashboard Stats
export async function fetchStats(): Promise<{ total: number, published: number, drafts: number, breaking: number }> {
  // KEPT AS OPTION A: Admins need live, uncached data for their dashboard stats
  const res = await fetch(`${API_URL}/api/news/stats`, { cache: 'no-store' });
  
  if (!res.ok) {
    throw new Error('Failed to fetch stats');
  }
  
  return await res.json();
}

// ==========================================
// 🧑‍💼 STAFF DIRECTORY API
// ==========================================

// 8. Fetch All Staff (Public/Uncached for accurate dashboard)
export async function fetchStaff(): Promise<any[]> {
  const res = await fetch(`${API_URL}/api/staff`, { cache: 'no-store' });
  if (!res.ok) throw new Error('Failed to fetch staff');
  return await res.json();
}

// 9. Create Staff Member (Tunnel)
export async function createStaffMember(staffData: { name: string; role: string; avatarUrl?: string }): Promise<any> {
  return send('/backend/staff', asJson('POST', staffData));
}

// 10. Delete Staff Member (Tunnel)
export async function deleteStaffMember(id: string): Promise<{ message: string }> {
  return send(`/backend/staff/${id}`, { method: 'DELETE' });
}


// ⚡ CATEGORY API ENDPOINTS

// Fetch all categories
export const fetchCategories = async () => {
  try {
    const res = await fetch(`${API_BASE}/api/categories`);
    if (!res.ok) throw new Error("Failed to fetch categories");
    return await res.json();
  } catch (error) {
    console.error("Error in fetchCategories:", error);
    return [];
  }
};

// Update a single category
export const updateCategory = (id: string, data: any) => send(`/api/admin/categories/${id}`, asJson('PUT', data));

// Seed initial categories
export const seedCategories = async (categories: any[]) => {
  try {
    const res = await fetch(`/api/admin/categories/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ categories })
    });
    if (!res.ok) throw new Error("Failed to seed categories");
    return await res.json();
  } catch (error) {
    console.error("Error in seedCategories:", error);
    throw error;
  }
};

// Create a new category
export const createCategory = (name: string, order = 0) => send('/api/admin/categories', asJson('POST', { name, order, isVisible: true }));

// Delete a category
export const deleteCategory = (id: string) => send(`/api/admin/categories/${id}`, { method: 'DELETE' });

// Reorder categories (Drag & Drop)
export const reorderCategories = (categories: { _id: string; order: number }[]) => send('/api/admin/categories/reorder/bulk', asJson('PUT', { categories }));

// Regions and app settings
export const saveRegions = (regions: any[]) => send('/api/regions/sync', asJson('POST', { regions }));
export const saveSettings = (settings: { tickerSpeed: number }) => send('/api/admin/settings', asJson('PUT', settings));
export async function fetchLive(name: 'regions' | 'settings' | 'categories'): Promise<any> {
  const res = await fetch(`${API_BASE}/api/${name}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to load ${name}`);
  return await res.json();
}
