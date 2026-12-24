import type { MetadataRoute } from "next";
import { fetchArticles } from "@/lib/api";
import { SITE_URL } from "@/lib/site";

// /sitemap.xml - helps Google find new stories quickly. Regenerated every 10 minutes.
export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/breaking-news`, changeFrequency: "hourly", priority: 0.8 },
    { url: `${SITE_URL}/obituary`, changeFrequency: "daily", priority: 0.6 },
    { url: `${SITE_URL}/shorts`, changeFrequency: "daily", priority: 0.5 },
    { url: `${SITE_URL}/about`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacy-policy`, changeFrequency: "yearly", priority: 0.1 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.1 },
  ];

  try {
    const { articles } = await fetchArticles("All", "", 1, 200, "published", "All Places");
    const storyPages: MetadataRoute.Sitemap = (articles || [])
      .filter((a: any) => a.category !== "Advertisement" && a.category !== "Shorts")
      .map((a: any) => ({
        url: `${SITE_URL}/full-coverage/${a._id}`,
        lastModified: a.updatedAt || a.createdAt,
        changeFrequency: "daily",
        priority: 0.7,
      }));
    return [...staticPages, ...storyPages];
  } catch {
    return staticPages;
  }
}
