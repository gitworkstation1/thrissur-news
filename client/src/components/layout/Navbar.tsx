"use client";
import { announce } from "@/lib/navigate";
import { startTransition, useState, useEffect, useRef } from "react";
import {
  MapPin, Check, Moon, Sun, Search, PlaySquare, ShieldUser, Home, Bookmark, X,
  ChevronDown, ChevronRight
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useLiquidGlass } from "@/lib/useLiquidGlass";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [showLocations, setShowLocations] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("All Regions");
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [floatFrom, setFloatFrom] = useState<number | null>(null); // null: resting in the header
  const headerRef = useRef<HTMLElement>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [regionData, setRegionData] = useState<any[]>([]);
  const [expandedState, setExpandedState] = useState<string>("");
  const [expandedDistrict, setExpandedDistrict] = useState<string>("");

  const dropdownRef = useRef<HTMLDivElement>(null);
  // Liquid-glass refraction on the location / theme pill (same settings as before)
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMenuRef = useRef<HTMLButtonElement>(null);
  const menuWasOpen = useRef(false);
  const areaButtonRef = useRef<HTMLButtonElement>(null);
  const glassPillRef = useRef<HTMLDivElement>(null);
  useLiquidGlass(glassPillRef, { scale: -40, border: 0.15, mapBlur: 8 });

  // Restore the reader's chosen area (if any) and load the region list once
  useEffect(() => {
    try {
      const savedWard = localStorage.getItem("fides_ward");
      if (savedWard) setSelectedLocation(savedWard);
    } catch {}

    const fetchRegions = async () => {
      try {
        const res = await fetch("/api/lists/regions");
        if (!res.ok) throw new Error("Failed to fetch regions");
        const data = await res.json();

        if (Array.isArray(data) && data.length > 0) {
          setRegionData(data);
          setExpandedState(data[0].state);
          if (data[0].districts?.length > 0) setExpandedDistrict(data[0].districts[0].name);
        }
      } catch (error) {
        console.error("Navbar region fetch failed:", error);
        setRegionData([{ state: "Kerala", districts: [{ name: "Thrissur", locals: ["Irinjalakuda"] }] }]);
      }
    };
    fetchRegions();
  }, []);

  // Picking an area filters the home page by that ward (and remembers it on this device)
  const chooseLocation = (local: string) => {
    setSelectedLocation(local);
    setShowLocations(false);
    try {
      if (local === "All Regions") localStorage.removeItem("fides_ward");
      else localStorage.setItem("fides_ward", local);
    } catch {}
    const params = new URLSearchParams(window.location.pathname === "/" ? window.location.search : "");
    if (local === "All Regions") params.delete("ward");
    else params.set("ward", local);
    const qs = params.toString();
    announce(qs ? `/?${qs}` : "/");
    router.push(qs ? `/?${qs}` : "/");
  };

  // The area and theme buttons are always on screen. They sit in the header; as the header leaves they reappear just
  // under the category bar, ride up with the page and stop below the Latest News strip. The browser does the moving
  // (position: sticky), so they never lag behind the scroll or cross the strip.
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const header = headerRef.current?.getBoundingClientRect();
      if (!header) return;
      const pinned = parseFloat(getComputedStyle(document.body).getPropertyValue("--bar")) || 0;
      if (!pinned) return setFloatFrom(header.top + window.scrollY); // pages with their own top bar: simply stay put
      const last = document.querySelector("[data-section-bar]") ?? document.querySelector(".ticker-bar");
      const lastBox = last?.getBoundingClientRect();
      // The strip sticks, so on pages without a category bar its resting place is worked out from the header
      const below = last?.matches(".ticker-bar") ? header.bottom + pinned : (lastBox?.bottom ?? header.bottom);
      setFloatFrom(header.top < -6 ? Math.round(below + window.scrollY) + 8 : null);
    };
    const onScroll = () => { frame ||= requestAnimationFrame(measure); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    // Keyboard and screen reader users move into the menu, and back to the logo when it closes
    if (isMobileMenuOpen) closeMenuRef.current?.focus({ preventScroll: true });
    else if (menuWasOpen.current) menuButtonRef.current?.focus({ preventScroll: true });
    menuWasOpen.current = isMobileMenuOpen;
  }, [isMobileMenuOpen]);

  useEffect(() => {
    if (!isMobileMenuOpen && !showLocations) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (showLocations) areaButtonRef.current?.focus({ preventScroll: true });
      setIsMobileMenuOpen(false);
      setShowLocations(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMobileMenuOpen, showLocations]);

  // The theme is already on the page before it paints (see layout.tsx); just read it
  useEffect(() => setIsDarkMode(document.documentElement.classList.contains("dark")), []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowLocations(false);
      }
    }
    if (showLocations) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showLocations]);

  // Every colour switches in the same frame, so the tap answers straight away
  const toggleTheme = () => {
    const willBeDark = !isDarkMode;
    const root = document.documentElement;
    root.classList.add("theme-switching");
    root.classList.toggle("dark", willBeDark);
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")));
    startTransition(() => setIsDarkMode(willBeDark)); // the icon follows; colours come first
    try {
      localStorage.setItem("theme", willBeDark ? "dark" : "light");
    } catch {}
  };

  if (pathname === "/shorts") return null;

  return (
    <>
      {/* --- SIDE DRAWER BACKDROP (z-[100]) --- */}
      <div
        className={`fixed inset-0 bg-black/60 z-[100] transition-opacity duration-240 ease-glide ${
 isMobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
 }`}
        onClick={() => setIsMobileMenuOpen(false)}
      />

      {/* --- SIDE DRAWER CONTAINER (z-[101]) --- */}
      <div
        id="fides-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!isMobileMenuOpen}
        className={`fixed top-0 left-0 h-full w-[85vw] sm:w-[320px] max-w-[400px] bg-tile z-[101] flex flex-col transition-transform duration-240 ease-glide ${
 isMobileMenuOpen ? "translate-x-0 shadow-[30px_0_60px_rgba(0,0,0,0.15)]" : "-translate-x-full"
 }`}
      >
        <div className="flex items-center justify-between h-14 px-5 border-b border-line ">
          <span className="font-semibold tracking-tight text-lg text-fg">
            Fides<span className="text-accent">Menu</span>
          </span>
          <button
            ref={closeMenuRef}
            aria-label="Close menu"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`-mr-2 flex h-11 w-11 items-center justify-center text-fg2 hover:text-fg rounded-full bg-fill hover:bg-fill-strong transition duration-240 ${
 isMobileMenuOpen ? "rotate-0 opacity-100" : "-rotate-90 opacity-0"
 }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col p-3 gap-2 overflow-y-auto overflow-x-hidden">
          <Link
            href="/saved"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 p-3 rounded-xl bg-red-50 dark:bg-red-900/10 text-accent hover:bg-red-100 dark:hover:bg-red-900/20 group mb-2 transition duration-240 ${
 isMobileMenuOpen ? "translate-x-0 opacity-100 delay-[30ms]" : "-translate-x-8 opacity-0"
 }`}
          >
            <Bookmark className="w-5 h-5 fill-current opacity-80 group-hover:opacity-100 transition-opacity" />
            <span className="font-bold text-sm ">Saved News</span>
          </Link>

          <Link
            href="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 p-3 rounded-xl hover:bg-fill text-fg font-semibold text-sm transition duration-240 ${
 isMobileMenuOpen ? "translate-x-0 opacity-100 delay-[60ms]" : "-translate-x-8 opacity-0"
 }`}
          >
            <Home className="w-5 h-5 text-fg2" /> Home
          </Link>

          <Link
            href="/search"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 p-3 rounded-xl hover:bg-fill text-fg font-semibold text-sm transition duration-240 ${
 isMobileMenuOpen ? "translate-x-0 opacity-100 delay-[90ms]" : "-translate-x-8 opacity-0"
 }`}
          >
            <Search className="w-5 h-5 text-fg2" /> Search
          </Link>

          <Link
            href="/shorts"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 p-3 rounded-xl hover:bg-fill text-fg font-semibold text-sm transition duration-240 ${
 isMobileMenuOpen ? "translate-x-0 opacity-100 delay-[120ms]" : "-translate-x-8 opacity-0"
 }`}
          >
            <PlaySquare className="w-5 h-5 text-fg2" /> Shorts
          </Link>

          <div
            className={`w-full h-px bg-fill my-2 transition duration-240 ${
 isMobileMenuOpen ? "scale-x-100 opacity-100 delay-[150ms]" : "scale-x-0 opacity-0"
 }`}
          />

          {/* Staff only: opens the login page unless already signed in */}
          <Link
            href="/dashboard"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-3 p-3 rounded-xl hover:bg-fill text-fg font-semibold text-sm transition duration-240 ${
 isMobileMenuOpen ? "translate-x-0 opacity-100 delay-[180ms]" : "-translate-x-8 opacity-0"
 }`}
          >
            <ShieldUser className="w-5 h-5 text-fg2" /> Admin
          </Link>

        </div>
      </div>

      {/* --- HEADER ROOT (z-[90] keeps navbar & dropdowns above main page content) --- */}
      <header ref={headerRef} className="relative z-[97] w-full h-14">

        {/* SOLID BACKGROUND */}
        <div
          className={`absolute inset-0 w-full h-full bg-white border-b border-line dark:bg-[#111]`}
        />

        <div className="w-full h-full relative flex items-center px-4">

          {/* 1. LEFT: LOGO AS MENU TOGGLE */}
          <div className="h-full flex items-center relative z-20">
            <button
              ref={menuButtonRef}
              aria-haspopup="dialog"
              aria-expanded={isMobileMenuOpen}
              aria-controls="fides-menu"
              onClick={() => setIsMobileMenuOpen(true)}
              className={`h-full flex items-center rounded-lg group`}
              aria-label="Open Menu"
            >
              <Image
                src="/fides-logo-ui.webp"
                alt=""
                width={120}
                height={56}
                style={{ width: "auto" }}
                className="h-full w-auto object-contain transition duration-240 origin-left group-hover:scale-[1.03] group-active:scale-95 dark:drop-shadow-[0_0_2px_rgba(255,255,255,0.8)]"
                priority
              />
            </button>
          </div>

          {/* 2. CENTER: PERMANENTLY CENTERED TEXT */}
          <div
            className={`absolute inset-0 flex items-center justify-center pointer-events-none z-10`}
          >
            <Link
              href="/"
              className="pointer-events-auto flex h-11 items-center text-xl md:text-2xl font-bold tracking-tight whitespace-nowrap"
            >
              <span className="text-fg transition-colors">Fides</span>
              <span className="text-accent">News</span>
            </Link>
          </div>

          {/* 3. RIGHT: ICON GROUP */}
          <div className="ml-auto flex items-center gap-4 xl:gap-6 relative z-20">

            {/* Nav Links */}
            <nav
              aria-label="Main"
              className={`hidden md:flex items-center gap-2 xl:gap-4 font-bold text-sm`}
            >
              <Link href="/" aria-label="Home" aria-current={pathname === "/" ? "page" : undefined} className={`flex h-9 min-w-9 items-center justify-center gap-2 p-1 transition-colors ${pathname === '/' ? 'text-accent' : 'text-fg2 hover:text-black dark:hover:text-white'}`}>
                <Home className="w-5 h-5 xl:w-4 xl:h-4" />
                <span className="hidden xl:block">Home</span>
              </Link>
              <Link href="/search" aria-label="Search" aria-current={pathname === "/search" ? "page" : undefined} className={`flex h-9 min-w-9 items-center justify-center gap-2 p-1 transition-colors ${pathname === '/search' ? 'text-accent' : 'text-fg2 hover:text-black dark:hover:text-white'}`}>
                <Search className="w-5 h-5 xl:w-4 xl:h-4" />
                <span className="hidden xl:block">Search</span>
              </Link>
              <Link href="/shorts" aria-label="Shorts" className={`flex h-9 min-w-9 items-center justify-center gap-2 p-1 transition-colors ${pathname === '/shorts' ? 'text-accent' : 'text-fg2 hover:text-black dark:hover:text-white'}`}>
                <PlaySquare className="w-5 h-5 xl:w-4 xl:h-4" />
                <span className="hidden xl:block">Shorts</span>
              </Link>
            </nav>

            {/* Room for the area and theme buttons, which float (below) */}
            <div aria-hidden="true" className="w-[118px] max-md:w-[106px] max-[379px]:w-[96px]" />
          </div>
        </div>
      </header>

      {/* Measured from the header while resting in it, and from the whole page once floating */}
      <div className={`h-0 w-full ${floatFrom === null ? "relative" : ""}`}>
      <div
        className={`pointer-events-none absolute right-4 z-[97] flex flex-col items-end ${floatFrom === null ? "-top-14" : "bottom-0"}`}
        style={floatFrom === null ? undefined : { top: floatFrom }}
      >
            {/* GLASS PILL & ANIMATED THEME SWITCHER */}
            <div
              ref={dropdownRef}
              className={`pointer-events-auto flex w-max items-center ${
 floatFrom === null ? "pill-in-a h-14" : "pill-in-b sticky top-[calc(var(--bar)+8px)] max-md:top-[calc(var(--bar)+4px)]"
 }`}
            >

              {/* SINGLE UNIFIED GLASS PILL (z-50) */}
              <div ref={glassPillRef} className="glass-material flex items-center gap-1 rounded-full p-1 max-md:gap-0 max-md:p-0.5 shadow-md relative z-50">
                {/* Location Button */}
                <button
                  ref={areaButtonRef}
                  type="button"
                  onClick={(e) => { 
                    e.preventDefault(); 
                    e.stopPropagation(); 
                    setShowLocations((prev) => !prev); 
                  }}
                  aria-label={`Choose area (current: ${selectedLocation})`}
                  aria-expanded={showLocations}
                  className={`flex flex-col items-center justify-center w-[48px] sm:w-[64px] py-1 max-md:w-[56px] max-[379px]:w-[46px] max-md:h-11 transition-colors relative z-50 rounded-full cursor-pointer hover:bg-black/5 dark:hover:bg-white/10 ${
 showLocations ? 'text-accent' : 'text-fg'
 }`}
                >
                  <MapPin className="h-5 w-5 mb-0.5" />
                  <span className="text-xs max-md:text-sm font-semibold w-full text-center truncate px-1">
                    {selectedLocation === "All Regions" ? "All" : selectedLocation}
                  </span>
                </button>

                {/* Subtle Divider Line */}
                <div className="w-[1px] h-6 bg-black/10 dark:bg-white/10 rounded-full" />

                {/* Animated Theme Toggle */}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); toggleTheme(); }}
                  aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
                  className="relative z-10 w-9 h-9 max-md:w-11 max-md:h-11 flex items-center justify-center overflow-hidden rounded-full transition-colors cursor-pointer text-fg hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <Sun
                    className={`absolute h-5 w-5 transition-all duration-240 ease-[cubic-bezier(0.32,0.72,0,1)] ${
 isDarkMode ? "rotate-0 scale-100 opacity-100" : "rotate-90 scale-0 opacity-0"
 }`}
                  />
                  <Moon
                    className={`absolute h-5 w-5 transition-all duration-240 ease-[cubic-bezier(0.32,0.72,0,1)] ${
 isDarkMode ? "-rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
 }`}
                  />
                </button>

              </div>


              {/* OVERLAY FOR CLOSING DROPDOWN ON MOBILE TAP (z-40) */}
              <div
                className={`fixed inset-0 z-40 transition-opacity duration-240 ${
 showLocations ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
 }`}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLocations(false);
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                  setShowLocations(false);
                }}
              />

              {/* REGION ACCORDION DROPDOWN CONTAINER (z-[60] keeps dropdown above pill & overlay) */}
              <div
                inert={!showLocations}
                className={`absolute top-[calc(100%+12px)] right-0 mt-2 w-64 sm:w-72 bg-tile shadow-2xl border border-line overflow-hidden max-h-[75vh] overflow-y-auto z-[60] transition duration-240 ease-glide origin-top-right custom-scrollbar ${
 showLocations 
 ? "opacity-100 translate-y-0 rounded-xl pointer-events-auto" 
 : "opacity-0 -translate-y-2 rounded-xl pointer-events-none"
 }`}
              >
                <div className="bg-page px-4 py-3 border-b border-line sticky top-0 z-10 flex justify-between items-center">
                  <span className="text-xs max-md:text-sm font-bold text-fg2 ">Select Region</span>
                </div>

                <div className="flex flex-col relative z-0">
                  <button
                    onClick={(e) => { e.stopPropagation(); chooseLocation("All Regions"); }}
                    className={`flex items-center justify-between w-full px-4 py-3 text-sm font-bold border-b border-line transition-colors outline-none ${
 selectedLocation === "All Regions" ? "text-accent bg-red-50/50 dark:bg-red-500/10" : "text-fg hover:bg-fill"
 }`}
                  >
                    <span>All Regions</span>
                    {selectedLocation === "All Regions" && <Check className="w-4 h-4" />}
                  </button>
                  {regionData.length === 0 ? (
                    <div className="p-8 text-center text-sm font-bold text-fg2">Loading regions...</div>
                  ) : (
                    regionData.map((stateObj) => (
                      <div key={stateObj.state} className="flex flex-col border-b border-line last:border-none">

                        {/* State Level */}
                        <button
                          aria-expanded={expandedState === stateObj.state}
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedState(expandedState === stateObj.state ? "" : stateObj.state);
                          }}
                          className="flex items-center justify-between w-full px-4 py-3 text-sm font-semibold text-[#547A6B] dark:text-[#7DA492] bg-gray-50/50 dark:bg-[#111] hover:bg-[#547A6B]/10 transition-colors -outline-offset-2"
                        >
                          <span className="uppercase tracking-wider">{stateObj.state}</span>
                          <ChevronDown className={`w-4 h-4 transition-transform duration-240 ${expandedState === stateObj.state ? "rotate-180" : ""}`} />
                        </button>

                        {/* District Level */}
                        <div inert={expandedState !== stateObj.state} className={`overflow-hidden transition-all duration-240 ease-glide ${expandedState === stateObj.state ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0"}`}>
                          {stateObj.districts.map((district: any) => (
                            <div key={district.name} className="flex flex-col">
                              <button
                                aria-expanded={expandedDistrict === district.name}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setExpandedDistrict(expandedDistrict === district.name ? "" : district.name);
                                }}
                                className="flex items-center justify-between w-full px-4 py-3 pl-6 text-sm font-bold text-fg bg-tile hover:bg-fill border-t border-line transition-colors -outline-offset-2"
                              >
                                <span className="flex items-center gap-2">
                                  <span className="w-1.5 h-1.5 bg-[#FF6B6B] rounded-full shadow-[0_0_8px_rgba(255,107,107,0.6)]"></span>
                                  {district.name}
                                </span>
                                <ChevronRight className={`w-4 h-4 text-fg2 transition-transform duration-240 ${expandedDistrict === district.name ? "rotate-90" : ""}`} />
                              </button>

                              {/* Locals Level */}
                              <div inert={expandedDistrict !== district.name} className={`overflow-hidden transition-all duration-240 ease-glide bg-gray-50/50 dark:bg-black/20 ${expandedDistrict === district.name ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"}`}>
                                {district.locals.map((local: string) => {
                                  const isSelected = selectedLocation === local;
                                  return (
                                    <button
                                      key={local}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        chooseLocation(local);
                                      }}
                                      className={`flex items-center justify-between w-full px-4 py-3 pl-11 text-sm font-semibold transition-colors -outline-offset-2
 ${isSelected
 ? 'bg-[#FF6B6B]/10 text-[#FF6B6B] dark:bg-[#FF6B6B]/20'
 : 'hover:bg-white dark:hover:bg-gray-800 hover:text-[#547A6B] dark:hover:text-[#7DA492] text-fg2'}`}
                                    >
                                      <span>{local}</span>
                                      {isSelected && <Check className="w-4 h-4 text-[#FF6B6B]" />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
      </div>
      </div>
    </>
  );
}