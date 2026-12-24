"use client";
import { announce } from "@/lib/navigate";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown } from "lucide-react";

const PLACES = ["All Places", "Thrissur Central", "East Fort", "Viyyur", "Ollur", "Cheruthuruthy", "Kodungallur"];

export default function PlacesMenu() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close on Escape or a tap anywhere else
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    const onDown = (e: PointerEvent) => !rootRef.current?.contains(e.target as Node) && setIsOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [isOpen]);
  
  const selectedPlace = searchParams.get("ward") || "All Places";

  const handleSelect = (place: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (place === "All Places") {
      params.delete("ward");
    } else {
      params.set("ward", place);
    }
    announce(`/?${params.toString()}`);
    router.push(`/?${params.toString()}`);
    setIsOpen(false);
  };

  return (
    <div ref={rootRef} className="relative mb-6 max-md:mb-4">
      <div className="flex items-center justify-between">
        <h2 className="section-title">
          Local Updates
        </h2>

        {/* Inline Selector Button */}
        <button 
          ref={buttonRef}
          aria-expanded={isOpen}
          aria-label={`Choose place (current: ${selectedPlace})`}
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 text-xs max-md:text-sm font-bold text-fg2 hover:text-accent transition-colors bg-fill px-3 h-8 max-md:h-11 max-md:px-4 max-md:text-sm rounded-full"
        >
          <span className="truncate max-w-[120px]">{selectedPlace}</span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-10 max-md:top-12 z-50 w-48 bg-tile border border-line rounded-xl shadow-float overflow-hidden pop-in">
          {PLACES.map((place) => (
            <button
              key={place}
              onClick={() => handleSelect(place)}
              aria-current={selectedPlace === place || undefined}
              className={`block w-full text-left px-4 py-3 text-sm hover:bg-fill ${
 selectedPlace === place ? "text-accent font-bold" : "text-fg"
 }`}
            >
              {place}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}