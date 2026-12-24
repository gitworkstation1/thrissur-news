"use client";
import { useEffect, useState } from "react";
import { Bookmark, Check, Share2 } from "lucide-react";
import { BOOKMARKS_EVENT, isBookmarked, toggleBookmark } from "@/lib/bookmarks";

// Share and save again at the end of the story, when readers are most likely to want them
export default function StoryActions({ article }: { article: any }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(isBookmarked(article._id));
    sync();
    window.addEventListener(BOOKMARKS_EVENT, sync);
    return () => window.removeEventListener(BOOKMARKS_EVENT, sync);
  }, [article._id]);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: article.headline, url });
      } catch {
        /* reader cancelled */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const button = "flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-fill px-6 text-base font-semibold text-fg transition duration-[120ms] hover:bg-fill-strong md:flex-none";
  return (
    <div className="mt-8 flex gap-3 border-t border-line pt-6">
      <button type="button" onClick={share} className={button}>
        {copied ? <Check className="h-5 w-5 text-green-600" /> : <Share2 className="h-5 w-5" />}
        <span aria-live="polite">{copied ? "Link copied" : "Share"}</span>
      </button>
      <button type="button" onClick={() => setSaved(toggleBookmark(article))} aria-pressed={saved} className={button}>
        <Bookmark className={`h-5 w-5 ${saved ? "fill-brand text-accent" : ""}`} />
        {saved ? "Saved" : "Save"}
      </button>
    </div>
  );
}
