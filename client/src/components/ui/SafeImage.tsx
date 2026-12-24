"use client";
import Image, { type ImageProps } from "next/image";
import { useCallback, useState } from "react";
import { PLACEHOLDER_IMAGE } from "@/lib/site";

// next/image that never shows the browser's broken-picture icon: a missing photo becomes the Fides placeholder.
export default function SafeImage({ src, alt, ...props }: ImageProps) {
  const [failed, setFailed] = useState<ImageProps["src"] | null>(null);
  const broken = !src || failed === src;

  // A photo can fail before React is ready to listen, so check once when it attaches as well
  const check = useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth === 0 && img.currentSrc) setFailed(src);
    },
    [src],
  );

  return (
    <Image
      {...props}
      ref={check}
      src={broken ? PLACEHOLDER_IMAGE : src}
      alt={alt}
      fetchPriority={props.priority ? "high" : props.fetchPriority}
      onError={() => setFailed(src)}
    />
  );
}
