// Saved stories live in the reader's browser. We store only what the Saved page needs,
// not the whole article body, so localStorage never fills up and old saves stay small.
export type SavedArticle = {
  _id: string;
  headline: string;
  category?: string;
  imageUrl?: string;
  ward?: string;
  createdAt?: string;
  savedAt: number;
};

const KEY = "thrissur_news_bookmarks";
export const BOOKMARKS_EVENT = "bookmarks-changed";

const slim = (a: any): SavedArticle => ({
  _id: a._id,
  headline: a.headline,
  category: a.category,
  imageUrl: a.imageUrl ?? a.media?.find((m: any) => m?.type !== "youtube-short")?.url ?? undefined,
  ward: a.ward ?? a.location?.ward,
  createdAt: a.createdAt,
  savedAt: a.savedAt ?? Date.now(),
});

export function getBookmarks(): SavedArticle[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((a) => a?._id).map(slim) : [];
  } catch {
    return [];
  }
}

function save(list: SavedArticle[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked: ignore */
  }
  window.dispatchEvent(new Event(BOOKMARKS_EVENT));
}

export function isBookmarked(id: string) {
  return getBookmarks().some((a) => a._id === id);
}

/** Returns true if the article is saved after the toggle. */
export function toggleBookmark(article: any): boolean {
  const list = getBookmarks();
  const exists = list.some((a) => a._id === article._id);
  save(exists ? list.filter((a) => a._id !== article._id) : [slim({ ...article, savedAt: Date.now() }), ...list]);
  return !exists;
}

export function removeBookmark(id: string) {
  save(getBookmarks().filter((a) => a._id !== id));
}
