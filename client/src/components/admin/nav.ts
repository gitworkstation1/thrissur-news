// Every dashboard section has its own address, so refresh, Back and bookmarks work
export type View = "library" | "ads" | "compose" | "obituary" | "staff" | "categories" | "regions" | "analytics" | "settings" | "edit" | "ad";

export const hrefFor = (view: View, extra: Record<string, string> = {}) => {
  if (view === "regions") return "/dashboard/regions";
  const q = new URLSearchParams({ ...(view === "library" ? {} : { view }), ...extra }).toString();
  return q ? `/dashboard?${q}` : "/dashboard";
};

const VIEWS: View[] = ["ads", "compose", "obituary", "staff", "categories", "analytics", "settings", "edit", "ad"];
export const viewFrom = (path: string, param: string | null): View =>
  path.endsWith("/regions") ? "regions" : VIEWS.includes(param as View) ? (param as View) : "library";

export const youTubeId = (url = "") => (url.startsWith("http") ? url.match(/(?:shorts\/|v=|youtu\.be\/|embed\/)([\w-]{6,})/)?.[1] ?? "" : url);

export const pictureOf = (item: any): string => {
  const m = item?.media?.[0];
  if (!m?.url) return "";
  if (m.type === "youtube-short") return `https://img.youtube.com/vi/${youTubeId(m.url)}/hqdefault.jpg`;
  return m.url;
};
