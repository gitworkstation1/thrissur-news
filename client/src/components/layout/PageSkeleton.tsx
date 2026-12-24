"use client";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { NAVIGATE_EVENT } from "@/lib/navigate";

// The moment a reader presses something, the shape of the next page appears and pulses softly
// while the real page loads behind it. It goes away in the same frame the page arrives.
type Kind = "home" | "article" | "search" | "grid" | "portraits" | "list" | "card" | "shorts" | "text";

const kindOf = (path: string): Kind | null => {
  if (path === "/") return "home";
  if (path.startsWith("/full-coverage/") || path.startsWith("/article/")) return "article";
  if (path === "/search") return "search";
  if (path === "/breaking-news") return "grid";
  if (path === "/obituary") return "portraits";
  if (path === "/saved") return "list";
  if (path === "/quick-read") return "card";
  if (path === "/shorts") return "shorts";
  if (["/about", "/terms", "/privacy-policy", "/games/sudoku"].includes(path)) return "text";
  return null;
};

export default function PageSkeleton() {
  return <Suspense fallback={null}><Skeleton /></Suspense>;
}

type Target = { kind: Kind; path: string; from: string; top: number; ad: number; chrome: boolean };

// Which pages carry the banner ad and the Latest News strip (see app/layout.tsx and TopAdWrapper)
const hasSiteHeader = (kind: Kind) => kind !== "article" && kind !== "shorts";
const hasBanner = (kind: Kind) => hasSiteHeader(kind) && kind !== "search" && kind !== "card";

function Skeleton() {
  const pathname = usePathname();
  const params = useSearchParams();
  const here = `${pathname}?${params}`;
  const [target, setTarget] = useState<Target | null>(null);
  const [leaving, setLeaving] = useState(false);
  const bannerHeight = useRef<number | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = (href: string) => {
      const url = new URL(href, window.location.href);
      const current = window.location;
      if (url.origin !== current.origin || (url.pathname === current.pathname && url.search === current.search)) return;
      const kind = kindOf(url.pathname);
      if (!kind) return;

      const strip = document.querySelector("body > .ticker-bar");
      const banner = document.querySelector<HTMLElement>("body > aside[aria-label='Advertisement']");
      if (banner) bannerHeight.current = banner.offsetHeight;
      const ad = hasBanner(kind) ? (bannerHeight.current ?? (window.innerWidth >= 768 ? 101 : 61)) : 0;
      // Where the new page's own content will begin. If the bars are already exactly there, they simply stay;
      // otherwise the skeleton brings its own copy, so nothing moves when the page arrives.
      const top = hasSiteHeader(kind) ? ad + 56 + 44 : 0;
      const inPlace = top > 0 && window.scrollY === 0 && strip !== null && Math.abs(strip.getBoundingClientRect().bottom - top) < 2;
      setLeaving(false);
      setTarget({ kind, path: url.pathname, from: `${current.pathname}?${new URLSearchParams(current.search)}`, top, ad, chrome: !inPlace });
      clearTimeout(timer);
      timer = setTimeout(() => setTarget(null), 20000); // never get stuck
    };
    const onEvent = (e: Event) => go((e as CustomEvent<string>).detail);
    // On window, so a link that handled the press itself (a swipe, the save button) has already stopped it
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.getAttribute("href")!.startsWith("#")) return;
      go(link.href);
    };
    const clear = () => setTarget(null);
    window.addEventListener(NAVIGATE_EVENT, onEvent);
    window.addEventListener("click", onClick);
    window.addEventListener("popstate", clear);
    window.addEventListener("pageshow", clear);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(NAVIGATE_EVENT, onEvent);
      window.removeEventListener("click", onClick);
      window.removeEventListener("popstate", clear);
      window.removeEventListener("pageshow", clear);
    };
  }, []);

  // The address can change a moment before the new page has anything in it: wait for its content,
  // then dissolve into it.
  const arrived = target !== null && target.from !== here;
  useLayoutEffect(() => {
    if (!arrived) return;
    let frame = 0;
    let done: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      if (!document.getElementById("content")?.textContent?.trim()) { frame = requestAnimationFrame(check); return; }
      // A moment for the new page to paint underneath before the skeleton lets go
      done = setTimeout(() => {
        setLeaving(true);
        done = setTimeout(() => { setTarget(null); setLeaving(false); }, 300);
      }, 60);
    };
    check();
    return () => { cancelAnimationFrame(frame); clearTimeout(done); };
  }, [arrived]);

  // Marks the document while a skeleton is up (see globals.css)
  const busy = target !== null;
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("page-loading", busy);
  }, [busy]);

  if (!target) return null;
  const { kind, top, ad, chrome } = target;

  return (
    <div
      role="status"
      aria-label="Loading page"
      data-skeleton={kind}
      className={`skeleton fixed inset-x-0 bottom-0 overflow-hidden ${chrome ? "z-[98]" : "z-[75]"} ${leaving ? "skeleton-out" : ""} ${kind === "shorts" ? "bg-black" : "bg-page"}`}
      style={{ top: chrome ? 0 : top }}
    >
      {chrome && top > 0 && <Chrome ad={ad} />}
      <div className="skeleton-pulse h-full" aria-hidden="true">{SHAPES[kind]}</div>
    </div>
  );
}

