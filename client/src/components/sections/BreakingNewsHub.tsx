"use client";

import { useState, useEffect, Suspense, useRef } from "react"; 
import Link from "next/link";
import Image from "@/components/ui/SafeImage";
import { fetchArticles } from "@/lib/api";
import { Calendar, MapPin, Filter, ChevronDown, X, Check, ChevronLeft, ChevronRight } from "lucide-react";
import CategoryMenu from "@/components/layout/CategoryMenu";
import StoryTime from "@/components/ui/StoryTime";
import { langOf } from "@/lib/format";

const THRISSUR_WARDS = [
  "All Places", "Thrissur Central", "East Fort", "Viyyur", "Ollur", 
  "Cheruthuruthy", "Kodungallur", "Guruvayur", "Puthukkad",
  "Chavakkad", "Kunnamkulam", "Wadakkanchery", "Anthikkad"
];

const CATEGORIES = ["All", "Crime", "Politics", "Sports", "Business", "Education", "Local", "Health"];

export default function BreakingNewsHub({ initialArticles }: { initialArticles: any[] | null }) {
  // The first stories arrive with the page; the browser only asks again when a filter changes
  const [articles, setArticles] = useState<any[]>(initialArticles ?? []);
  const [isLoading, setIsLoading] = useState(initialArticles === null);
  const useInitial = useRef(initialArticles !== null);
  
  // Filter States
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedWard, setSelectedWard] = useState("All Places");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Custom Dropdown State
  const [activeDropdown, setActiveDropdown] = useState<"location" | "category" | "date" | null>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  
  // Custom Calendar State
  const [viewDate, setViewDate] = useState(new Date());

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setActiveDropdown(null);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (useInitial.current) {
      useInitial.current = false;
      return;
    }
    let current = true;
    const loadBreakingNews = async () => {
      setIsLoading(true);
      try {
        const response = await fetchArticles(
          selectedCategory, 
          "", 
          1, 
          50, 
          "published", 
          selectedWard, 
          true, 
          selectedDate 
        );
        if (current) setArticles(response.articles || []);
      } catch (error) {
        console.error("Failed to load breaking news", error);
      } finally {
        if (current) setIsLoading(false);
      }
    };

    loadBreakingNews();
    return () => { current = false; };
  }, [selectedDate, selectedWard, selectedCategory]); 

  const getDisplayDate = () => {
    if (!selectedDate) return "Anytime";
    // selectedDate is a plain YYYY-MM-DD string; format it without timezone shifting
    const [y, m, d] = selectedDate.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" });
  };

  // --- CALENDAR LOGIC ---
  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay();
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  
  const handlePrevMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };
  
  const handleNextMonth = (e: React.MouseEvent) => {
    e.stopPropagation();
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  const handleDateSelect = (day: number) => {
    const newDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    // Format to YYYY-MM-DD for the API
    const formatted = `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}-${String(newDate.getDate()).padStart(2, '0')}`;
    setSelectedDate(formatted);
    setActiveDropdown(null);
  };

  return (
    <div className="min-h-screen bg-page">
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scroll::-webkit-scrollbar { width: 4px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #fee2e2; border-radius: 10px; }
        .dark .custom-scroll::-webkit-scrollbar-thumb { background: #333; }
      `}} />

      <Suspense fallback={<div className="h-12 border-b border-line bg-tile" />}>
        <CategoryMenu />
      </Suspense>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 max-md:py-5">
        
        {/* Header Section */}
        <div className="flex flex-col items-center justify-center text-center mb-8">
          <div className="flex items-center gap-3 mb-2">
            <span className="relative flex h-4 w-4">
              <span className="relative inline-flex rounded-full h-4 w-4 bg-brand"></span>
            </span>
            <h1 className="text-3xl md:text-4xl font-bold text-fg ">
              Breaking News Hub
            </h1>
          </div>
          <p className="text-fg2 text-sm md:text-base">
            Live updates and major headlines across Thrissur.
          </p>
        </div>

        {/* CUSTOM PREMIUM FILTER TOOLBAR */}
        <div 
          ref={filterRef}
          className="bg-tile border border-line p-1.5 rounded-2xl md:rounded-full shadow-[0_8px_30px_rgba(0,0,0,0.04)] mb-10 max-md:mb-5 flex flex-col md:flex-row items-stretch justify-between relative max-w-5xl mx-auto z-40"
        >
          
          {/* 1. Custom Date Filter */}
          <div className="relative w-full md:flex-1">
            <button 
              onClick={() => setActiveDropdown(activeDropdown === "date" ? null : "date")}
              aria-expanded={activeDropdown === "date"}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-fill rounded-xl md:rounded-full transition group -outline-offset-2"
            >
              <div className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-full bg-red-50 dark:bg-red-500/10 text-accent group-hover:scale-[1.03] transition-transform">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="flex flex-col flex-1 text-left relative pointer-events-none">
                <span className="text-xs max-md:text-sm font-semibold text-fg2 mb-0.5">Date</span>
                <span className={`text-sm font-bold truncate pr-6 transition-colors ${activeDropdown === "date" || selectedDate ? "text-accent" : "text-fg"}`}>
                  {getDisplayDate()}
                </span>
                <ChevronDown className={`w-4 h-4 text-fg2 absolute right-0 bottom-0 transition-transform duration-240 ${activeDropdown === "date" ? "rotate-180 text-accent" : ""}`} />
              </div>
            </button>

            {/* CUSTOM CALENDAR DROPDOWN */}
            {activeDropdown === "date" && (
              <div className="absolute top-[calc(100%+8px)] left-0 md:left-4 w-[280px] bg-tile border border-line rounded-3xl shadow-float p-5 z-50 pop-in">
                
                {/* Calendar Header */}
                <div className="flex items-center justify-between mb-4">
                  <button onClick={handlePrevMonth} aria-label="Previous month" className="p-2 hover:bg-fill rounded-full text-fg2 transition-colors">
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="text-sm font-semibold text-fg ">
                    {monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}
                  </span>
                  <button onClick={handleNextMonth} aria-label="Next month" className="p-2 hover:bg-fill rounded-full text-fg2 transition-colors">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Days of Week */}
                <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs max-md:text-sm font-semibold text-fg2">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => <div key={day}>{day}</div>)}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-1">
                  {/* Empty cells before 1st of month */}
                  {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                    <div key={`empty-${i}`} className="aspect-square" />
                  ))}
                  
                  {/* Actual days */}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const dayNumber = i + 1;
                    const currentDateStr = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
                    const isSelected = selectedDate === currentDateStr;
                    const isToday = new Date().toDateString() === new Date(viewDate.getFullYear(), viewDate.getMonth(), dayNumber).toDateString();
                    
                    return (
                      <button
                        key={dayNumber}
                        onClick={() => handleDateSelect(dayNumber)}
                        className={`aspect-square flex items-center justify-center rounded-xl text-sm font-bold transition duration-200
 ${isSelected 
 ? 'bg-brand text-white shadow-md scale-105' 
 : isToday
 ? 'text-accent bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20'
 : 'text-fg hover:bg-fill'
 }
 `}
                      >
                        {dayNumber}
                      </button>
                    );
                  })}
                </div>
                
                {/* Clear Date Action */}
                <div className="mt-4 pt-4 border-t border-line flex justify-center">
                  <button 
                    onClick={() => { setSelectedDate(""); setActiveDropdown(null); }}
                    className="text-xs max-md:text-sm font-bold text-fg2 hover:text-accent transition-colors"
                  >
                    Clear Date
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="hidden md:block w-px bg-fill my-2"></div>

          {/* 2. Custom Location Filter */}
          <div className="relative w-full md:flex-1">
            <button 
              onClick={() => setActiveDropdown(activeDropdown === "location" ? null : "location")}
              aria-expanded={activeDropdown === "location"}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-fill rounded-xl md:rounded-full transition group -outline-offset-2"
            >
              <div className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-full bg-red-50 dark:bg-red-500/10 text-accent group-hover:scale-[1.03] transition-transform">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="flex flex-col flex-1 text-left relative pointer-events-none">
                <span className="text-xs max-md:text-sm font-semibold text-fg2 mb-0.5">Location</span>
                <span className={`text-sm font-bold truncate pr-6 transition-colors ${activeDropdown === "location" || selectedWard !== "All Places" ? "text-accent" : "text-fg"}`}>
                  {selectedWard}
                </span>
                <ChevronDown className={`w-4 h-4 text-fg2 absolute right-0 bottom-0 transition-transform duration-240 ${activeDropdown === "location" ? "rotate-180 text-accent" : ""}`} />
              </div>
            </button>

            {/* Location Dropdown Menu */}
            {activeDropdown === "location" && (
              <div className="absolute top-[calc(100%+8px)] left-0 w-full md:w-[280px] bg-tile border border-line rounded-3xl shadow-float p-2 z-50 max-h-64 overflow-y-auto custom-scroll pop-in">
                {THRISSUR_WARDS.map(ward => (
                  <button
                    key={ward}
                    onClick={() => { setSelectedWard(ward); setActiveDropdown(null); }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition-colors -outline-offset-2
 ${selectedWard === ward 
 ? 'bg-red-50 dark:bg-red-900/20 text-accent' 
 : 'text-fg hover:bg-fill'
 }
 `}
                  >
                    <span>{ward}</span>
                    {selectedWard === ward && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="hidden md:block w-px bg-fill my-2"></div>

          {/* 3. Custom Category Filter */}
          <div className="relative w-full md:flex-1">
            <button 
              onClick={() => setActiveDropdown(activeDropdown === "category" ? null : "category")}
              aria-expanded={activeDropdown === "category"}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-fill rounded-xl md:rounded-full transition group -outline-offset-2"
            >
              <div className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-full bg-red-50 dark:bg-red-500/10 text-accent group-hover:scale-[1.03] transition-transform">
                <Filter className="w-4 h-4" />
              </div>
              <div className="flex flex-col flex-1 text-left relative pointer-events-none">
                <span className="text-xs max-md:text-sm font-semibold text-fg2 mb-0.5">Category</span>
                <span className={`text-sm font-bold truncate pr-6 transition-colors ${activeDropdown === "category" || selectedCategory !== "All" ? "text-accent" : "text-fg"}`}>
                  {selectedCategory}
                </span>
                <ChevronDown className={`w-4 h-4 text-fg2 absolute right-0 bottom-0 transition-transform duration-240 ${activeDropdown === "category" ? "rotate-180 text-accent" : ""}`} />
              </div>
            </button>

            {/* Category Dropdown Menu */}
            {activeDropdown === "category" && (
              <div className="absolute top-[calc(100%+8px)] right-0 w-full md:w-[240px] bg-tile border border-line rounded-3xl shadow-float p-2 z-50 pop-in">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    onClick={() => { setSelectedCategory(cat); setActiveDropdown(null); }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition-colors -outline-offset-2
 ${selectedCategory === cat 
 ? 'bg-red-50 dark:bg-red-900/20 text-accent' 
 : 'text-fg hover:bg-fill'
 }
 `}
                  >
                    <span>{cat}</span>
                    {selectedCategory === cat && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Clear Button */}
          {(selectedDate || selectedWard !== "All Places" || selectedCategory !== "All") && (
            <div className="px-2 py-2 md:py-0 flex items-center justify-center border-t md:border-t-0 border-line ">
              <button 
                onClick={() => { setSelectedDate(""); setSelectedWard("All Places"); setSelectedCategory("All"); setActiveDropdown(null); }}
                className="flex items-center justify-center w-full md:w-12 md:h-12 bg-red-50 hover:bg-red-100 dark:bg-red-500/10 dark:hover:bg-red-500/20 text-accent rounded-xl md:rounded-full transition-colors group p-3 md:p-0"
                aria-label="Clear filters"
              >
                <span className="md:hidden text-xs max-md:text-sm font-bold mr-2">Clear filters</span>
                <X className="w-5 h-5 group-hover:scale-[1.03] transition-transform" />
              </button>
            </div>
          )}
        </div>

        {/* Results Grid */}
        {isLoading ? (
          <div role="status" aria-label="Loading stories" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-md:gap-4">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="h-[372px] rounded-2xl border border-line bg-tile overflow-hidden motion-safe:animate-pulse"><div className="h-48 bg-fill" /><div className="m-5 h-4 w-1/3 rounded bg-fill" /><div className="mx-5 h-12 rounded bg-fill" /></div>
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-fg2 bg-tile border border-line rounded-3xl border-dashed">
            <span className="text-5xl mb-4 opacity-50 text-gray-300 dark:text-gray-700">📭</span>
            <p className="font-bold text-xl text-fg">No breaking news found</p>
            <p className="text-sm mt-2 text-fg2">Try adjusting the date, location, or category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-md:gap-4">
            {articles.map((article, index) => (
              <Link 
                href={`/full-coverage/${article._id}`} 
                key={article._id}
                className="group flex flex-col bg-tile border border-line rounded-2xl overflow-hidden transition duration-[120ms] hover:border-fg/20"
              >
                <div className="relative h-48 w-full overflow-hidden bg-fill">
                  <Image 
                    src={article.media?.[0]?.url || "/placeholder.svg"} 
                    alt={article.headline} 
                    fill
                    priority={index === 0}
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 400px"
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-240 ease-glide"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <span className="text-accent text-xs max-md:text-sm font-semibold mb-2">
                    {article.category} • {article.location?.ward || 'General'}
                  </span>
                  <h2 lang={langOf(article.headline)} className="font-bold text-fg text-lg leading-snug max-md:leading-[1.42] mb-3 line-clamp-3">
                    {article.headline}
                  </h2>
                  <div className="mt-auto pt-4 border-t border-line flex items-center justify-between text-xs max-md:text-sm text-fg2 font-medium">
                    <StoryTime value={article.createdAt} />
                    <span className="text-accent font-bold group-hover:underline">Read story</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}