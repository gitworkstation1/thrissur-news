"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "@/components/ui/SafeImage";
import { Bookmark, Trash2 } from "lucide-react";
import { BOOKMARKS_EVENT, getBookmarks, removeBookmark, SavedArticle } from "@/lib/bookmarks";
import StoryTime from "@/components/ui/StoryTime";
import { langOf } from "@/lib/format";
import { PLACEHOLDER_IMAGE } from "@/lib/site";

export default function SavedPage() {
  const [items, setItems] = useState<SavedArticle[] | null>(null);

  useEffect(() => {
    const load = () => setItems(getBookmarks());
    load();
    window.addEventListener(BOOKMARKS_EVENT, load);
    return () => window.removeEventListener(BOOKMARKS_EVENT, load);
  }, []);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 max-md:pt-5 max-md:pb-10 pb-32 min-h-[70vh]">
      <div className="flex items-end justify-between mb-6">
        <h1 className="section-title">
          Saved News
        </h1>
        {items && items.length > 0 && (
          <span className="text-xs max-md:text-sm font-bold text-fg2">
            {items.length} {items.length === 1 ? "story" : "stories"}
          </span>
        )}
      </div>

      {items === null ? null : items.length === 0 ? (
        <div className="py-20 text-center">
          <Bookmark className="w-10 h-10 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
          <p className="font-bold text-fg mb-1">No saved stories yet</p>
          <p className="text-sm text-fg2 mb-6">
            Tap the bookmark icon on any story to read it later. Saved stories stay on this device.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-3 bg-brand hover:bg-brand-deep text-white text-sm font-bold rounded-xl transition-colors"
          >
            Browse latest news
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col border border-line rounded-2xl overflow-hidden bg-tile">
          {items.map((item) => (
            <li key={item._id} className="relative border-b border-line last:border-0">
              <Link
                href={`/full-coverage/${item._id}`}
                className="flex gap-4 items-start p-4 pr-14 group hover:bg-fill transition-colors"
              >
                <div className="relative w-24 h-16 sm:w-32 sm:h-20 shrink-0 overflow-hidden rounded-xl bg-fill">
                  <Image
                    src={item.imageUrl || PLACEHOLDER_IMAGE}
                    alt={item.headline}
                    fill
                    sizes="128px"
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-xs max-md:text-sm text-accent font-semibold ">
                    {item.category || "News"}
                    {item.ward && ` • ${item.ward}`}
                  </span>
                  <h2 lang={langOf(item.headline)} className="font-bold text-sm max-md:text-base sm:text-base leading-snug max-md:leading-[1.45] line-clamp-2 max-md:line-clamp-3 text-fg group-hover:text-accent transition-colors">
                    {item.headline}
                  </h2>
                  {item.createdAt && (
                    <p className="text-xs max-md:text-sm text-fg2 mt-1"><StoryTime value={item.createdAt} /></p>
                  )}
                </div>
              </Link>
              <button
                onClick={() => removeBookmark(item._id)}
                className="absolute top-4 right-4 max-md:top-2 max-md:right-2 max-md:p-3.5 p-2 rounded-full text-fg2 hover:text-accent hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                aria-label={`Remove "${item.headline}" from saved`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
