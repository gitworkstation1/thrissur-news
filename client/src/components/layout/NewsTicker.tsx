import { fetchArticles } from "@/lib/api";
import TickerClient from "./TickerClient";
import { API_BASE } from "@/lib/site";

export default async function NewsTicker() {
  let articles: any[] = [];
  let globalSpeed = 30; // ⚡ Fallback default speed
  
  try {
    // 1. Fetch a larger pool of recent articles
    const res = await fetchArticles("All", "", 1, 20, "published", "All Places");
    const allArticles = res.articles || [];

    // 2. Separate into priority buckets
    const adminSelected = allArticles.filter((a: any) => a.isTicker);
    const breakingNews = allArticles.filter((a: any) => a.isBreaking && !a.isTicker);

    // 3. Combine them
    const combinedTicker = [...adminSelected, ...breakingNews];

    // 4. Fallback: If nothing is selected, show the 8 latest
    articles = combinedTicker.length > 0 ? combinedTicker : allArticles.slice(0, 8);

    // ⚡ 5. Fetch the universal settings for the ticker speed
    // Cached for 60s like the rest of the site. 'no-store' here made EVERY page fully dynamic,
    // because the ticker sits in the root layout.
    const settingsRes = await fetch(`${API_BASE}/api/settings`, { next: { revalidate: 60 } });
    
    if (settingsRes.ok) {
      const settings = await settingsRes.json();
      if (settings?.tickerSpeed) {
        globalSpeed = settings.tickerSpeed;
      }
    }
    
  } catch (error) {
    console.error("Failed to fetch ticker data", error);
  }

  // Hide the ticker if the database is completely empty
  if (articles.length === 0) return null;

  return (
    <section aria-label="Latest headlines" className="ticker-bar w-full bg-black dark:bg-white text-white dark:text-black flex items-center h-11 overflow-hidden border-b border-line relative z-[35]">
      
      {/* --- FIXED BADGE ON LEFT --- */}
      <div className="absolute left-0 top-0 bottom-0 bg-brand text-white font-semibold text-xs max-md:text-sm md:text-xs px-3 md:px-5 flex items-center z-20 ">
        <span className="w-2 h-2 rounded-full bg-white mr-2 md:mr-3"></span>
        <span className="hidden md:inline">Latest News</span>
        <span className="md:hidden">Latest</span>
      </div>

      {/* --- SCROLLING CONTENT DELEGATED TO CLIENT COMPONENT --- */}
      {/* ⚡ Pass the global database speed into the client component */}
      <TickerClient articles={articles} initialSpeed={globalSpeed} />

    </section>
  );
}