"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import Image from "@/components/ui/SafeImage";
import { sanitizeHtml } from "@/lib/sanitize";
import { formatLongDate, langOf } from "@/lib/format";
import { fetchArticles } from "@/lib/api";
import { X, Flame, Flower2 } from "lucide-react";
import CategoryMenu from "@/components/layout/CategoryMenu";
import { createPortal } from "react-dom"; 

export default function ObituaryWall({ initial }: { initial: any[] | null }) {
  // The first notices arrive with the page, so nothing jumps while it loads
  const [obituaries, setObituaries] = useState<any[]>(initial ?? []);
  const [isLoading, setIsLoading] = useState(initial === null);
  const [activeObituary, setActiveObituary] = useState<any | null>(null);
  
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  
  const [particles, setParticles] = useState<Array<{left: string, top: string, duration: string, delay: string, size: string, isPetal: boolean}>>([]);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    setParticles(
      Array.from({ length: 15 }).map((_, i) => ({
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        duration: `${15 + Math.random() * 20}s`,
        delay: `-${Math.random() * 20}s`,
        size: `${2 + Math.random() * 4}px`,
        isPetal: i % 4 === 0
      }))
    );
  }, []);

  useEffect(() => {
    if (activeObituary || fullscreenImage) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [activeObituary, fullscreenImage]);

  useEffect(() => {
    if (initial !== null) return;
    const loadObituaries = async () => {
      try {
        const response = await fetchArticles("Obituary", "", 1, 20, "published", "All Places");
        const fetchedArticles = response.articles || [];
        setObituaries(fetchedArticles);
      } catch (error) {
        setObituaries([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadObituaries();
  }, [initial]);

  // Escape closes the photo first, then the notice; focus returns to the card that was opened
  const opener = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const isOpen = Boolean(activeObituary);
  useEffect(() => {
    if (!isOpen) return;
    opener.current = document.activeElement as HTMLElement;
    closeRef.current?.focus();
    return () => opener.current?.focus({ preventScroll: true });
  }, [isOpen]);
  useEffect(() => {
    if (!isOpen && !fullscreenImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (fullscreenImage) setFullscreenImage(null);
      else setActiveObituary(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, fullscreenImage]);

  const formatDate = (dateString: string) => formatLongDate(dateString);

  return (
    <>
      <div className="min-h-screen bg-page relative overflow-hidden">
        
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-black/5 via-transparent to-transparent dark:from-white/5 pointer-events-none" />
        
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {particles.map((p, i) => (
            p.isPetal ? (
              <Flower2
                key={i}
                strokeWidth={1}
                className="absolute text-black/10 dark:text-white/15"
                style={{
                  left: p.left, top: p.top,
                  width: `calc(${p.size} * 3)`, height: `calc(${p.size} * 3)`,
                  animation: `floatUpFade ${p.duration} linear infinite`,
                  animationDelay: p.delay
                }}
              />
            ) : (
              <div 
                key={i}
                className="absolute bg-black/10 dark:bg-white/20 rounded-full blur-[1px]"
                style={{
                  left: p.left, top: p.top, width: p.size, height: p.size,
                  animation: `floatUpFade ${p.duration} linear infinite`,
                  animationDelay: p.delay
                }}
              />
            )
          ))}
        </div>

        <style jsx global>{`
          @keyframes floatUpFade {
            0% { transform: translateY(10vh) scale(0.8); opacity: 0; }
            20% { opacity: 0.4; }
            80% { opacity: 0.4; }
            100% { transform: translateY(-30vh) scale(1.2); opacity: 0; }
          }
        `}</style>
        
        <div className="relative z-[95]">
          <Suspense fallback={<div className="h-12 border-b border-line bg-tile" />}>
            <CategoryMenu />
          </Suspense>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-3 max-md:px-4 sm:px-6 py-8 max-md:py-4 md:py-12">
          
          {/* Plain Card with Glowing Flame and Colored Flower */}
          <div className="relative pt-16 pb-14 max-md:pt-8 max-md:pb-7 mb-8 max-md:mb-5 sm:mb-12 flex flex-col items-center justify-center text-center rounded-3xl bg-tile border border-line ">
            
            <div className="relative z-10 flex flex-col items-center">
              
              <div className="relative mb-4 flex items-center justify-center">
                <Flame className="w-8 h-8 text-orange-500 relative z-10 drop-shadow-[0_0_8px_rgba(249,115,22,0.8)] " fill="currentColor" />
                <div className="absolute w-8 h-8 bg-orange-500/50 blur-md rounded-full " />
              </div>
              
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-serif text-fg mb-4 sm:mb-5 tracking-tight drop-shadow-sm">
                In Loving Memory
              </h1>
              
              <div className="flex items-center justify-center gap-3 sm:gap-3 mb-4 sm:mb-6" aria-hidden="true">
                <div className="w-10 sm:w-16 h-[1px] bg-gradient-to-r from-transparent to-gray-400 dark:to-gray-500 rounded-full" />
                <Flower2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500 dark:text-rose-400" strokeWidth={2} />
                <div className="w-10 sm:w-16 h-[1px] bg-gradient-to-l from-transparent to-gray-400 dark:to-gray-500 rounded-full" />
              </div>
              
              <p className="text-fg max-w-2xl text-xs max-md:text-sm sm:text-sm md:text-base px-6 max-md:text-base font-sans font-medium">
                Honoring the lives, stories, and legacies of those we've lost in our community.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div role="status" aria-label="Loading" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6 xl:gap-8">
              {Array.from({ length: 4 }, (_, i) => <div key={i} className="aspect-[3/5] rounded-2xl border border-line bg-tile motion-safe:animate-pulse" />)}
            </div>
          ) : obituaries.length === 0 ? (
            <div className="py-20 text-center">
              <Flower2 strokeWidth={1} className="w-10 h-10 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
              <p className="text-sm font-semibold text-fg2">No obituaries have been published yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6 xl:gap-8">
              {obituaries.map((obituary, index) => (
                <div 
                  key={obituary._id}
                  onClick={() => setActiveObituary(obituary)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActiveObituary(obituary); } }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Read obituary: ${obituary.headline}`}
                  className="group relative bg-tile border border-line rounded-xl sm:rounded-2xl overflow-hidden hover:-translate-y-1 transition duration-240 flex flex-col cursor-pointer shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-xl"
                >
                  <div className="absolute top-2 left-2 sm:top-4 sm:left-4 z-30 flex items-center gap-1 sm:gap-2 bg-black/70 backdrop-blur-md text-white/90 text-xs max-md:text-sm sm:text-xs px-2 py-1 sm:px-3 sm:py-1.5 rounded-full border border-white/10">
                    <span className="w-1 h-1 rounded-full bg-gray-300" />
                    <span className="hidden sm:inline">In Memoriam</span>
                    <span className="sm:hidden">Memorial</span>
                  </div>

                  <div className="aspect-[3/4] relative bg-fill overflow-hidden">
                    <Image 
                      src={obituary.media?.[0]?.url || ""} 
                      alt={obituary.headline} 
                      fill 
                      priority={index < 2}
                      sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 300px"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-240 ease-glide grayscale-[20%]" 
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-240" />
                  </div>
                  
                  <div className="p-3 sm:p-6 relative flex flex-col flex-grow justify-between overflow-hidden">
                    <Flower2
                      aria-hidden="true"
                      strokeWidth={1}
                      className="absolute -bottom-2 -right-2 w-14 h-14 sm:w-20 sm:h-20 text-red-500 opacity-10 dark:opacity-20 pointer-events-none"
                    />
                    <div className="relative z-10">
                      <h2 lang={langOf(obituary.headline)} className="text-base sm:text-xl font-bold font-serif text-fg mb-1 sm:mb-2 line-clamp-2 max-md:line-clamp-3 leading-snug max-md:leading-[1.45]">{obituary.headline}</h2>
                      <p className="text-xs max-md:text-sm sm:text-sm text-fg2 line-clamp-2 sm:line-clamp-3 leading-relaxed">{obituary.body?.replace(/<[^>]*>?/gm, '')}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* --- MODAL PORTAL --- */}
      {isMounted && activeObituary && createPortal(
        <div role="dialog" aria-modal="true" aria-label={activeObituary.headline} className="fixed inset-0 z-[999999] flex items-center justify-center p-4 touch-none">
          <div 
            className="absolute inset-0 bg-black/80 backdrop-blur-md transition-opacity pointer-events-auto" 
            onClick={() => setActiveObituary(null)} 
          />
          
          <div className="relative bg-page max-w-lg w-full max-h-[85vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] rounded-2xl sm:rounded-3xl p-0 shadow-2xl border border-line pop-in pointer-events-auto">
            
            <div 
              className="relative w-full h-80 sm:h-[400px] overflow-hidden bg-fill cursor-zoom-in group"
              onClick={() => {
                if (activeObituary.media?.[0]?.url) {
                  setFullscreenImage(activeObituary.media[0].url);
                }
              }}
            >
              {activeObituary.media?.[0]?.url && (
                <Image 
                  src={activeObituary.media[0].url} 
                  alt={activeObituary.headline} 
                  fill 
                  className="object-cover grayscale-[10%] group-hover:scale-[1.03] transition-transform duration-240 ease-glide" 
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
              
              <button 
                ref={closeRef}
                aria-label="Close"
                onClick={(e) => { 
                  e.stopPropagation(); 
                  setActiveObituary(null); 
                }} 
                className="absolute top-4 right-4 p-2 max-md:p-3 bg-black/40 hover:bg-black/60 backdrop-blur-md text-white rounded-full transition z-10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 relative -mt-12 bg-page rounded-t-2xl sm:rounded-t-3xl z-10 pointer-events-auto">
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-fg mb-2">{activeObituary.headline}</h2>
              <div className="flex items-center justify-between mb-6 sm:mb-8 border-b border-line pb-6">
                <p className="text-xs max-md:text-sm sm:text-xs text-fg2 font-bold flex flex-col gap-1">
                  <span className="flex items-center gap-2">
                    <Flower2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gray-300 dark:text-gray-600 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    {activeObituary.location?.ward}
                  </span>
                  <span className="text-fg2 pl-[18px] sm:pl-5">{formatDate(activeObituary.createdAt)}</span>
                </p>
              </div>
              
              <div className="prose dark:prose-invert font-sans text-fg2 leading-relaxed text-sm md:text-base" dangerouslySetInnerHTML={{ __html: sanitizeHtml(activeObituary.body) }} />
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* --- FULLSCREEN IMAGE LIGHTBOX PORTAL --- */}
      {isMounted && fullscreenImage && createPortal(
        <div 
          className="fixed inset-0 z-[9999999] bg-black/95 flex items-center justify-center p-2 sm:p-8 touch-none fade-in cursor-zoom-out"
          onClick={() => setFullscreenImage(null)}
        >
          <button 
            aria-label="Close photo"
            className="absolute top-4 right-4 sm:top-8 sm:right-8 p-3 text-white/50 hover:text-white bg-black/50 hover:bg-black/80 rounded-full transition z-50"
            onClick={(e) => {
              e.stopPropagation();
              setFullscreenImage(null);
            }}
          >
            <X className="w-6 h-6 sm:w-8 sm:h-8" />
          </button>
          
          <div className="relative w-full h-full max-w-5xl max-h-screen">
            <Image 
              src={fullscreenImage} 
              alt={activeObituary?.headline || "Photo"} 
              fill 
              className="object-contain"
              priority
            />
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
