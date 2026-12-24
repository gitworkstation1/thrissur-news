"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import Image from "@/components/ui/SafeImage";

const SEEN_KEY = "fides_popup_ad_seen";

// Slides up once per visit, after half the story has been read. It never takes more than 30% of the screen,
// never locks scrolling and never dims the page, so the reader can simply keep reading.
export default function ArticlePopUpAd({ ad }: { ad: any }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!ad) return;
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
    } catch {}
    const body = document.querySelector(".article-body");
    if (!body) return;
    const onScroll = () => {
      const r = body.getBoundingClientRect();
      if (r.top + r.height / 2 > window.innerHeight * 0.6) return;
      window.removeEventListener("scroll", onScroll);
      setOpen(true);
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ad]);

  const close = () => {
    setLeaving(true);
    setTimeout(() => setOpen(false), 200);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || !ad) return null;
  const imageUrl = Array.isArray(ad.media) ? ad.media[0]?.url : ad.media?.url;

  return createPortal(
    <aside
      aria-label="Advertisement"
      className={`sheet-in fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[80] mx-auto flex h-[min(30vh,144px)] max-w-lg overflow-hidden rounded-2xl border border-line bg-tile shadow-float transition duration-200 md:bottom-6 ${leaving ? "translate-y-6 opacity-0" : ""}`}
    >
      <a href={ad.externalLink || "#"} target="_blank" rel="noopener noreferrer sponsored" onClick={close} className="flex min-w-0 flex-1">
        <span className="relative block w-2/5 shrink-0 bg-fill">
          <Image src={imageUrl} alt="" fill sizes="220px" className="object-cover" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col items-start justify-center gap-2 p-4 pr-12">
          <span className="text-xs font-medium text-fg2">Sponsored</span>
          <span className="line-clamp-2 text-base font-semibold leading-snug text-fg">{ad.headline}</span>
          <span className="flex h-8 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white">Learn more</span>
        </span>
      </a>
      <button type="button" onClick={close} aria-label="Close advertisement" className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-fg2 hover:text-fg">
        <X className="h-5 w-5" />
      </button>
    </aside>,
    document.body,
  );
}
