import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { API_BASE } from "@/lib/site";

// Sends the dashboard's section and settings changes to the news server together with the admin cookie.
// The browser can't do that itself, because the server is on another address.
const ALLOWED = new Set(["categories", "settings"]);

async function forward(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  if (!ALLOWED.has(path[0])) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const token = (await cookies()).get("admin_token")?.value;
  if (!token) return NextResponse.json({ error: "Please log in again." }, { status: 401 });

  try {
    const body = request.method === "DELETE" ? undefined : await request.text();
    const res = await fetch(`${API_BASE}/api/${path.map(encodeURIComponent).join("/")}`, {
      method: request.method,
      headers: { "Content-Type": "application/json", Cookie: `admin_token=${token}` },
      body,
      cache: "no-store",
    });
    return new NextResponse(await res.text(), { status: res.status, headers: { "Content-Type": "application/json" } });
  } catch {
    return NextResponse.json({ error: "The news server didn't answer. Try again in a minute." }, { status: 502 });
  }
}

export { forward as POST, forward as PUT, forward as DELETE };
