import GoogleAd from "./GoogleAd";
import Image from "@/components/ui/SafeImage";
import { fetchArticles } from "@/lib/api";
import { ADSENSE_CLIENT } from "@/lib/site";
import TopAdWrapper from "./TopAdWrapper"; // ⚡ IMPORT THE NEW WRAPPER

export default async function TopBannerAd() {
  const isDevelopment = process.env.NODE_ENV === "development";

  // 1. Fetch custom ads from your database
  let customAd = null;
  try {
    // Fetch recent advertisements
    const adsData = await fetchArticles("Advertisement", "", 1, 10, "published", "All Places");
    const ads = adsData.articles || [];
    
    // 2. Filter for the specific ad targeted to this exact zone
    customAd = ads.find((ad: any) => ad.location?.landmark === "Top Leaderboard");
  } catch (error) {
    console.error("Failed to fetch custom ads", error);
  }
  
  // Nothing booked and no AdSense configured: render nothing instead of an empty box.
  if (!customAd && !isDevelopment && !ADSENSE_CLIENT) return null;

  return (
    // ⚡ WRAP THE ENTIRE COMPONENT OUTPUT
    <TopAdWrapper>
      <aside aria-label="Advertisement" className="w-full bg-tile border-b border-line flex justify-center">
        
        {customAd ? (
          /* --- RENDER CUSTOM ADMIN AD --- */
          <a 
            href={customAd.externalLink || "#"} 
            target="_blank" 
            rel="noopener noreferrer sponsored"
            className="block w-full h-[60px] md:h-[100px] overflow-hidden relative group bg-fill"
          >
            <Image 
              src={customAd.media?.[0]?.url || "/placeholder.svg"} 
              alt={customAd.headline || "Advertisement"}
              fill
              sizes="(max-width: 768px) 100vw, 1200px"
              loading="eager"
              className="object-contain"
            />
            {/* Subtle sponsored badge */}
            <div className="absolute top-0 right-0 bg-black/60 backdrop-blur-md text-xs max-md:text-sm text-white font-semibold px-2 py-0.5 rounded-bl-lg z-10">
              Sponsored
            </div>
          </a>
        ) : isDevelopment ? (
          /* --- RENDER PLACEHOLDER FALLBACK --- */
          <div className="w-full h-[60px] md:h-[100px] bg-gray-50/50 dark:bg-white/[0.02] border-y border-dashed border-line flex items-center justify-center text-center transition-colors">
            <span className="text-xs max-md:text-sm text-fg2 font-medium tracking-[0.2em] select-none">
              Advertisement
            </span>
          </div>
        ) : (
          /* --- RENDER GOOGLE ADSENSE FALLBACK --- */
          <GoogleAd 
            adSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP || ""} 
            className="w-full h-[60px] md:h-[100px]" 
          />
        )}

      </aside>
    </TopAdWrapper>
  );
}