"use client";
import { useState, useEffect } from "react";
import Image from "@/components/ui/SafeImage";
import { Article } from "@/lib/types";
import { Bookmark, BookmarkCheck, Share2, Check } from "lucide-react";
import Link from "next/link";
import { BOOKMARKS_EVENT, isBookmarked as checkSaved, toggleBookmark as toggleSaved } from "@/lib/bookmarks";

export default function InteractiveShortCard({ article, summaryText, priority }: { article: Article, summaryText: string, priority?: boolean }) {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const sync = () => setIsBookmarked(checkSaved(article._id));
    sync();
    window.addEventListener(BOOKMARKS_EVENT, sync);
    return () => window.removeEventListener(BOOKMARKS_EVENT, sync);
  }, [article._id]);

  const toggleBookmark = () => setIsBookmarked(toggleSaved(article));

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.headline,
          // ⚡ Use summaryText here for a much cleaner share preview!
          text: summaryText ? summaryText.slice(0, 100) + "..." : article.headline,
          url: `${window.location.origin}/full-coverage/${article._id}`
        });
      } catch (err) {
        console.log("Sharing cancelled");
      }
    } else {
      navigator.clipboard.writeText(`${window.location.origin}/full-coverage/${article._id}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // ⚡ NEW: Detect if the headline contains Malayalam characters
  const isMalayalam = /[\u0D00-\u0D7F]/.test(article.headline || "");

  return (
    // 1. Changed h-dvh to min-h-dvh and adjusted padding to allow the card to move up
    <div className="relative w-full min-h-dvh max-md:min-h-0 max-md:h-full max-md:p-4 max-md:justify-center snap-start max-md:snap-always bg-page flex flex-col md:items-center md:justify-center p-2 sm:p-4 md:p-8 overflow-hidden">
      
      {/* THE MAIN CONSOLE */}
      <div className="relative z-10 w-full max-w-2xl flex flex-col bg-tile rounded-3xl border border-line overflow-hidden max-md:max-h-full shadow-float">
        
        {/* 2. REDUCED IMAGE HEIGHT - 'h-[30vh]' instead of 'h-[40dvh]' to save space */}
        <div className="relative h-[25vh] max-md:h-[34dvh] max-md:shrink-0 w-full overflow-hidden bg-fill">
          <Image 
            src={article.media?.[0]?.url || '/placeholder.svg'} 
            alt={article.headline} 
            fill
            priority={priority}
            sizes="(max-width: 768px) 100vw, 672px"
            className="object-cover select-none" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white dark:from-[#121212] via-transparent to-transparent" />
        </div>

        {/* TEXT DETAILS PANEL */}
        <div className="px-6 max-md:px-5 py-4 flex flex-col max-md:min-h-0 relative -mt-10">
          
          {/* Header Row */}
          <div className="flex items-center justify-between mb-4 max-md:mb-2 max-md:shrink-0">
            {/* ⚡ Added font-body */}
            <span className="font-body text-xs max-md:text-sm font-semibold text-accent bg-[#e3000f]/10 border border-[#e3000f]/20 px-3 py-1 rounded-full ">
              {article.category || 'NEWS'}
            </span>
            
            <div className="flex items-center gap-2 max-md:gap-0 max-md:-mr-3">
              <button onClick={handleShare} aria-label={copied ? "Link copied" : "Share"} className="p-2 max-md:p-3 text-fg2 hover:text-black dark:hover:text-white">
                {copied ? <Check className="w-5 h-5 text-green-600" /> : <Share2 className="w-5 h-5" />}
              </button>
              <button onClick={toggleBookmark} aria-label={isBookmarked ? "Remove from saved" : "Save for later"} className={`p-2 max-md:p-3 transition-colors ${isBookmarked ? "text-accent" : "text-fg2"}`}>
                {isBookmarked ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* ⚡ Added font-headline & dynamic Malayalam styling */}
          <h2 
            lang={isMalayalam ? "ml" : "en"}
            className={`font-headline font-bold leading-snug mb-4 max-md:!leading-[1.4] max-md:shrink-0 text-fg ${
 isMalayalam ? 'text-xl tracking-normal' : 'text-xl tracking-tight'
 }`}
          >
            {article.headline}
          </h2>

          {/* 3. CONSTRAINED TEXT AREA */}
          <div tabIndex={0} role="region" aria-label={`Summary: ${article.headline}`} className="font-body max-h-[30vh] max-md:max-h-none max-md:min-h-0 overflow-y-auto text-fg2 text-base leading-relaxed max-md:leading-[1.7] mb-6 max-md:mb-4 hide-scrollbar">
            {/* ⚡ Replaced article.body with the clean summaryText here */}
            <p>{summaryText || "Swipe to read more..."}</p>
          </div>

          {/* 4. VISIBLE BUTTON - Positioned relative to content, not fixed to screen */}
          <div className="mt-auto pb-4 max-md:shrink-0 max-md:pb-1">
            {/* ⚡ Added font-body */}
            <Link 
              href={`/full-coverage/${article._id}`}
              className="font-body block w-full py-4 text-center bg-black dark:bg-white text-white dark:text-black font-bold text-base rounded-2xl hover:opacity-90 transition-opacity"
            >
              Read the full story
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}