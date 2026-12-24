"use client";

import { useState, useRef, useEffect } from "react";
import { MapPin, ChevronDown, ChevronRight, Check } from "lucide-react";

// --- DATA STRUCTURE ---
const REGION_DATA = [
  {
    state: "Kerala",
    districts: [
      {
        name: "Thrissur",
        locals: [
          "All Thrissur",
          "Thrissur Town",
          "Irinjalakuda",
          "Poomangalam",
          "Kodungallur",
          "Chalakudy",
          "Guruvayur",
          "Wadakkanchery",
          "Kunnamkulam"
        ]
      },
      {
        name: "Ernakulam",
        locals: [
          "All Ernakulam",
          "Kochi City",
          "Aluva",
          "Angamaly",
          "Kakkanad"
        ]
      }
    ]
  }
];

export default function RegionSelector() {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedState, setExpandedState] = useState<string>("Kerala"); // Default to Kerala open
  const [expandedDistrict, setExpandedDistrict] = useState<string | null>(null);
  
  // Track the currently selected location
  const [selectedLocation, setSelectedLocation] = useState("All Regions");

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (local: string) => {
    setSelectedLocation(local);
    setIsOpen(false);
    // TODO: Hook this up to your global context or API fetch logic here
  };

  return (
    <div className="relative" ref={dropdownRef}>
      
      {/* TRIGGER BUTTON */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-fg hover:text-red-600 dark:hover:text-red-500 transition-colors rounded-xl hover:bg-fill"
      >
        <div className="relative">
          <MapPin className="w-4 h-4" />
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-brand rounded-full border border-white dark:border-[#111]"></span>
        </div>
        <span className="hidden sm:block text-xs max-md:text-sm truncate max-w-[120px]">
          {selectedLocation}
        </span>
      </button>

      {/* DROPDOWN MENU */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 bg-tile rounded-2xl shadow-xl border border-line overflow-hidden z-50 transform origin-top-right transition">
          
          <div className="p-4 bg-page border-b border-line flex justify-between items-center">
            <h3 className="text-xs max-md:text-sm font-semibold text-fg2">Select Region</h3>
            <button 
              onClick={() => handleSelect("All Regions")}
              className="text-xs max-md:text-sm font-bold text-accent hover:text-red-700 "
            >
              Reset to All
            </button>
          </div>

          <div className="max-h-[60vh] overflow-y-auto custom-scrollbar">
            {REGION_DATA.map((stateObj) => (
              <div key={stateObj.state} className="border-b border-line last:border-0">
                
                {/* STATE HEADER */}
                <button
                  onClick={() => setExpandedState(expandedState === stateObj.state ? "" : stateObj.state)}
                  className="w-full flex items-center justify-between p-3 text-sm font-semibold text-fg hover:bg-fill transition-colors"
                >
                  {stateObj.state}
                  <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${expandedState === stateObj.state ? "rotate-180" : ""}`} />
                </button>

                {/* DISTRICTS CONTAINER */}
                {expandedState === stateObj.state && (
                  <div className="bg-tile">
                    {stateObj.districts.map((district) => (
                      <div key={district.name}>
                        
                        {/* DISTRICT HEADER */}
                        <button
                          onClick={() => setExpandedDistrict(expandedDistrict === district.name ? null : district.name)}
                          className="w-full flex items-center justify-between py-3 pl-6 pr-4 text-sm font-bold text-fg hover:bg-fill transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <span className="w-1 h-1 bg-brand rounded-full"></span>
                            {district.name} District
                          </span>
                          <ChevronRight className={`w-3.5 h-3.5 text-fg2 transition-transform duration-200 ${expandedDistrict === district.name ? "rotate-90" : ""}`} />
                        </button>

                        {/* LOCALS / WARDS LIST */}
                        {expandedDistrict === district.name && (
                          <div className="py-1 bg-gray-50/50 dark:bg-[#111]/50 border-y border-line ">
                            {district.locals.map((local) => {
                              const isSelected = selectedLocation === local;
                              return (
                                <button
                                  key={local}
                                  onClick={() => handleSelect(local)}
                                  className={`w-full flex items-center justify-between py-2 pl-10 pr-4 text-sm transition-colors
 ${isSelected 
 ? "text-accent font-bold bg-red-50 dark:bg-red-900/10" 
 : "text-fg2 font-medium hover:text-gray-900 dark:hover:text-white hover:bg-fill"
 }`}
                                >
                                  {local}
                                  {isSelected && <Check className="w-3.5 h-3.5" />}
                                </button>
                              );
                            })}
                          </div>
                        )}

                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          
        </div>
      )}
    </div>
  );
}