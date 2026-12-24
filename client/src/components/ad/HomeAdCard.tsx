import GoogleAd from "./GoogleAd";
import Image from "@/components/ui/SafeImage";
import { fetchArticles } from "@/lib/api";
import { ADSENSE_CLIENT } from "@/lib/site";

export default async function HomeAdCard() {
  const isDevelopment = process.env.NODE_ENV === "development";

  // 1. Fetch custom ads from your database
  let customAd = null;
  try {
    const adsData = await fetchArticles("Advertisement", "", 1, 10, "published", "All Places");
    const ads = adsData.articles || [];
    
    // 2. Filter for the specific ad targeted to this exact zone
    customAd = ads.find((ad: any) => ad.location?.landmark === "Home Feed Inject");
  } catch (error) {
    console.error("Failed to fetch custom ads", error);
  }

  // Nothing booked and no AdSense configured: render nothing instead of an empty box.
  if (!customAd && !isDevelopment && !ADSENSE_CLIENT) return null;

  return (
    <div className="w-full flex justify-center py-4 max-md:py-2">
      {customAd ? (
        /* --- RENDER CUSTOM ADMIN AD --- */
        <a 
          href={customAd.externalLink || "#"} 
          target="_blank" 
          rel="noopener noreferrer sponsored"
          className="block w-full max-w-[350px] max-md:max-w-none aspect-[4/3] rounded-2xl overflow-hidden hover:shadow-md transition-shadow relative group bg-fill"
        >
          <Image 
            src={customAd.media?.[0]?.url || "/placeholder.svg"} 
            alt={customAd.headline || "Advertisement"}
            fill
            sizes="(max-width: 768px) 100vw, 350px"
            className="object-cover"
          />
          {/* Subtle sponsored badge so readers know it's an ad */}
          <div className="absolute top-0 left-0 bg-black/60 backdrop-blur-md text-xs max-md:text-sm text-white font-semibold px-2 py-0.5 rounded-br-lg z-10">
            Sponsored
          </div>
          
          {/* Overlay text if the admin didn't upload a poster, but wrote a headline instead */}
          {!customAd.media?.[0]?.url && (
             <div className="absolute inset-0 flex items-center justify-center p-4 bg-gradient-to-tr from-blue-900 to-blue-600 z-10">
               <h3 className="text-white font-bold text-center text-lg">{customAd.headline}</h3>
             </div>
          )}
        </a>
      ) : isDevelopment ? (
        /* --- RENDER STYLIZED PLACEHOLDER (Self-Promo) --- */
        <div className="w-full max-w-[350px] bg-page border border-line rounded-xl p-5 relative overflow-hidden group">
          {/* Decorative background glow */}
          <div className="absolute -right-10 -top-10 w-32 h-32 bg-[#e3000f]/5 rounded-full blur-2xl group-hover:bg-[#e3000f]/10 transition-colors" />

          <div className="flex justify-between items-center mb-3 relative z-10">
            <span className="text-xs max-md:text-sm font-semibold text-fg2 border border-line px-2 py-0.5 rounded-sm">
              Sponsored
            </span>
          </div>
          
          <div className="flex gap-4 items-center relative z-10">
            <div className="w-20 h-20 bg-white dark:bg-black border border-line rounded-xl flex-shrink-0 flex items-center justify-center ">
              <span className="text-3xl">🚀</span>
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-bold text-fg mb-1 leading-snug">
                Promote Your Business Here
              </h4>
              <p className="text-xs max-md:text-sm text-fg2 mb-2 line-clamp-2">
                Reach thousands of daily readers across Thrissur. Click here to view our local advertising plans.
              </p>
              <button className="text-xs max-md:text-sm font-semibold text-accent hover:underline">
                Learn More
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* --- RENDER GOOGLE ADSENSE FALLBACK --- */
        <GoogleAd 
          adSlot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_FEED || ""} 
          className="w-[300px] h-[250px]" 
        />
      )}
    </div>
  );
}