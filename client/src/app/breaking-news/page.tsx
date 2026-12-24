import BreakingNewsHub from "@/components/sections/BreakingNewsHub";
import { fetchArticles } from "@/lib/api";

export const revalidate = 60;

// The first stories are part of the page, so the lead picture starts loading straight away
export default async function BreakingNewsPage() {
  const articles = await fetchArticles("All", "", 1, 50, "published", "All Places", true)
    .then((r) => r.articles || [])
    .catch(() => null); // server asleep: the browser asks again
  return <BreakingNewsHub initialArticles={articles} />;
}
