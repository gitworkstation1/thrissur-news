"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChartColumn, ExternalLink, Feather, Layers, LogOut, MapPin, Megaphone, Menu, Newspaper, PenTool, Settings, Users, X } from "lucide-react";
import { hrefFor, type View } from "./nav";
import { useAdmin } from "./ui";

export const TITLES: Partial<Record<View, string>> = {
  library: "Content Library", ads: "Ads Manager", compose: "Compose Story", obituary: "Compose Obituary", staff: "Staff Directory",
  categories: "Category Manager", regions: "Territory Manager", analytics: "Analytics Hub", settings: "App Settings", edit: "Edit Story", ad: "Ad",
};
const ITEMS: [View, typeof Newspaper][] = [
  ["library", Newspaper], ["ads", Megaphone], ["compose", PenTool], ["obituary", Feather], ["staff", Users], ["categories", Layers], ["regions", MapPin],
];
const MORE: [View, typeof Newspaper][] = [["analytics", ChartColumn], ["settings", Settings]];

const row = "relative flex h-12 w-full items-center gap-3 rounded-xl px-4 text-[15px] font-medium transition-colors duration-[120ms] focus-visible:outline-white/70";
const quiet = "text-white/65 hover:bg-white/5 hover:text-white";

export default function AdminSidebar({ view, go }: { view: View; go: (view: View) => void }) {
  const router = useRouter();
  const { toast } = useAdmin();
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [mark, setMark] = useState<number | null>(null); // where the highlight sits
  const current: View = view === "edit" ? "library" : view === "ad" ? "ads" : view;

  useLayoutEffect(() => {
    const on = nav.current?.querySelector<HTMLElement>("[aria-current='page']");
    setMark(on ? on.offsetTop : null);
  }, [current]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    nav.current?.querySelector<HTMLElement>("[aria-current='page']")?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); opener.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [open]);

  const logout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) throw new Error();
      router.push("/login");
      router.refresh();
    } catch {
      toast("Couldn't log you out. Try again.", { bad: true });
    }
  };

  // Real links: they open in a new tab with Ctrl/Cmd, and still work while the page is loading
  const item = ([to, Icon]: [View, typeof Newspaper]) => {
    const on = current === to;
    return (
      <a key={to} href={hrefFor(to)} aria-current={on ? "page" : undefined} className={`${row} ${on ? "text-white" : quiet}`}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
          e.preventDefault();
          setOpen(false);
          go(to);
        }}>
        <Icon className={`h-5 w-5 shrink-0 ${on ? "text-[#ff5247]" : ""}`} />{TITLES[to]}
      </a>
    );
  };

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-1 bg-[#161618] pl-1.5 pr-4 text-white lg:hidden">
        <button ref={opener} type="button" onClick={() => setOpen(true)} aria-label="Open dashboard menu" aria-expanded={open} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10">
          <Menu className="h-6 w-6" />
        </button>
        <span className="text-lg font-bold tracking-tight">Fides<span className="text-[#ff5247]">News</span></span>
      </div>

      <div aria-hidden="true" onClick={() => setOpen(false)} className={`fixed inset-0 z-50 bg-black/60 transition-opacity duration-240 lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} />

      <aside className={`fixed inset-y-0 left-0 z-[55] flex w-64 flex-col bg-[#161618] transition-[translate,visibility] duration-240 ease-swift ${open ? "translate-x-0" : "invisible -translate-x-full lg:visible lg:translate-x-0"}`}>
        <div className="flex shrink-0 items-start justify-between p-6 pb-4">
          <div>
            <p className="text-2xl font-bold tracking-tight text-white">Fides<span className="text-[#ff5247]">News</span></p>
            <p className="mt-1 text-sm text-white/60">Command Center</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close dashboard menu" className="-mr-2 grid h-11 w-11 place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav ref={nav} aria-label="Dashboard" className="relative flex-1 space-y-1 overflow-y-auto px-4 pb-4">
          {mark !== null && (
            <span aria-hidden="true" className="absolute inset-x-4 top-0 h-12 rounded-xl bg-white/10 transition-[translate] duration-240 ease-swift" style={{ translate: `0 ${mark}px` }}>
              <span className="absolute left-0 top-3 h-6 w-1 rounded-full bg-brand" />
            </span>
          )}
          {ITEMS.map(item)}
          <div className="!my-4 border-t border-white/10" />
          {MORE.map(item)}
        </nav>
        <div className="shrink-0 space-y-1 border-t border-white/10 p-4">
          <a href="/" target="_blank" className={`${row} ${quiet}`}><ExternalLink className="h-5 w-5 shrink-0" />View site</a>
          <button type="button" onClick={logout} className={`${row} ${quiet}`}><LogOut className="h-5 w-5 shrink-0" />Log out</button>
        </div>
      </aside>
    </>
  );
}