// The top of the site as it looks on a freshly opened page
const Chrome = ({ ad }: { ad: number }) => (
  <div aria-hidden="true">
    {ad > 0 && <div className="border-b border-line bg-fill" style={{ height: ad }} />}
    <div className="relative flex h-14 items-center border-b border-line bg-white px-4 dark:bg-[#111]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/fides-logo-ui.webp?w=128" alt="" className="h-full w-auto object-contain" />
      <div className="absolute inset-0 flex items-center justify-center text-xl font-bold tracking-tight text-fg md:text-2xl">Fides<span className="text-accent">News</span></div>
      <div className="ml-auto h-12 w-[106px] rounded-full bg-tile shadow-control max-[379px]:w-[96px] md:w-[118px]" />
    </div>
    <div className="flex h-11 bg-black dark:bg-white">
      <div className="flex items-center bg-brand px-3 text-xs font-semibold text-white max-md:text-sm md:px-5">
        <span className="mr-2 h-2 w-2 rounded-full bg-white md:mr-3" /><span className="hidden md:inline">Latest News</span><span className="md:hidden">Latest</span>
      </div>
    </div>
  </div>
);

/* ---------- shapes: the same widths, gaps and corners as the real pages ---------- */

const Bone = ({ className = "" }: { className?: string }) => <div className={`rounded-lg bg-fill-strong ${className}`} />;
const Tile = ({ className = "", children }: { className?: string; children?: React.ReactNode }) => (
  <div className={`overflow-hidden rounded-2xl border border-line bg-tile ${className}`}>{children}</div>
);
const times = (n: number, make: (i: number) => React.ReactNode) => Array.from({ length: n }, (_, i) => make(i));
const Lines = ({ widths }: { widths: string[] }) => <div className="space-y-3">{widths.map((w, i) => <Bone key={i} className={`h-4 ${w}`} />)}</div>;
const Row = ({ photo = "h-21 w-28" }: { photo?: string }) => (
  <div className="flex gap-4">
    <Bone className={`shrink-0 rounded-xl ${photo}`} />
    <div className="flex-1 space-y-3 pt-1"><Bone className="h-3 w-24" /><Bone className="h-4 w-full" /><Bone className="h-4 w-3/5" /></div>
  </div>
);
const Bar = () => (
  <div className="flex h-12 items-center gap-8 border-b border-line bg-tile px-4">{times(14, (i) => <Bone key={i} className="h-3 w-14 shrink-0" />)}</div>
);

