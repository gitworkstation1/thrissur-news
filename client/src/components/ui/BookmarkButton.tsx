"use client";
import { useState, useEffect } from "react";
import { Bookmark } from "lucide-react";
import { Article } from "@/lib/types";
import { BOOKMARKS_EVENT, isBookmarked as checkSaved, toggleBookmark } from "@/lib/bookmarks";

interface BookmarkButtonProps {
  className?: string;
  article: Article;
}

export default function BookmarkButton({ className, article }: BookmarkButtonProps) {
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Stay in sync when the same story is saved/removed elsewhere on the page or on the Saved page
  useEffect(() => {
    const sync = () => setIsBookmarked(checkSaved(article._id));
    sync();
    window.addEventListener(BOOKMARKS_EVENT, sync);
    return () => window.removeEventListener(BOOKMARKS_EVENT, sync);
  }, [article._id]);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsBookmarked(toggleBookmark(article));
  };

  return (
    <button
      onClick={handleClick}
      className={`group flex items-center justify-center transition duration-[120ms] active:scale-90 ${className ?? ""}`}
      aria-label={isBookmarked ? "Remove from saved" : "Save for later"}
      aria-pressed={isBookmarked}
    >
      <Bookmark
        className={`transition-colors duration-200 ${
 isBookmarked
 ? "fill-[#e3000f] text-accent w-5 h-5"
 : "text-gray-800 group-hover:text-black dark:text-white dark:group-hover:text-gray-200 stroke-[2px] w-[18px] h-[18px]"
 }`}
      />
    </button>
  );
}
