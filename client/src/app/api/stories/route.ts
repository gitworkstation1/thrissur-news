import { NextResponse, type NextRequest } from "next/server";
import { fetchArticles } from "@/lib/api";

// Published stories for the reader's browser (search, section previews, filters), fetched through our own address.
// Asking the news server directly from the page is blocked by some ad blockers and privacy browsers.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const number = (name: string, fallback: number, max: number) => Math.min(max, Math.max(1, parseInt(q.get(name) || "") || fallback));
  try {
    const data = await fetchArticles(
      q.get("category") || "All",
      (q.get("search") || "").slice(0, 100),
      number("page", 1, 1000),
      number("limit", 10, 50),
      "published",
      q.get("ward") || "All Places",
      q.get("isBreaking") === "true" || undefined,
      q.get("date") || undefined,
    );
    return NextResponse.json(data, { headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } });
  } catch {
    return NextResponse.json({ error: "The news server didn't answer." }, { status: 502 });
  }
}
