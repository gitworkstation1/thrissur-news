"use client";
import { announce } from "@/lib/navigate";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { SOCIAL_LINKS } from "@/lib/site";

// --- ORIGINAL FULL-COLOR BRAND ICONS ---

const WhatsApp = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#25D366" className={className}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

const Facebook = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#1877F2" className={className}>
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

const Instagram = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className}>
    <defs>
      <linearGradient id="ig-grad" x1="0%" y1="100%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#f09433" />
        <stop offset="25%" stopColor="#e6683c" />
        <stop offset="50%" stopColor="#dc2743" />
        <stop offset="75%" stopColor="#cc2366" />
        <stop offset="100%" stopColor="#bc1888" />
      </linearGradient>
    </defs>
    <path fill="url(#ig-grad)" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
  </svg>
);

const Youtube = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#FF0000" className={className}>
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

const XLogo = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
  </svg>
);

const Threads = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" fill="currentColor" className={className}>
    <path d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5619 44.745C97.4484 44.7443 97.3355 44.7443 97.222 44.7443C82.2364 44.7443 69.7731 51.1409 62.102 62.7807L75.881 72.2328C81.6116 63.5383 90.6052 61.6848 97.2286 61.6848C97.3051 61.6848 97.3819 61.6848 97.4576 61.6855C105.707 61.7381 111.932 64.1366 115.961 68.814C118.893 72.2193 120.854 76.925 121.825 82.8638C114.511 81.6207 106.601 81.2385 98.145 81.7233C74.3247 83.0954 59.0111 96.9879 60.0396 116.292C60.5615 126.084 65.4397 134.508 73.775 140.011C80.8224 144.663 89.899 146.938 99.3323 146.423C111.79 145.74 121.563 140.987 128.381 132.296C133.559 125.696 136.834 117.143 138.28 106.366C144.217 109.949 148.617 114.664 151.047 120.332C155.179 129.967 155.42 145.8 142.501 158.708C131.182 170.016 117.576 174.908 97.0135 175.059C74.2042 174.89 56.9538 167.575 45.7381 153.317C35.2355 139.966 29.8077 120.682 29.6052 96C29.8077 71.3178 35.2355 52.0336 45.7381 38.6827C56.9538 24.4249 74.2039 17.11 97.0132 16.9405C119.988 17.1113 137.539 24.4614 149.184 38.708C154.894 45.6981 159.199 54.6488 162.037 64.9503L178.184 60.6422C174.744 47.9622 169.331 37.0357 161.965 27.974C147.036 9.60668 125.202 0.195148 97.0695 0H96.9569C68.8816 0.19447 47.2921 9.6418 32.7883 28.0793C19.8819 44.4864 13.2244 67.3157 13.0007 95.9325L13 96L13.0007 96.0675C13.2244 124.684 19.8819 147.514 32.7883 163.921C47.2921 182.358 68.8816 191.806 96.9569 192H97.0695C122.03 191.827 139.624 185.292 154.118 170.811C173.081 151.866 172.51 128.119 166.26 113.541C161.776 103.087 153.227 94.5962 141.537 88.9883ZM98.4405 129.507C88.0005 130.095 77.1544 125.409 76.6196 115.372C76.2232 107.93 81.9158 99.626 99.0812 98.6368C101.047 98.5234 102.976 98.468 104.871 98.468C111.106 98.468 116.939 99.0737 122.242 100.233C120.264 124.935 108.662 128.946 98.4405 129.507Z" />
  </svg>
);

