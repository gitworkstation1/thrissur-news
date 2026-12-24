import { NextResponse } from "next/server";
import { API_BASE } from "@/lib/site";

// The section list and the area list for the menus, through our own address (see api/stories)
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (name !== "categories" && name !== "regions") return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const res = await fetch(`${API_BASE}/api/${name}`, { next: { revalidate: 60 } });
    if (!res.ok) throw new Error(String(res.status));
    return NextResponse.json(await res.json(), { headers: { "Cache-Control": "public, max-age=0, s-maxage=60" } });
  } catch {
    return NextResponse.json({ error: "The news server didn't answer." }, { status: 502 });
  }
}
