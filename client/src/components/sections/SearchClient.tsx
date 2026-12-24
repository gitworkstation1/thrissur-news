"use client";
import React, { useEffect, useRef, useState, Fragment } from "react";
import { Search, X, TrendingUp } from "lucide-react";
import { fetchArticles } from "@/lib/api";
import NewsCard from "@/components/cards/NewsCard";
import { Article } from "@/lib/types";
// ⚡ 1. Import Link from next/link
import Link from "next/link";

// Topics ask the server for a section, places ask for an area
const quickFilters: { label: string; kind: "category" | "ward" }[] = [
  { label: "Kodungallur", kind: "ward" },
  { label: "Crime", kind: "category" },
  { label: "Irinjalakuda", kind: "ward" },
  { label: "Sports", kind: "category" },
  { label: "Thrissur Town", kind: "ward" },
  { label: "Politics", kind: "category" },
];

const PAGE = 20;
type Results = { articles: Article[]; page: number; totalPages: number; total?: number };
type Status = "ready" | "loading" | "more" | "error";

const isStory = (a: Article) => a.category !== "Advertisement" && a.category !== "Shorts";

export default function SearchClient({
  initialArticles,
  initialTotalPages = 1,
  initialTotal,
  sidebarAd,
}: {
  initialArticles: Article[];
  initialTotalPages?: number;
  initialTotal?: number;
  sidebarAd?: React.ReactNode;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const start: Results = { articles: initialArticles, page: 1, totalPages: initialTotalPages, total: initialTotal };
  const [results, setResults] = useState<Results>(start);
  const [status, setStatus] = useState<Status>("ready");
  const request = useRef(0); // only the newest search may change the page
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null); // on computers the list scrolls inside the page

  const term = activeFilter || searchQuery.trim();

  // Searches every published story on the server, not just the ones already on the page
  const ask = async (page: number) => {
    const filter = quickFilters.find((f) => f.label === activeFilter);
    const data: any = await fetchArticles(
      filter?.kind === "category" ? filter.label : "All",
      filter || !term ? "" : term,
      page,
      PAGE,
      "published",
      filter?.kind === "ward" ? filter.label : "All Places",
    );
    return { articles: (data.articles || []).filter(isStory) as Article[], page, totalPages: data.totalPages || 1, total: data.total as number | undefined };
  };

  const search = async () => {
    const mine = ++request.current;
    setStatus("loading");
    try {
      const found = await ask(1);
      if (mine !== request.current) return;
      setResults(found);
      setStatus("ready");
    } catch {
      if (mine === request.current) setStatus("error");
    }
  };

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    // A new search starts at the top of its results
    scrollRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
    if (!term) {
      request.current++;
      setResults(start);
      setStatus("ready");
      return;
    }
    // Wait for a short pause in typing; a tapped topic searches at once
    const timer = setTimeout(search, activeFilter ? 0 : 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, activeFilter]);

  const loadMore = async () => {
    const mine = ++request.current;
    setStatus("more");
    try {
      const next = await ask(results.page + 1);
      if (mine !== request.current) return;
      setResults((r) => ({ ...next, articles: [...r.articles, ...next.articles.filter((a) => !r.articles.some((b) => b._id === a._id))] }));
      setStatus("ready");
    } catch {
      if (mine === request.current) setStatus("error");
    }
  };

  const handleClear = () => {
    setSearchQuery("");
    setActiveFilter(null);
    inputRef.current?.focus();
  };

  const list = results.articles;
  const hasMore = results.page < results.totalPages;
  const count = results.total ?? list.length;
  const countLabel = `${count}${results.total === undefined && hasMore ? "+" : ""} ${count === 1 ? "story" : "stories"}`;

  return (
    <div className="max-w-[96%] max-md:max-w-none 2xl:max-w-[1500px] mx-auto px-4 py-4 flex flex-row gap-8 justify-center items-start relative">
      <h1 className="sr-only">Search the news</h1>
      
      {/* ⚡ THE ULTIMATE SCROLLBAR KILLER ⚡ */}
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
        .hide-scrollbar {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
      `}} />

      {/* ================= LEFT AD COLUMN ================= */}
      <div className="hidden lg:flex w-[208px] xl:w-[300px] shrink-0 h-[calc(100dvh-120px)] overflow-y-auto hide-scrollbar flex-col gap-6 pb-12">
        {sidebarAd}
      </div>

      {/* ================= MAIN SEARCH COLUMN ================= */}
      <div className="w-full max-w-3xl min-w-0 flex-1 flex flex-col h-[calc(100dvh-120px)] max-md:h-auto">
        
        {/* SEARCH BAR HEAD */}
        <div data-own-bar className="shrink-0 z-30 bg-page pb-2 max-md:sticky max-md:top-14 max-md:before:absolute max-md:before:inset-x-0 max-md:before:-top-14 max-md:before:h-14 max-md:before:bg-page max-md:before:content-[''] max-md:-mx-4 max-md:-mt-4 max-md:px-4 max-md:pt-3 max-md:pb-3 transition-colors">
          
          <div className="relative group ">
            <div className="relative flex items-center bg-tile border border-line focus-within:border-[#e3000f] dark:focus-within:border-[#e3000f] rounded-full focus-within:shadow-md focus-within:ring-4 focus-within:ring-[#e3000f]/10 dark:focus-within:ring-[#e3000f]/20 transition duration-240 p-1.5 overflow-hidden">
              
              <div className="flex items-center justify-center pl-4 pr-2 text-fg2 group-focus-within:text-[#e3000f] transition-colors">
                <Search className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>

              <input
                ref={inputRef}
                type="search"
                enterKeyHint="search"
                aria-label="Search the news"
                placeholder="Search news, places or topics"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setActiveFilter(null);
                }}
                className="w-full bg-transparent text-fg text-base sm:text-lg font-semibold max-md:font-medium placeholder:text-fg2 !outline-none px-2 py-2 [&::-webkit-search-cancel-button]:hidden"
              />

              {(searchQuery || activeFilter) && (
                <button
                  onClick={handleClear}
                  aria-label="Clear search" className="mr-1 max-md:mr-0 flex h-9 w-9 max-md:h-11 max-md:w-11 items-center justify-center bg-fill text-fg2 hover:text-fg rounded-full transition-colors flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* QUICK FILTERS */}
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap mt-6 pb-2 max-md:mt-3 max-md:pb-0 max-md:-mx-4 max-md:px-4 hide-scrollbar">
            <TrendingUp className="w-4 h-4 text-accent dark:text-red-500 flex-shrink-0 mr-1" />
            {quickFilters.map(({ label: filter }) => (
              <button
                key={filter}
                aria-pressed={activeFilter === filter}
                onClick={() => {
                  setActiveFilter(activeFilter === filter ? null : filter);
                  setSearchQuery("");
                }}
                className={`px-4 h-9 max-md:h-11 rounded-full text-sm font-semibold border transition duration-[120ms] ${
 activeFilter === filter
 ? "bg-brand text-white border-[#e3000f] dark:bg-red-600 dark:border-red-600 "
 : "bg-white dark:bg-gray-800/50 text-fg border-line hover:bg-fill"
 }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* SEARCH RESULTS */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto max-md:overflow-visible hide-scrollbar px-2 max-md:px-0 sm:px-4 pb-32 max-md:pb-8">
          
          <div className="flex items-center justify-between mb-4 max-md:mb-2 sticky max-md:static top-0 bg-page z-10 py-2">
            <h2 className="text-base font-bold text-fg">
              {term ? "Search results" : "Latest stories"}
            </h2>
            <span role="status" className="text-sm font-medium text-fg2">
              {status === "loading" ? "Searching…" : status === "error" ? "" : countLabel}
            </span>
          </div>

          {status === "error" && (
            <div className="mb-4 flex items-center justify-between gap-4 rounded-2xl border border-line bg-tile p-4">
              <p className="text-sm text-fg">We couldn&apos;t reach the news server.</p>
              <button onClick={search} className="h-11 shrink-0 rounded-full bg-fill px-5 text-sm font-semibold text-fg hover:bg-fill-strong">Try again</button>
            </div>
          )}

          {list.length > 0 ? (
            <div className={`space-y-3 transition-opacity duration-[120ms] ${status === "loading" ? "opacity-50" : ""}`}>
              {list.map((article, index) => (
                <Fragment key={article._id}>
                  {/* ⚡ 2. Wrap the NewsCard in a Link tag */}
                  <Link href={`/full-coverage/${article._id}`} className="block w-full">
                    <NewsCard article={article} />
                  </Link>
                  
                  {/* ⚡ IN-FEED MOBILE AD: Shows up after EVERY 4th card (index 3, 7, 11, etc.) ⚡ */}
                  {(index + 1) % 4 === 0 && (
                    <div className="flex empty:hidden lg:hidden w-full justify-center my-4 overflow-hidden rounded-2xl border border-red-500/30">
                      {sidebarAd}
                    </div>
                  )}
                </Fragment>
              ))}
              {hasMore && (
                <button onClick={loadMore} disabled={status === "more"} className="mt-2 h-12 w-full rounded-full bg-fill text-base font-semibold text-fg transition-colors hover:bg-fill-strong disabled:opacity-60">
                  {status === "more" ? "Loading…" : "Load more"}
                </button>
              )}
            </div>
          ) : status === "ready" ? (
            <div>
              <div className="py-10 text-center">
                <Search className="mx-auto mb-4 h-8 w-8 text-fg2" aria-hidden="true" />
                <h3 className="text-xl font-bold text-fg">No stories match &ldquo;{term}&rdquo;</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm text-fg2">Check the spelling, or try a place or topic instead.</p>
                <button onClick={handleClear} className="mt-6 h-11 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-deep">Clear search</button>
              </div>
              {initialArticles.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-base font-bold text-fg">Latest stories</h3>
                  {initialArticles.slice(0, 4).map((article) => (
                    <Link key={article._id} href={`/full-coverage/${article._id}`} className="block w-full"><NewsCard article={article} /></Link>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* ================= RIGHT AD COLUMN ================= */}
      <div className="hidden lg:flex w-[208px] xl:w-[300px] shrink-0 h-[calc(100dvh-120px)] overflow-y-auto hide-scrollbar flex-col gap-6 pb-12">
        {sidebarAd}
      </div>
      
    </div>
  );
}