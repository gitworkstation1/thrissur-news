import SearchClient from "@/components/sections/SearchClient";
import SidebarAd from "@/components/ad/SidebarAd"; // <-- Import the Sidebar Ad component
import { fetchArticles } from "@/lib/api";
import { DEFAULT_OG_IMAGE } from "@/lib/site";
import { Article } from "@/lib/types";

export const revalidate = 60; // <-- Phase 2: ISR Caching 

export const metadata = {
  title: "Search",
  description: "Search hyperlocal news and live updates in Thrissur.",
  alternates: { canonical: "/search" },
  openGraph: { title: "Search | Fides News", description: "Search hyperlocal news and live updates in Thrissur.", url: "/search", images: [DEFAULT_OG_IMAGE] },
};

export default async function SearchPage() {
  let data: { articles: Article[]; totalPages?: number; total?: number } = { articles: [] };
  let cleanArticles: Article[] = []; // Create a new array for the filtered news

  try {
    data = await fetchArticles("All", "", 1, 20);

    // THE FIX: Filter out Ads and Shorts on the server before sending to the client
    cleanArticles = (data.articles || []).filter(
      (article) => article.category !== "Advertisement" && article.category !== "Shorts"
    );
  } catch (err) {
    console.error("Failed to load articles for search", err);
  }

  return (
    <div className="pb-24 bg-page min-h-screen">
      {/* Pass the clean articles and the sidebar ad to the client! */}
      <SearchClient 
        initialArticles={cleanArticles}
        initialTotalPages={data.totalPages}
        initialTotal={data.total}
        sidebarAd={<SidebarAd />} 
      />
    </div>
  );
}