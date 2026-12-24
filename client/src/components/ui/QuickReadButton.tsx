"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation"; 
import Link from "next/link"; 

export default function QuickReadButton() {
  const pathname = usePathname(); 
  const [isScrolled, setIsScrolled] = useState(false);
  const [isReading, setIsReading] = useState(false); // scrolling down through a page

  // Shrinks to an icon while you scroll the page or the Top ten list
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = (e?: Event) => {
      const y = window.scrollY;
      if (y < 120) setIsReading(false);
      else if (Math.abs(y - last) > 4) setIsReading(y > last);
      last = y;
      const t = e?.target;
      const inner = t instanceof HTMLElement ? t.scrollTop : 0;
      setIsScrolled(window.scrollY > 50 || inner > 50);
    };
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll, { capture: true });
  }, []);

  // Flash Read is a news feature: only show it where readers are browsing stories.
  // (It used to sit on top of the Login button, the Sudoku keypad, the Saved page, etc.)
  const showOn =
    pathname === "/" ||
    pathname === "/breaking-news" ||
    pathname.startsWith("/full-coverage/");
  if (!showOn) {
    return null;
  }

  // Phones: the label shows on the home page only. Computers: a round icon in the margin, and the label on hover,
  // so the button never covers a headline.
  const iconOnly = pathname !== "/";

  return (
    <Link 
      href="/quick-read"
      aria-label="Flash Read: quick summaries of the latest stories"
      className={`
 fab-left fixed left-4 md:left-1.5 z-[70] 
 flex items-center justify-center rounded-full
 transition-all duration-240 ease-glide overflow-hidden h-11 max-md:h-12 
 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:bottom-6
 
 bg-brand text-white
 
 shadow-float
 hover:bg-brand-deep active:scale-95
 
 ${iconOnly && isReading ? 'max-md:pointer-events-none max-md:translate-y-4 max-md:opacity-0 max-md:focus-visible:translate-y-0 max-md:focus-visible:opacity-100' : ''}
 ${iconOnly ? 'max-md:!w-12 max-md:!px-0 max-md:!gap-0' : ''}
 ${isScrolled ? 'max-md:w-12 max-md:px-0 max-md:gap-0' : 'max-md:w-[136px] max-md:px-4 max-md:gap-2'}
 md:w-11 md:gap-0 md:px-0 md:hover:w-[124px] md:hover:gap-2 md:hover:px-4 group/flash
 [.socials-open_&]:w-12
 [.socials-open_&]:px-0
 [.socials-open_&]:gap-0
 `}
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 max-md:w-5 max-md:h-5 flex-shrink-0">
        <path fillRule="evenodd" d="M14.615 1.595a.75.75 0 01.359.852L12.982 9.75h7.268a.75.75 0 01.548 1.262l-10.5 11.25a.75.75 0 01-1.272-.71l1.992-7.302H3.75a.75.75 0 01-.548-1.262l10.5-11.25a.75.75 0 01.913-.143z" clipRule="evenodd" />
      </svg>
      <span className={`font-bold text-sm whitespace-nowrap transition-all duration-240 
 ${iconOnly ? 'max-md:!max-w-0 max-md:!opacity-0' : ''}
 ${isScrolled ? 'max-md:opacity-0 max-md:max-w-0' : 'max-md:opacity-100 max-md:max-w-[100px]'}
 md:max-w-0 md:opacity-0 md:group-hover/flash:max-w-[100px] md:group-hover/flash:opacity-100
 [.socials-open_&]:opacity-0 
 [.socials-open_&]:max-w-0 
 `}>
        Flash read
      </span>
    </Link>
  );
}