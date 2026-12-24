"use client";

import { announce } from "@/lib/navigate";
import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Layers, PlayCircle, ArrowRight } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import Link from "next/link";
import { fetchArticles } from "@/lib/api";
import { langOf, timeAgo } from "@/lib/format";

const DEFAULT_CATEGORIES = [
  "News",
  "Local",
  "Crime",
  "Politics",
  "Sports",
  "Business",
  "Entertainment",
  "Technology",
  "Health",
  "Education",
  "Automotive",
  "Real Estate",
  "Lifestyle",
  "Food",
  "Music",
  "Trending",
  "Astro",
  "Career",
  "Agriculture",
  "Lottery",
  "Obituary",
  "Games",
];

const getMediaUrl = (article: any) => {
  const media = article?.media?.[0];
  if (!media?.url) return "/placeholder.svg";
  if (media.type === "youtube-short" || media.url.includes("youtube.com")) {
    const videoId = media.url.split("/").pop()?.split("?")[0];
    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  }
  return media.url;
};

export default function CategoryMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);

  // Mega Menu States
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ own: any[]; more: any[] }>({ own: [], more: [] });
  const previewCache = useRef<Record<string, any[]>>({});
  const hoverId = useRef(0);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  let selectedCategory = searchParams.get("category") || "News";
  if (pathname === "/obituary") {
    selectedCategory = "Obituary";
  }

  useEffect(() => {
    const loadDynamicCategories = async () => {
      try {
        const res = await fetch("/api/lists/categories");
        if (!res.ok) return; // keep the standard list
        const activeCategories = await res.json();

        if (activeCategories && activeCategories.length > 0) {
          const visibleCategoryNames = activeCategories
            .filter((cat: any) => cat.isVisible)
            .sort((a: any, b: any) => a.order - b.order)
            .map((cat: any) => cat.name);

          if (visibleCategoryNames.length > 0) {
            setCategories([...visibleCategoryNames, "Games"]);
          }
        }
      } catch (error) {
        console.error("Failed to load dynamic categories:", error);
      }
    };

    loadDynamicCategories();
  }, []);

  // Broadcast dropdown open/close so other floating widgets (e.g. Live TV
  // mini-player) can hide themselves and avoid the iframe stacking-context bug
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("category-menu-state", { detail: { isOpen } })
    );
  }, [isOpen]);

  // Waits a moment before opening, so crossing the row with the mouse doesn't flash panels open.
  // The panel opens only once its stories are here: no spinner, no empty box.
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const loadPreview = async (cat: string) => {
    const known = previewCache.current[cat];
    if (known) return known;
    const data = await fetchArticles(cat, "", 1, 8, "published", "All Places");
    return (previewCache.current[cat] = (data.articles || []).filter((a: any) => a.category !== "Shorts" && a.category !== "Advertisement"));
  };

  const handleCategoryHover = (cat: string) => {
    clearTimeout(hoverTimer.current);
    if (cat === "Games" || !window.matchMedia("(hover: hover) and (min-width: 640px)").matches) return;
    hoverTimer.current = setTimeout(async () => {
      const mine = ++hoverId.current;
      try {
        const own = (await loadPreview(cat)).slice(0, 4);
        // A section with few stories is topped up with the latest news, so the row is never half empty
        const more = own.length < 4 ? (await loadPreview("All")).filter((a: any) => !own.some((o: any) => o._id === a._id)).slice(0, 4 - own.length) : [];
        if (mine !== hoverId.current) return; // the mouse has moved on
        setPreview({ own, more });
        setHoveredCategory(own.length + more.length > 0 ? cat : null);
      } catch (err) {
        console.error(`Failed to fetch preview for ${cat}:`, err);
      }
    }, hoveredCategory ? 90 : 220);
  };

  const closePreview = () => {
    clearTimeout(hoverTimer.current);
    hoverId.current++;
    setHoveredCategory(null);
  };

  const handleCategoryClick = (cat: string) => {
    const href = cat === "News" ? "/" : cat === "Obituary" ? "/obituary" : cat === "Games" ? "/games/sudoku" : `/?category=${encodeURIComponent(cat)}`;
    announce(href);
    router.push(href);
    setIsOpen(false);
    setHoveredCategory(null);
  };

  useEffect(() => {
    // Open panels close once the bar itself has gone under the Latest News strip
    const handleScroll = () => {
      const root = dropdownRef.current?.closest("[data-section-bar]");
      if (root && root.getBoundingClientRect().bottom < 44) {
        setIsOpen(false);
        setHoveredCategory(null);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setIsOpen(false);
      moreRef.current?.focus();
    };
    if (isOpen) {
      document.addEventListener("keydown", onKey);
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  const previewCard = (article: any, i: number) => (
    <Link
      key={article._id}
      href={`/full-coverage/${article._id}`}
      onClick={closePreview}
      className="rise group flex min-w-0 items-center gap-4"
      style={{ "--i": i } as React.CSSProperties}
    >
      <div className="relative h-20 w-[120px] shrink-0 overflow-hidden rounded-xl bg-fill">
        <img src={getMediaUrl(article)} alt="" className="h-full w-full object-cover transition-transform duration-240 ease-glide group-hover:scale-[1.04]" />
        {(article.media?.some((m: any) => m.type === "video" || m.type === "youtube-short") || article.body?.includes("<iframe")) && (
          <PlayCircle className="absolute inset-0 m-auto h-7 w-7 text-white drop-shadow-md" aria-label="Has video" />
        )}
      </div>
      <div className="min-w-0">
        <h4 lang={langOf(article.headline)} className="line-clamp-2 text-base font-semibold leading-[1.45] text-fg transition-colors group-hover:text-accent">{article.headline}</h4>
        <p className="mt-1 text-sm text-fg2">{timeAgo(article.createdAt)}</p>
      </div>
    </Link>
  );

  return (
    <div
      data-section-bar
      className={`w-full bg-tile border-b border-line relative z-[95]`}
      onMouseLeave={closePreview}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .hide-scroll::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
        .hide-scroll { -ms-overflow-style: none !important; scrollbar-width: none !important; }
      `,
        }}
      />

      <div className="w-full px-4 h-12 flex items-center justify-between relative max-w-[1600px] mx-auto">
        {/* Horizontal Category List */}
        <div
          className="flex-1 flex items-center gap-6 max-md:gap-0 max-md:-ml-3 overflow-x-auto pr-4 hide-scroll h-full max-md:[mask-image:linear-gradient(to_right,#000_calc(100%-28px),transparent)]"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            const isHovered = hoveredCategory === cat;

            return (
              <button
                key={cat}
                aria-current={isSelected ? "page" : undefined}
                onClick={() => handleCategoryClick(cat)}
                onMouseEnter={() => handleCategoryHover(cat)}
                className={`relative whitespace-nowrap h-full flex items-center text-sm max-md:px-3 max-md:text-base font-medium transition-colors -outline-offset-4 border-b-[3px]
 ${
 isSelected
 ? "text-accent border-[#e3000f]"
 : isHovered
 ? "text-accent border-transparent"
 : "text-fg2 hover:text-black dark:hover:text-gray-100 border-transparent"
 }
 `}
              >
                {cat}

                <div
                  className={`absolute -bottom-[3px] left-1/2 -translate-x-1/2 w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[5px] border-t-[#e3000f] transition duration-240 ${
 isHovered ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1 pointer-events-none"
 }`}
                />
              </button>
            );
          })}
        </div>

        {/* Category Dropdown Wrapper */}
        <div
          className="relative flex-shrink-0 pl-3 border-l border-line ml-1 h-full flex items-center z-[10001]"
          ref={dropdownRef}
          onMouseEnter={closePreview}
        >
          <button
            ref={moreRef}
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center justify-center w-8 h-8 max-md:w-11 max-md:h-11 max-md:-mr-2 rounded-full hover:bg-fill transition-colors outline-none group"
            aria-label="More categories"
          >
            <ChevronDown
              className={`w-5 h-5 text-fg2 group-hover:text-black dark:group-hover:text-white transition-transform duration-240 ease-[cubic-bezier(0.32,0.72,0,1)] ${
 isOpen ? "rotate-180 text-accent" : ""
 }`}
            />
          </button>

          {/* All Categories Dropdown */}
          {isOpen && (
            <div className="absolute top-[calc(100%+0px)] right-0 w-56 bg-tile/95 backdrop-blur-xl rounded-b-xl shadow-[0_20px_50px_rgba(0,0,0,0.15)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] border border-t-2 border-t-[#e3000f] border-line overflow-hidden py-2 unfold z-[10050]">
              <div className="px-4 py-2 mb-1 border-b border-line flex items-center gap-2 text-accent">
                <Layers className="w-4 h-4" />
                <span className="text-xs max-md:text-sm font-bold text-fg2">
                  All Categories
                </span>
              </div>

              {/* Capped at Automotive height with scroll support */}
              <div className="max-h-[460px] overflow-y-auto hide-scroll">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => handleCategoryClick(cat)}
                    className={`w-full flex items-center justify-between px-4 py-3 text-xs max-md:text-sm font-bold transition-colors outline-none
 ${
 selectedCategory === cat
 ? "text-accent bg-red-50/80 dark:bg-red-900/20"
 : "text-fg hover:bg-fill"
 }
 `}
                  >
                    <span>{cat}</span>
                    {selectedCategory === cat && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Preview of the section under the mouse */}
      {hoveredCategory && (
        <div className="unfold absolute left-0 top-full z-[10000] w-full border-t-2 border-t-[#e3000f] bg-tile shadow-[0_24px_40px_-16px_rgba(0,0,0,0.22)]">
          <div key={hoveredCategory} className="mx-auto flex max-w-[1600px] items-stretch gap-8 px-4 py-5">
            <div className="flex w-40 shrink-0 flex-col justify-center border-r border-line pr-4 xl:w-48">
              <h3 className="truncate text-xl font-bold tracking-tight text-fg">{hoveredCategory}</h3>
              <button onClick={() => handleCategoryClick(hoveredCategory)} className="mt-1 flex items-center gap-1 text-sm font-medium text-accent hover:underline">
                See all <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {preview.own.length > 0 && (
              <div className="grid min-w-0 content-center gap-6" style={{ flex: preview.own.length, gridTemplateColumns: `repeat(${preview.own.length}, minmax(0, 1fr))` }}>
                {preview.own.map(previewCard)}
              </div>
            )}
            {preview.more.length > 0 && (
              <div className={`flex min-w-0 flex-col ${preview.own.length > 0 ? "border-l border-line pl-8" : ""}`} style={{ flex: preview.more.length }}>
                <p className="mb-2 text-sm font-medium text-fg2">{preview.own.length > 0 ? "Also in the news" : `Nothing in ${hoveredCategory} yet. Latest news:`}</p>
                <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${preview.more.length}, minmax(0, 1fr))` }}>
                  {preview.more.map((a, i) => previewCard(a, preview.own.length + i))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
