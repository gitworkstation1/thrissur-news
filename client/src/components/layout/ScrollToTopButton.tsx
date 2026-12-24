"use client";
import { useState, useEffect } from "react";
import { ArrowUp } from "lucide-react";

export default function ScrollToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Phones: only when the reader heads back up, so it isn't in the way while reading down
    let last = window.scrollY;
    const toggleVisibility = () => {
      const y = window.scrollY;
      if (window.innerWidth >= 768) setIsVisible(y > 300);
      else if (y < 900) setIsVisible(false);
      else if (Math.abs(y - last) > 4) setIsVisible(y < last);
      last = y;
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    toggleVisibility();

    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div
      inert={!isVisible}
      className={`
 fab-top fixed bottom-[calc(9.5rem+env(safe-area-inset-bottom))] md:bottom-6 left-1/2 -translate-x-1/2 max-md:left-4 max-md:translate-x-0 z-[65]
 transform-gpu will-change-[opacity,transform]
 transition duration-240 ease-[cubic-bezier(0.32,0.72,0,1)]
 ${isVisible ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-4 pointer-events-none"}
 `}
    >
      <button
        onClick={scrollToTop}
        className="
 flex items-center gap-2 h-12 w-12 justify-center rounded-full shadow-float
 bg-white/95 dark:bg-black/95 backdrop-blur-md border border-line 
 text-fg text-xs max-md:text-sm font-semibold 
 hover:scale-[1.03] active:scale-95 transition-transform duration-200
 "
        aria-label="Scroll back to top"
      >
        <ArrowUp className="w-4 h-4 text-accent stroke-[3px]" />

      </button>
    </div>
  );
}