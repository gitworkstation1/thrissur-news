"use client";
import { useEffect } from "react";
import { ADSENSE_CLIENT } from "@/lib/site";

// Renders nothing until NEXT_PUBLIC_ADSENSE_CLIENT is set (e.g. ca-pub-1234567890) and real slot IDs are passed in.
export default function GoogleAd({ adSlot, className }: { adSlot: string; className?: string }) {
  const enabled = Boolean(ADSENSE_CLIENT) && /^\d+$/.test(adSlot);

  useEffect(() => {
    if (!enabled) return;
    try {
      // @ts-ignore
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (error) {
      console.error("AdSense error:", error);
    }
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className={`overflow-hidden flex items-center justify-center ${className ?? ""}`}>
      <ins
        className="adsbygoogle w-full h-full block"
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={adSlot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
