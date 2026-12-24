import { PLACEHOLDER_IMAGE } from "./site";

const youtubeId = (url: string) => {
  if (!url) return "";
  if (!url.startsWith("http")) return url; // stored as a bare video id
  const m = url.match(/(?:v=|\/embed\/|\/shorts\/|youtu\.be\/)([\w-]{6,})/);
  return m ? m[1] : url.split("/").pop()?.split("?")[0] || "";
};

/** Best picture for a story card: first photo, else a YouTube thumbnail, else the branded placeholder. */
export function articleImage(article: any): string {
  const media: any[] = article?.media || [];
  const photo = media.find((m) => m?.url && (m.type === "image" || !m.type));
  if (photo) return photo.url;
  const video = media.find((m) => m?.url && (m.type === "youtube-short" || m.type === "video" || m.url.includes("youtu")));
  if (video) return `https://img.youtube.com/vi/${youtubeId(video.url)}/hqdefault.jpg`;
  return PLACEHOLDER_IMAGE;
}

/** True when the story has a video (embedded or attached). */
export function hasVideo(article: any): boolean {
  return Boolean(
    article?.body?.includes("<iframe") ||
      article?.media?.some((m: any) => m?.type === "video" || m?.type === "youtube-short")
  );
}
