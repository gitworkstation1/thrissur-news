import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// /robots.txt - keep admin and private pages out of search results
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard", "/login", "/saved", "/api/", "/backend/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