// --- DOCK ICONS: one family, 24px, rounded 1.8px lines. The selected one is filled. ---
type IconProps = { filled?: boolean };
const Glyph = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    {children}
  </svg>
);
const HomeIcon = ({ filled }: IconProps) => (
  <Glyph>
    <path d="M3.8 10.9c0-.8.35-1.5.95-2l5.6-4.65a2.6 2.6 0 0 1 3.3 0l5.6 4.65c.6.5.95 1.2.95 2v6.3a3 3 0 0 1-3 3H6.8a3 3 0 0 1-3-3Z" fill={filled ? "currentColor" : "none"} />
    <path d="M9.4 15.6c1.5 1.1 3.7 1.1 5.2 0" stroke={filled ? "var(--dock-active)" : "currentColor"} />
  </Glyph>
);
const SearchIcon = ({ filled }: IconProps) => (
  <Glyph>
    <circle cx="11" cy="11" r="6.8" fill={filled ? "currentColor" : "none"} fillOpacity=".28" />
    <path d="m16.2 16.2 4 4" strokeWidth={filled ? 2.6 : 1.8} />
  </Glyph>
);
// A tall phone-shaped video with the next one peeking in behind it
const ShortsIcon = ({ filled }: IconProps) => (
  <Glyph>
    <rect x="4" y="3.4" width="11.6" height="17.2" rx="3.6" fill={filled ? "currentColor" : "none"} />
    <path d="M18.8 6.6c.85.55 1.4 1.5 1.4 2.6v5.6c0 1.1-.55 2.05-1.4 2.6" />
    <path d="M8.5 9.7v4.6c0 .5.55.8.98.54l3.7-2.3a.64.64 0 0 0 0-1.08l-3.7-2.3a.64.64 0 0 0-.98.54Z" fill={filled ? "var(--dock-active)" : "currentColor"} stroke="none" />
  </Glyph>
);
const ConnectIcon = ({ filled }: IconProps) => (
  <Glyph>
    <path d="M12 3.8c-4.7 0-8.4 3.3-8.4 7.5 0 2.3 1.1 4.3 2.9 5.7l-.5 2.5c-.1.6.5 1 1 .8l2.8-1.3c.7.15 1.4.2 2.2.2 4.7 0 8.4-3.4 8.4-7.9S16.700 3.800 12 3.800Z" fill={filled ? "currentColor" : "none"} />
    <path d="M8.300 11.500h.01M12 11.500h.01M15.700 11.500h.01" strokeWidth="2.300" stroke={filled ? "var(--dock-active)" : "currentColor"} />
  </Glyph>
);
const SavedIcon = ({ filled }: IconProps) => (
  <Glyph>
    <path d="M6 6.800a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v12.100c0 .95-1.050 1.500-1.820.95l-3.250-2.350a1.600 1.600 0 0 0-1.870 0l-3.250 2.350A1.150 1.150 0 0 1 6 18.900Z" fill={filled ? "currentColor" : "none"} />
  </Glyph>
);

