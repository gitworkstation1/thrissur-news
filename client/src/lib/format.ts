// All dates are shown in India time, whether the page renders on the server (UTC) or in the browser.
const IST = "Asia/Kolkata";

const toDate = (value?: string | number | Date | null) => {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
};

const parts = (d: Date, opts: Intl.DateTimeFormatOptions) => {
  const p = new Intl.DateTimeFormat("en-IN", { timeZone: IST, ...opts }).formatToParts(d);
  return (type: string) => p.find((x) => x.type === type)?.value ?? "";
};

/** 9 Dec 2026, 10:05 AM */
export function formatArticleDate(value?: string | null) {
  const d = toDate(value);
  if (!d) return "";
  return formatDetailedDate(value);
}

/** 9 Dec 2026 */
export function formatShortDate(value?: string | null) {
  const d = toDate(value);
  if (!d) return "";
  const get = parts(d, { day: "numeric", month: "short", year: "numeric" });
  return `${get("day")} ${get("month")} ${get("year")}`;
}

/** 9 December 2026 */
export function formatLongDate(value?: string | null) {
  const d = toDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat("en-IN", { timeZone: IST, day: "numeric", month: "long", year: "numeric" }).format(d);
}

/** 9 Dec 2026, 10:05 AM */
export function formatDetailedDate(value?: string | null) {
  const d = toDate(value);
  if (!d) return "";
  const get = parts(d, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
  return `${get("day")} ${get("month")} ${get("year")}, ${get("hour")}:${get("minute")} ${get("dayPeriod").toUpperCase()}`;
}

/** Estimated minutes to read an HTML body (200 words per minute). */
export function readTimeMinutes(html?: string | null) {
  if (!html) return 1;
  const words = html.replace(/<[^>]*>?/gm, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

/** Plain-text summary for meta descriptions and share previews. */
export function plainTextSummary(html?: string | null, max = 160) {
  if (!html) return "";
  const text = html.replace(/<[^>]*>?/gm, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** "Just now", "12 min ago", "3 hr ago", then the date */
export function timeAgo(value?: string | null) {
  const d = toDate(value);
  if (!d) return "";
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  if (hrs < 48) return "Yesterday";
  return formatShortDate(value);
}

/** Language of a headline, so screen readers pronounce it properly and lines break correctly */
export const langOf = (text?: string | null) => (/[\u0D00-\u0D7F]/.test(text || "") ? "ml" : "en");

/** True when a story was edited more than 15 minutes after it was published */
export function wasUpdated(created?: string | null, updated?: string | null) {
  const a = toDate(created), b = toDate(updated);
  return Boolean(a && b && b.getTime() - a.getTime() > 15 * 60000);
}
