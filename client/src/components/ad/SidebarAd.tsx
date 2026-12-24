import GoogleAd from "./GoogleAd";
import Image from "@/components/ui/SafeImage";
import { fetchArticles } from "@/lib/api";
import { ADSENSE_CLIENT } from "@/lib/site";

export default async function SidebarAd() {
  const isDevelopment = process.env.NODE_ENV === "development";

  let customAd = null;
  try {
    const adsData = await fetchArticles("Advertisement", "", 1, 10, "published", "All Places");
    const ads = adsData.articles || [];
    customAd = ads.find((ad: any) => ad.location?.landmark === "Sidebar Banner");
  } catch (error) {
    console.error("Failed to fetch custom ads", error);
  }

  // Nothing booked and no AdSense configured: render nothing instead of an empty box.
  if (!customAd && !isDevelopment && !ADSENSE_CLIENT) return null;

  return (
    <div className="flex justify-center w-full">
      {customAd ? (
        <a 
          href={customAd.externalLink || "#"} 
          target="_blank" 
          rel="noopener noreferrer sponsored"
          className="block w-full max-w-[300px] aspect-[1/2] rounded-2xl overflow-hidden hover:shadow-md transition-shadow relative bg-fill group"
        >
          <Image 
            src={customAd.media?.[0]?.url || "/placeholder.svg"} 
            alt={customAd.headline || "Advertisement"}
            fill
            sizes="300px"
            className="object-cover"
          />
          <div className="absolute top-0 right-0 bg-black/60 backdrop-blur-md text-xs max-md:text-sm text-white font-semibold px-2 py-0.5 rounded-bl-lg z-10">
            Sponsored
          </div>
          {!customAd.media?.[0]?.url && (
             <div className="absolute inset-0 flex items-center justify-center p-6 bg-gradient-to-b from-gray-900 to-gray-800 z-10">
               <h3 className="text-white font-bold text-center text-xl">{customAd.headline}</h3>
             </div>
          )}
        </a>
      ) : isDevelopment ? (
        <div className="w-[300px] h-[600px] bg-gray-50/50 dark:bg-white/[0.02] border border-dashed border-line rounded-2xl flex items-center justify-center text-center transition-colors">
          <span className="text-xs max-md:text-sm text-fg2 font-medium tracking-[0.2em] select-none">
            Advertisement
          </span>
        </div>
      ) : (
        <GoogleAd adSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR || ""} className="w-[300px] h-[600px]" />
      )}
    </div>
  );
}