export default function BottomNav() {
  const pathname = usePathname();
  const [showSocials, setShowSocials] = useState(false);
  const router = useRouter();
  const [swipe, setSwipe] = useState<number | null>(null); // item under the finger while sliding
  const [going, setGoing] = useState<number | null>(null); // item just chosen, until its page opens
  const dockRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; moved: boolean; index: number } | null>(null);
  const swallowClick = useRef(false);

  useEffect(() => setGoing(null), [pathname]);

  // Hide BottomNav entirely if on flash-read route
  const isFlashReadPage = pathname.includes("/quick-read");
  useEffect(() => {
    setShowSocials(false);
  }, [pathname]);

  useEffect(() => {
    if (!showSocials) return;

    const handleScroll = () => {
      setShowSocials(false);
    };

    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });

    return () => window.removeEventListener("scroll", handleScroll, { capture: true });
  }, [showSocials]);

  useEffect(() => {
    if (showSocials) {
      document.body.classList.add('socials-open');
    } else {
      document.body.classList.remove('socials-open');
    }
    return () => document.body.classList.remove('socials-open');
  }, [showSocials]);

  if (isFlashReadPage) {
    return null;
  }

  // Each icon uses your page from SOCIAL_LINKS (lib/site.ts) and falls back to the original link until you fill it in
  const socials = [
    { key: "whatsapp", url: SOCIAL_LINKS.whatsapp || "https://wa.me/", label: "WhatsApp", Icon: WhatsApp, cls: "" },
    { key: "youtube", url: SOCIAL_LINKS.youtube || "https://youtube.com", label: "YouTube", Icon: Youtube, cls: "" },
    { key: "instagram", url: SOCIAL_LINKS.instagram || "https://instagram.com", label: "Instagram", Icon: Instagram, cls: "" },
    { key: "x", url: SOCIAL_LINKS.x || "https://twitter.com", label: "X", Icon: XLogo, cls: "text-fg" },
    { key: "facebook", url: SOCIAL_LINKS.facebook || "https://facebook.com", label: "Facebook", Icon: Facebook, cls: "" },
    { key: "threads", url: SOCIAL_LINKS.threads || "https://threads.net", label: "Threads", Icon: Threads, cls: "text-fg" },
  ];

  const navItems: { name: string; path?: string; Icon: (p: IconProps) => React.ReactNode }[] = [
    { name: "Home", path: "/", Icon: HomeIcon },
    { name: "Search", path: "/search", Icon: SearchIcon },
    { name: "Shorts", path: "/shorts", Icon: ShortsIcon },
    { name: "Connect", Icon: ConnectIcon },
    { name: "Saved", path: "/saved", Icon: SavedIcon },
  ];

  const here = showSocials ? 3 : navItems.findIndex((item) => item.path === pathname);
  const active = swipe ?? going ?? here;

  const open = (index: number) => {
    const item = navItems[index];
    if (!item.path) return setShowSocials((s) => !s);
    setShowSocials(false);
    if (item.path === pathname) return window.scrollTo({ top: 0, behavior: "smooth" });
    setGoing(index); // the highlight moves at once, without waiting for the page
    announce(item.path);
    router.push(item.path);
  };

  // Slide a finger along the bar: the highlight follows, lifting the finger opens that item
  const indexAt = (x: number) => {
    const box = dockRef.current!.getBoundingClientRect();
    return Math.min(navItems.length - 1, Math.max(0, Math.floor(((x - box.left) / box.width) * navItems.length)));
  };
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, moved: false, index: -1 };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 10) return;
      d.moved = true;
      dockRef.current?.setPointerCapture(e.pointerId);
    }
    const index = indexAt(e.clientX);
    if (index === d.index) return;
    if (d.index !== -1) navigator.vibrate?.(8);
    d.index = index;
    setSwipe(index);
  };
  const endDrag = (e: React.PointerEvent, choose: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    setSwipe(null);
    swallowClick.current = true;
    setTimeout(() => { swallowClick.current = false; }, 60);
    if (choose && d.index >= 0) {
      if (navItems[d.index].path === pathname) return; // came back to where it started
      open(d.index);
    }
  };

  return (
    <nav aria-label="Quick navigation" className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[95%] max-w-md md:hidden z-[99]">
      {/* SOLID SOCIALS POPUP */}
      <div
        inert={!showSocials}
        className={`absolute bottom-[125%] left-1/2 -translate-x-1/2 grid grid-cols-3 gap-2 place-items-center bg-tile border border-line shadow-2xl rounded-3xl p-4 transition duration-240 ease-glide origin-bottom w-max ${showSocials
 ? 'opacity-100 scale-100'
            : 'opacity-0 scale-75 translate-y-6 pointer-events-none'
 }`}
      >
        {socials.map(({ key, url, label, Icon, cls }) => (
          <a key={key} href={url} target="_blank" rel="noopener noreferrer" aria-label={label} className={`${cls} flex h-14 w-20 items-center justify-center rounded-xl bg-fill transition hover:scale-[1.03] hover:opacity-80 active:scale-95`}>
            <Icon className="w-[24px] h-[24px]" />
          </a>
        ))}
      </div>

      {/* FLOATING DOCK: only the selected item shows its name */}
      <div className="rounded-full border border-line bg-tile p-1.5 shadow-float [--dock-active:var(--color-brand)]">
        <div
          ref={dockRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endDrag(e, true)}
          onPointerCancel={(e) => endDrag(e, false)}
          onClickCapture={(e) => { if (swallowClick.current) { e.preventDefault(); e.stopPropagation(); } }}
          onDragStart={(e) => e.preventDefault()}
          className="relative flex touch-none select-none items-center"
        >
          {/* The highlight: 2.1 parts wide out of 6.1 */}
          <span
            aria-hidden="true"
            className={`dock-spring absolute inset-y-0 left-0 rounded-full bg-brand ${active < 0 ? "scale-75 opacity-0" : ""}`}
            style={{ width: `${(2.1 / 6.1) * 100}%`, translate: `${(Math.max(0, active) / 2.1) * 100}% 0` }}
          />
          {navItems.map((item, index) => {
            const selected = index === active;
            const inner = (
              <>
                <span className={`transition-transform duration-240 ease-glide ${selected && swipe !== null ? "scale-115" : ""}`}><item.Icon filled={selected} /></span>
                <span className={`overflow-hidden whitespace-nowrap text-sm font-semibold transition-[max-width,opacity] duration-240 ease-glide ${selected ? "max-w-20 opacity-100" : "max-w-0 opacity-0"}`}>
                  <span className="pl-2">{item.name}</span>
                </span>
              </>
            );
            const classes = `dock-item relative flex h-12 min-w-0 basis-0 items-center justify-center rounded-full ${selected ? "text-white" : "text-fg"}`;
            const style = { flexGrow: selected ? 2.1 : active < 0 ? 1.22 : 1 };
            return item.path ? (
              <Link
                key={item.name}
                href={item.path}
                draggable={false}
                aria-label={item.name}
                aria-current={pathname === item.path ? "page" : undefined}
                onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(index); }}
                className={classes}
                style={style}
              >
                {inner}
              </Link>
            ) : (
              <button key={item.name} type="button" aria-label={item.name} aria-expanded={showSocials} onClick={() => open(index)} className={classes} style={style}>
                {inner}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}