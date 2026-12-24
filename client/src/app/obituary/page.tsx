import ObituaryWall from "@/components/sections/ObituaryWall";
import { fetchArticles } from "@/lib/api";

export const revalidate = 60;

export default async function ObituaryPage() {
  const notices = await fetchArticles("Obituary", "", 1, 20, "published", "All Places")
    .then((r) => r.articles || [])
    .catch(() => null); // server asleep: the browser asks again
  return <ObituaryWall initial={notices} />;
}