const SHAPES: Record<Kind, React.ReactNode> = {
  home: (
    <>
      <Bar />
      <div className="mx-auto flex max-w-[96%] flex-col gap-8 px-4 py-6 max-md:max-w-none max-md:pt-4 lg:flex-row lg:gap-10">
        <Tile className="lg:w-[65%]">
          <Bone className="m-4 h-6 w-40" />
          <Bone className="h-[52vw] max-h-72 rounded-none md:h-80 md:max-h-none" />
          <div className="space-y-3 p-4"><Bone className="h-3 w-32" /><Bone className="h-6 w-4/5" /><Bone className="h-6 w-1/2" /></div>
        </Tile>
        <div className="space-y-6 lg:w-[35%]">
          <Tile><Bone className="aspect-video rounded-none max-md:hidden" /></Tile>
          <Bone className="h-6 w-36" />
          {times(4, (i) => <Row key={i} />)}
        </div>
      </div>
    </>
  ),
  article: (
    <>
      <div className="flex h-14 items-center justify-between border-b border-line bg-tile px-4"><Bone className="h-9 w-32 rounded-full" /><Bone className="h-9 w-20 rounded-full" /></div>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <Bone className="h-3 w-28" />
        <div className="mt-6 max-w-4xl space-y-4"><Bone className="h-8 w-full lg:h-10" /><Bone className="h-8 w-2/3 lg:h-10" /></div>
        <div className="mt-6 flex gap-4 border-y border-line py-4"><Bone className="h-4 w-44" /><Bone className="h-4 w-20" /></div>
        <div className="mt-8 grid gap-12 lg:grid-cols-2">
          <div className="space-y-8"><Bone className="aspect-video w-full rounded-xl" /><Lines widths={["w-full", "w-11/12", "w-full", "w-4/5", "w-full", "w-3/5"]} /></div>
          <Tile className="h-56 space-y-4 rounded-3xl p-8 max-lg:hidden"><Bone className="h-6 w-40" /><Lines widths={["w-full", "w-4/5", "w-11/12"]} /></Tile>
        </div>
      </div>
    </>
  ),
  search: (
    <div className="mx-auto max-w-3xl px-4 pt-4">
      <Tile className="h-14 rounded-full" />
      <div className="mt-4 flex gap-2">{times(6, (i) => <Bone key={i} className="h-11 w-24 shrink-0 rounded-full md:h-9" />)}</div>
      <div className="mb-4 mt-8 flex justify-between"><Bone className="h-5 w-32" /><Bone className="h-5 w-20" /></div>
      <div className="space-y-3">
        {times(6, (i) => (
          <Tile key={i} className="flex gap-4 p-4">
            <div className="flex-1 space-y-3"><Bone className="h-3 w-16" /><Bone className="h-5 w-full" /><Bone className="h-5 w-2/3" /><Bone className="h-3 w-36" /></div>
            <Bone className="h-[100px] w-[100px] shrink-0 rounded-xl md:h-[120px] md:w-[120px]" />
          </Tile>
        ))}
      </div>
    </div>
  ),
  grid: (
    <>
      <Bar />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Bone className="mx-auto h-9 w-72" />
        <Tile className="mx-auto my-8 h-16 max-w-5xl rounded-full" />
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {times(6, (i) => <Tile key={i}><Bone className="h-48 rounded-none" /><div className="space-y-3 p-5"><Bone className="h-3 w-28" /><Bone className="h-5 w-full" /><Bone className="h-5 w-2/3" /></div></Tile>)}
        </div>
      </div>
    </>
  ),
  portraits: (
    <>
      <Bar />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Tile className="mb-8 h-64 rounded-3xl" />
        <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 xl:grid-cols-4">{times(8, (i) => <Tile key={i}><Bone className="aspect-[3/4] rounded-none" /><div className="space-y-3 p-4"><Bone className="h-4 w-full" /><Bone className="h-4 w-1/2" /></div></Tile>)}</div>
      </div>
    </>
  ),
  list: (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Bone className="mb-6 h-7 w-36" />
      <Tile className="space-y-6 p-4">{times(5, (i) => <Row key={i} photo="h-16 w-24 sm:h-20 sm:w-32" />)}</Tile>
    </div>
  ),
  card: (
    <div className="flex h-full justify-center p-4 max-md:pb-28 md:items-center">
      <Tile className="flex w-full max-w-2xl flex-col rounded-3xl max-md:h-full">
        <Bone className="h-[30vh] shrink-0 rounded-none" />
        <div className="space-y-4 p-6"><Bone className="h-7 w-20 rounded-full" /><Bone className="h-6 w-full" /><Bone className="h-6 w-3/4" /><Lines widths={["w-full", "w-11/12", "w-2/3"]} /><Bone className="h-14 w-full rounded-2xl" /></div>
      </Tile>
    </div>
  ),
  shorts: (
    <div className="relative mx-auto h-full max-w-md bg-white/10">
      <div className="absolute inset-x-6 bottom-28 space-y-4"><div className="h-7 w-24 rounded-full bg-white/20" /><div className="h-5 w-4/5 rounded-lg bg-white/20" /><div className="h-5 w-3/5 rounded-lg bg-white/20" /></div>
    </div>
  ),
  text: (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10"><Bone className="h-9 w-64" /><Lines widths={["w-full", "w-11/12", "w-4/5"]} /><Bone className="h-6 w-48" /><Lines widths={["w-full", "w-full", "w-3/5"]} /></div>
  ),
};
