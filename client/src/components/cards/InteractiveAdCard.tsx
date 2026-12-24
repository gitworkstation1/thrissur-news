"use client";
import Image from "@/components/ui/SafeImage";
import { ExternalLink } from "lucide-react"; // Good icon to show it leaves the app

export default function InteractiveAdCard({ ad }: { ad: any }) {
  return (
    <div className="relative w-full min-h-dvh max-md:min-h-0 max-md:h-full max-md:p-4 max-md:justify-center snap-start max-md:snap-always bg-page flex flex-col md:items-center md:justify-center p-2 sm:p-4 md:p-8 overflow-hidden">
      
      {/* THE MAIN CONSOLE - Subtle border change to differentiate from news */}
      <div className="relative z-10 w-full max-w-2xl flex flex-col bg-tile rounded-3xl border-2 border-line overflow-hidden max-md:max-h-full shadow-xl">
        
        {/* IMAGE AREA */}
        <div className="relative h-[25vh] max-md:h-[34dvh] max-md:shrink-0 w-full overflow-hidden bg-fill">
          <Image 
            src={ad.mediaUrl || ad.media?.[0]?.url || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?q=80&w=600'} 
            alt="Advertisement" 
            fill
            className="object-cover select-none" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-white dark:from-[#121212] via-transparent to-transparent" />
        </div>

        {/* AD DETAILS PANEL */}
        <div className="px-6 max-md:px-5 py-4 flex flex-col max-md:min-h-0 relative -mt-10">
          
          {/* Header Row - Removed Bookmarks/Share */}
          <div className="flex items-center justify-between mb-4 max-md:mb-2 max-md:shrink-0">
            <span className="font-body text-xs max-md:text-sm font-semibold text-fg2 bg-gray-200 dark:bg-gray-800 dark:text-gray-400 px-3 py-1 rounded-full ">
              SPONSORED
            </span>
          </div>

          {/* Ad Headline */}
          <h2 className="font-headline font-bold text-xl tracking-tight leading-snug mb-2 text-fg">
            {ad.headline || ad.title}
          </h2>

          {/* Ad Description */}
          <div className="font-body max-h-[30vh] max-md:max-h-none max-md:min-h-0 overflow-y-auto text-fg2 text-sm max-md:text-base leading-relaxed max-md:leading-[1.7] mb-6 max-md:mb-4 hide-scrollbar">
            <p>{ad.body || ad.description || "Sponsored Advertisement"}</p>
          </div>

          {/* EXTERNAL AD LINK - Replaces the 'Read Full Coverage' button */}
          <div className="mt-auto pb-4 max-md:shrink-0 max-md:pb-1">
            <a 
              href={ad.externalLink || ad.targetUrl || ad.link || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="font-body flex items-center justify-center gap-2 w-full py-4 bg-fill text-fg font-bold text-sm rounded-2xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              Learn More <ExternalLink className="w-4 h-4" />
            </a>
          </div>

        </div>
      </div>
    </div>
  );
}