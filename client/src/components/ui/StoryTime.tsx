"use client";
import { useEffect, useState } from "react";
import { formatArticleDate, formatShortDate, timeAgo } from "@/lib/format";

// "4 Aug 2026, 8:36 PM", or "25 min ago" for the first 24 hours.
// The relative wording is worked out in the reader's browser, so a cached page never shows a stale "5 min ago".
export default function StoryTime({ value, short, className }: { value?: string | null; short?: boolean; className?: string }) {
  const [recent, setRecent] = useState("");
  useEffect(() => {
    if (!value) return;
    const update = () => setRecent(Date.now() - new Date(value).getTime() < 864e5 ? timeAgo(value) : "");
    update();
    const t = setInterval(update, 60000);
    return () => clearInterval(t);
  }, [value]);
  if (!value) return null;
  const full = formatArticleDate(value);
  return (
    <time dateTime={value} title={full} className={className}>
      {recent || (short ? formatShortDate(value) : full)}
    </time>
  );
}
