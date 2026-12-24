// Custom next/image loader: Cloudinary resizes and compresses images for us
// (f_auto = WebP/AVIF, q_auto = smart quality, w_ = exact width the layout needs).
// Phones get ~100 KB images instead of multi-MB camera originals, and Vercel's image quota isn't used.
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (!src.includes("res.cloudinary.com") || !src.includes("/upload/")) {
    // Local files (/placeholder.svg, /fides-logo.png): the width hint is ignored by the server but tells Next the loader handles sizing.
    if (src.startsWith("/")) return `${src}?w=${width}`;
    // Unsplash and similar image CDNs understand ?w= and resize for us.
    if (src.includes("images.unsplash.com")) {
      const url = new URL(src);
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", String(quality ?? 75));
      return url.toString();
    }
    return src;
  }

  const [base, rest] = src.split("/upload/");
  const segments = rest.split("/");
  const transform = `f_auto,q_${quality ?? "auto"},c_limit,w_${width}`;

  // Our transform must come last in the chain (after any crop the admin applied), i.e. just before the version.
  const versionIndex = segments.findIndex((s) => /^v\d+$/.test(s));
  segments.splice(versionIndex === -1 ? 0 : versionIndex, 0, transform);

  return `${base}/upload/${segments.join("/")}`;
}
