import Link from "next/link";
import Image from "@/components/ui/SafeImage";
import { PlayCircle, ChevronRight } from "lucide-react";

export default function ShowsSection({ shows = [] }: { shows?: any[] }) {
  // The section used to show three made-up shows (stock photos) linking to /shows pages that don't exist.
  // It now only appears once real shows are passed in - and /shows + /shows/[id] pages need building first.
  if (shows.length === 0) return null;
  const displayShows = shows;

  return (
    <section className="w-full mt-10 pt-12 pb-8 bg-gradient-to-b from-red-50/60 to-transparent dark:from-red-900/10 dark:to-transparent border-t border-red-100 dark:border-red-900/20">
      
      {/* --- THE CONSTRAINED CONTENT CONTAINER --- */}
      <div className="max-w-[96%] mx-auto px-4">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <PlayCircle className="w-6 h-6 text-accent" />
            <h2 className="text-fg font-bold text-xl ">
              Original Shows
            </h2>
          </div>
          <Link href="/shows" className="text-sm font-bold text-accent hover:text-red-700 flex items-center gap-1 transition-colors">
            View All <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Horizontal Scrolling Carousel */}
        <div className="flex overflow-x-auto gap-4 sm:gap-6 pb-6 snap-x snap-mandatory hide-scrollbar">
          {displayShows.map((show, idx) => (
            <Link 
              key={show._id || idx} 
              href={`/shows/${show._id}`}
              className="snap-start shrink-0 w-[280px] sm:w-[320px] group cursor-pointer flex flex-col gap-3"
            >
              <div className="relative w-full aspect-[16/9] rounded-2xl overflow-hidden shadow-md border border-black/5 ">
                <Image 
                  src={show.image || show.media?.[0]?.url || "/placeholder.svg"} 
                  alt={show.title || show.headline || "Show Thumbnail"} 
                  fill
                  sizes="(max-width: 640px) 280px, 320px"
                  className="object-cover transition-transform duration-240 ease-glide group-hover:scale-[1.03]"
                />
                {/* Play Button Overlay */}
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 transform scale-90 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition duration-240">
                    <PlayCircle className="w-6 h-6 text-white fill-white" />
                  </div>
                </div>
              </div>
              
              <div>
                <span className="text-xs max-md:text-sm text-accent font-semibold mb-1 block">
                  {show.episode || "New Episode"}
                </span>
                <h3 className="font-bold text-base leading-snug text-fg group-hover:text-red-600 transition-colors">
                  {show.title || show.headline}
                </h3>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  );
}