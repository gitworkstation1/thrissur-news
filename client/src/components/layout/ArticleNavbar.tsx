"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation"; 
import { ChevronLeft, Share2, Check } from "lucide-react";
import BookmarkButton from "@/components/ui/BookmarkButton";
import LiquidGlassButton from "@/components/ui/LiquidGlassButton"; 

export default function ArticleNavbar({ article }: { article: any }) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mounted, setMounted] = useState(false); 
  const [copied, setCopied] = useState(false);
  const router = useRouter(); 

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: article?.headline || "Fides News Article",
          text: "Check out this article on Fides News",
          url: window.location.href,
        });
      } catch {
        /* reader cancelled */
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // ⚡ THE FIX: Smart Back Function
  const handleBack = () => {
    if (window.history.length > 2) {
      router.back(); // Restores scroll position natively
    } else {
      router.push("/"); // Safe fallback if they opened the link in a new tab
    }
  };

  const fullNavbar = (
    <div 
      inert={isScrolled}
      className={`fixed top-0 inset-x-0 z-[90] bg-tile/95 backdrop-blur-md border-b border-line px-4 h-14 flex items-center justify-between transition-transform duration-240 ease-glide ${
 isScrolled ? "-translate-y-full" : "translate-y-0"
 }`}
    >
      {/* 1. LIQUID GLASS MAIN BACK BUTTON */}
      <LiquidGlassButton 
        onClick={handleBack} // ⚡ Updated to use handleBack
        className="flex items-center gap-2 p-2 max-md:h-11 max-md:pr-4 -ml-2 text-fg"
      >
        <ChevronLeft className="w-5 h-5" />
        <span className="text-sm font-bold">Back to News</span>
      </LiquidGlassButton>
      
      <div className="flex items-center gap-3 max-md:gap-0 max-md:-mr-3">
        <button onClick={handleShare} aria-label={copied ? "Link copied" : "Share this story"} className="p-2 max-md:p-3 rounded-full hover:bg-fill transition-colors group">
          {copied ? (
            <Check className="w-5 h-5 text-green-600" />
          ) : (
            <Share2 className="w-5 h-5 text-fg group-hover:text-black dark:group-hover:text-white transition-colors" />
          )}
        </button>
        <BookmarkButton article={article} className="h-9 w-9 rounded-full hover:bg-fill max-md:h-11 max-md:w-11" />
      </div>
    </div>
  );

  const floatingPill = (
    <div 
      inert={!isScrolled}
      className={`transition-opacity duration-240 ease-glide z-[9999] ${
 isScrolled ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
 }`}
      style={{
        position: 'fixed',
        top: '35px', 
        left: '16px'
      }}
    >
      {/* 2. LIQUID GLASS FLOATING BACK BUTTON */}
      <LiquidGlassButton 
        onClick={handleBack} // ⚡ Updated to use handleBack
        aria-label="Back"
        className="flex items-center justify-center w-11 h-11 text-fg"
      >
        <ChevronLeft className="w-6 h-6 -ml-0.5 text-fg" />
      </LiquidGlassButton>
    </div>
  );

  return (
    <>
      {fullNavbar}
      {mounted && createPortal(floatingPill, document.body)}
    </>
  );
}