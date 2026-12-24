"use client";
import { announce } from "@/lib/navigate";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "@/components/ui/SafeImage";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Article } from "@/lib/types";
import CarouselAdCard from "../ad/CarouselAdCard";
import Link from "next/link";
import StoryTime from "@/components/ui/StoryTime";
import { langOf } from "@/lib/format";

export default function BreakingNewsCarousel({ articles }: { articles: Article[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const router = useRouter();

  // Slides are stories only. (A fake "Premium Partner - Explore Offer" ad was injected every 3 slides;
  // it wasn't a real sponsor and clicking it did nothing.)
  const slideItems = useMemo(() => (articles || []).map((data) => ({ type: "news" as string, data })), [articles]);

  // Swipe/Drag States
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [isHovering, setIsHovering] = useState(false); // while the reader points at it
  const [isStopped, setIsStopped] = useState(false); // the pause button
  const isPaused = isHovering || isStopped;

  const minSwipeDistance = 50;

  // Auto-play
  useEffect(() => {
    if (!slideItems || slideItems.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slideItems.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slideItems, isPaused, currentIndex]); // a manual change restarts the 5 seconds

  if (!articles || articles.length === 0) return null;

  const nextSlide = () => setCurrentIndex((prev) => (prev + 1) % slideItems.length);
  const prevSlide = () => setCurrentIndex((prev) => (prev - 1 + slideItems.length) % slideItems.length);

  const handleSwipe = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    if (distance > minSwipeDistance) nextSlide();
    else if (distance < -minSwipeDistance) prevSlide();
  };

  const handleSlideClick = (item: any) => {
    if (!isSwiping) {
      if (item.type === 'news') {
        announce(`/full-coverage/${item.data._id}`);
        router.push(`/full-coverage/${item.data._id}`);
      } else {
        console.log("Carousel Ad Clicked!");
      }
    }
    setIsSwiping(false);
  };

  return (
    // ⚡ FIX: Added rounded-2xl, border-[#e3000f]/30, and overflow-hidden to the parent container
    <div className="w-full flex flex-col lg:h-full rounded-2xl border border-line overflow-hidden bg-tile">
      <Link href="/breaking-news" className="flex items-center gap-2 mb-4 mt-3 ml-3 max-md:my-0 max-md:ml-4 max-md:h-[52px] group w-max cursor-pointer z-10 relative">
        <span className="relative flex h-3 w-3">
          <span className="relative inline-flex rounded-full h-3 w-3 bg-brand"></span>
        </span>
        <div className="flex items-center">
          <h2 className="text-accent font-bold text-xl max-md:text-xl group-hover:underline decoration-2 underline-offset-4">
            Breaking News
          </h2>
          <span className="text-accent text-2xl leading-none ml-1 -mt-0.5 font-medium transition-transform duration-240 group-hover:translate-x-1.5">
            ›
          </span>
        </div>
      </Link>

      <div
        className={`relative grid w-full flex-1 group touch-pan-y select-none bg-tile ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onTouchStart={(e) => { setTouchEnd(null); setTouchStart(e.targetTouches[0].clientX); setIsSwiping(false); }}
        onTouchMove={(e) => { setTouchEnd(e.targetTouches[0].clientX); setIsSwiping(true); }}
        onTouchEnd={handleSwipe}
        onMouseDown={(e) => { setIsDragging(true); setTouchEnd(null); setTouchStart(e.clientX); setIsSwiping(false); }}
        onMouseMove={(e) => { if (isDragging) { setTouchEnd(e.clientX); setIsSwiping(true); } }}
        onMouseUp={() => { setIsDragging(false); handleSwipe(); }}
        onMouseEnter={() => setIsHovering(true)}
        onFocus={(e) => e.target.matches(":focus-visible") && setIsHovering(true)}
        onBlur={() => setIsHovering(false)}
        onMouseLeave={() => { setIsHovering(false); if (isDragging) { setIsDragging(false); handleSwipe(); } }}
      >
        {slideItems.map((item, index) => (
          <div
            key={item.type === 'news' ? item.data._id : `ad-${index}`}
            onClick={() => handleSlideClick(item)}
            inert={index !== currentIndex}
            className={`[grid-area:1/1] min-w-0 transition-opacity ease-glide ${index === currentIndex ? "opacity-100 duration-300 delay-100" : "opacity-0 duration-[120ms] pointer-events-none"}`}
          >
            {item.type === 'news' ? (
              <div className="flex flex-col h-full">
                <div className="relative w-full h-48 max-md:h-[52vw] max-md:max-h-72 md:h-64 lg:h-auto lg:min-h-0 lg:flex-1 max-lg:shrink-0 overflow-hidden bg-fill">
                  <Image
                    src={item.data.media?.[0]?.url || "/placeholder.svg"}
                    alt={item.data.headline || "Breaking News"}
                    fill
                    priority={index === 0}
                    sizes="(max-width: 768px) 100vw, 65vw"
                    className="object-cover"
                    draggable="false"
                  />
                </div>

                <div className="flex flex-col gap-1 px-4 py-3 pb-5">
                  <span className="inline-block text-accent text-xs max-md:text-sm font-semibold ">
                    {item.data.category || "Alert"} • {item.data.location?.ward || "Latest"}
                  </span>
                  <h3 lang={langOf(item.data.headline)} className="text-fg font-bold text-2xl max-md:text-xl leading-tight max-md:leading-[1.4] line-clamp-3">
                    <Link
                      href={`/full-coverage/${item.data._id}`}
                      draggable={false}
                      onClick={(e) => { e.stopPropagation(); if (isSwiping) { e.preventDefault(); setIsSwiping(false); } else if (!e.metaKey && !e.ctrlKey && !e.shiftKey) announce(`/full-coverage/${item.data._id}`); }}
                      className="transition-colors hover:text-accent"
                    >
                      {item.data.headline}
                    </Link>
                  </h3>
                  <p className="text-fg2 text-xs max-md:text-sm font-medium mt-2">
                    <StoryTime value={item.data.createdAt} short />
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col h-full">
                <CarouselAdCard />
              </div>
            )}
          </div>
        ))}

        <div className="absolute inset-0 z-30 flex items-center justify-between p-4 opacity-0 group-hover:opacity-100 has-[:focus-visible]:opacity-100 transition-opacity duration-240 pointer-events-none hidden md:flex">
          <button onClick={(e) => { e.stopPropagation(); prevSlide(); }} aria-label="Previous story" className="w-10 h-10 rounded-full bg-black/40 hover:bg-[#e3000f] backdrop-blur-md flex items-center justify-center text-white pointer-events-auto transition-colors border border-white/10"><ChevronLeft /></button>
          <button onClick={(e) => { e.stopPropagation(); nextSlide(); }} aria-label="Next story" className="w-10 h-10 rounded-full bg-black/40 hover:bg-[#e3000f] backdrop-blur-md flex items-center justify-center text-white pointer-events-auto transition-colors border border-white/10"><ChevronRight /></button>
        </div>

        {/* One pill slides between the dots and fills up until the next story */}
        <div className="absolute bottom-4 right-3 max-md:bottom-0 z-30 flex items-center pointer-events-none">
        {slideItems.length > 1 && (
          <button
            type="button"
            aria-label={isStopped ? "Play stories automatically" : "Stop stories changing"}
            onClick={(e) => { e.stopPropagation(); setIsStopped(!isStopped); }}
            className="pointer-events-auto flex h-11 w-9 items-center justify-center text-fg2 transition-colors hover:text-fg md:h-6 md:w-8"
          >
            {isStopped ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5 fill-current" />}
          </button>
        )}
        <div className="relative flex">
          {slideItems.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Show story ${idx + 1}`}
              aria-current={idx === currentIndex || undefined}
              onClick={(e) => { e.stopPropagation(); setCurrentIndex(idx); }}
              className="group/dot pointer-events-auto flex w-6 items-center justify-center max-md:h-11 md:h-6"
            >
              <span className={`block h-2 w-2 rounded-full bg-fg/20 transition duration-240 group-hover/dot:bg-fg/40 ${idx === currentIndex ? "scale-0" : ""}`} />
            </button>
          ))}
          <span
            aria-hidden="true"
            className="absolute left-0 top-1/2 -mt-1 flex w-6 justify-center transition-transform duration-240 ease-swift"
            style={{ transform: `translateX(${currentIndex * 24}px)` }}
          >
            <span className="block h-2 w-[22px] overflow-hidden rounded-full bg-brand/30">
              <span
                key={`${currentIndex}-${isPaused}`}
                className="block h-full w-full origin-left rounded-full bg-brand motion-reduce:!animate-none"
                style={isPaused || slideItems.length < 2 ? undefined : { animation: "fill-x 5s linear both" }}
              />
            </span>
          </span>
        </div>
        </div>
      </div>
    </div>
  );
}