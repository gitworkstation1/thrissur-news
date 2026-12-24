import GoogleAd from "./GoogleAd";
import Image from "@/components/ui/SafeImage";
import { fetchArticles } from "@/lib/api";
import { ADSENSE_CLIENT } from "@/lib/site";

export default async function InlineArticleAd() {
  const isDevelopment = process.env.NODE_ENV === "development";

  // 1. Fetch custom ads from your database
  let customAd = null;
  try {
    const adsData = await fetchArticles("Advertisement", "", 1, 10, "published", "All Places");
    const ads = adsData.articles || [];
    
    // 2. Filter specifically for the "Article Inline" zone
    customAd = ads.find((ad: any) => ad.location?.landmark === "Article Inline");
  } catch (error) {
    console.error("Failed to fetch custom ads", error);
  }

  // Nothing booked and no AdSense configured: render nothing instead of an empty box.
  if (!customAd && !isDevelopment && !ADSENSE_CLIENT) return null;

  return (
    <div className="w-full flex justify-center py-8 my-4">
      {customAd ? (
        /* --- RENDER CUSTOM ADMIN AD --- */
        <a 
          href={customAd.externalLink || "#"} 
          target="_blank" 
          rel="noopener noreferrer"
          className="block w-full max-w-[728px] h-[90px] md:h-[120px] rounded-xl overflow-hidden hover:shadow-md transition-shadow relative bg-fill group"
        >
          <Image 
            src={customAd.media?.[0]?.url || "/placeholder.svg"} 
            alt={customAd.headline || "Advertisement"}
            fill
            sizes="(max-width: 768px) 100vw, 728px"
            className="object-cover"
          />
          <div className="absolute top-0 right-0 bg-black/60 backdrop-blur-md text-xs max-md:text-sm text-white font-semibold px-2 py-0.5 rounded-bl-lg z-10">
            Sponsored
          </div>
          
          {!customAd.media?.[0]?.url && (
             <div className="absolute inset-0 flex items-center justify-center p-4 bg-gradient-to-r from-gray-900 to-gray-800 z-10">
               <h3 className="text-white font-bold text-center text-lg">{customAd.headline}</h3>
             </div>
          )}
        </a>
      ) : isDevelopment ? (
        /* --- RENDER PLACEHOLDER FALLBACK --- */
        <div className="w-full max-w-[728px] h-[90px] md:h-[120px] bg-gray-50/50 dark:bg-white/[0.02] border border-dashed border-line rounded-xl flex items-center justify-center text-center transition-colors">
          <span className="text-xs max-md:text-sm text-fg2 font-medium tracking-[0.2em] select-none">
            Advertisement
          </span>
        </div>
      ) : (
        /* --- RENDER GOOGLE ADSENSE FALLBACK --- */
        <GoogleAd 
          adSlot="INLINE_ARTICLE_AD_ID" 
          className="w-full max-w-[728px] h-[90px] md:h-[120px]" 
        />
      )}
    </div>
  );
}