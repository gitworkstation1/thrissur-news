"use client";
import { useEffect, useState } from "react";
import { FileText, LayoutTemplate, Megaphone, MonitorSmartphone, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { deleteArticle, fetchArticles, updateArticle } from "@/lib/api";
import { pictureOf } from "./nav";
import { Button, IconButton, LoadError, Loading, PageHeader, card, useAdmin } from "./ui";

type Page = "home" | "article" | "search" | "shorts";
const PAGES: { id: Page; label: string; Icon: typeof FileText; zones: string[] }[] = [
  { id: "home", label: "Homepage", Icon: MonitorSmartphone, zones: ["Top Leaderboard", "Homepage Hero", "Home Feed Inject"] },
  { id: "article", label: "Full Coverage", Icon: FileText, zones: ["Article Inline", "Sidebar Banner", "Full Coverage Pop-up"] },
  { id: "search", label: "Search Page", Icon: Search, zones: ["Top Leaderboard", "Sidebar Banner"] },
  { id: "shorts", label: "Shorts Feed", Icon: LayoutTemplate, zones: ["Shorts Vertical Feed"] },
];
const ANYWHERE = "Global (Anywhere)";

const Block = ({ className = "" }: { className?: string }) => <div className={`rounded-md bg-fill-strong ${className}`} />;
const Lines = () => <div className="space-y-2"><Block className="h-2.5 w-full" /><Block className="h-2.5 w-4/5" /><Block className="h-2.5 w-3/5" /></div>;

type SlotProps = { ads: any[]; zone: string; nth?: number; className?: string; onEdit: (ad: any) => void; onAdd: (zone: string) => void };

// One ad place on the page picture: shows the ad that is live there, or a button to fill it
function Slot({ ads, zone, nth = 0, className = "", onEdit, onAdd }: SlotProps) {
  const here = ads.filter((a) => a.location?.landmark === zone && a.status !== "draft");
  const ad = here[nth];
  if (!ad) {
    return (
      <button type="button" onClick={() => onAdd(zone)} aria-label={`Add an ad to ${zone}`} className={`flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-fg/25 px-2 text-center text-xs font-semibold text-fg transition-colors hover:border-brand hover:bg-brand/5 ${className}`}>
        <Plus className="h-4 w-4 shrink-0 text-accent" /><span className="min-w-0 break-words">{zone}</span>
      </button>
    );
  }
  return (
    <button type="button" onClick={() => onEdit(ad)} aria-label={`Edit ${ad.headline} in ${zone}`} className={`group relative min-h-11 w-full overflow-hidden rounded-xl bg-[#1d1d1f] text-left ${className}`}>
      {pictureOf(ad) && <img src={pictureOf(ad)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-75 transition-opacity group-hover:opacity-60" />}
      <span className="absolute inset-x-0 bottom-0 truncate bg-black/65 px-3 py-1 text-xs font-semibold text-white">{ad.headline}</span>
    </button>
  );
}

export default function VisualAdManager({ onEdit, onAdd }: { onEdit: (ad: any) => void; onAdd: (zone?: string) => void }) {
  const { toast, ask } = useAdmin();
  const [ads, setAds] = useState<any[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [page, setPage] = useState<Page>("home");

  const load = () => {
    setFailed(false);
    fetchArticles("Advertisement", "", 1, 200, "all", "All Places", undefined, undefined, true).then((d) => setAds(d.articles || [])).catch(() => setFailed(true));
  };
  useEffect(load, []);

  const toggle = async (ad: any) => {
    const status = ad.status === "draft" ? "published" : "draft";
    setAds((l) => l!.map((a) => (a._id === ad._id ? { ...a, status } : a)));
    try {
      await updateArticle(ad._id, { status } as any);
      toast(status === "draft" ? `${ad.headline} is off the site` : `${ad.headline} is live`);
    } catch (err: any) {
      toast(err.message, { bad: true });
      load();
    }
  };
  const remove = async (ad: any) => {
    if (!(await ask({ title: "Delete this ad?", note: `“${ad.headline}” will be gone for good. To only take it off the site, turn off its switch.`, yes: "Delete", no: "Keep it" }))) return;
    try {
      await deleteArticle(ad._id);
      setAds((l) => l!.filter((a) => a._id !== ad._id));
      toast("Ad deleted");
    } catch (err: any) {
      toast(err.message, { bad: true });
    }
  };

  const slot = (zone: string, className: string, nth = 0) => <Slot ads={ads!} zone={zone} nth={nth} className={className} onEdit={onEdit} onAdd={onAdd} />;
  const known = new Set(PAGES.flatMap((p) => p.zones));
  const groups = [
    ...PAGES.find((p) => p.id === page)!.zones.map((zone) => ({ zone, list: (ads || []).filter((a) => a.location?.landmark === zone) })),
    { zone: ANYWHERE, list: (ads || []).filter((a) => !known.has(a.location?.landmark)) },
  ];
  const live = (ads || []).filter((a) => a.status !== "draft").length;

  return (
    <>
      <PageHeader title="Ads Manager" note={ads ? `${live} live, ${ads.length - live} switched off` : "See and change what runs on each page."}>
        <Button kind="primary" icon={<Plus className="h-4 w-4" />} onClick={() => onAdd()} className="w-full sm:w-auto">Add Ad</Button>
      </PageHeader>

      <div role="group" aria-label="Page" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {PAGES.map(({ id, label, Icon, zones }) => {
          const on = page === id;
          const count = (ads || []).filter((a) => zones.includes(a.location?.landmark) && a.status !== "draft").length;
          return (
            <button key={id} type="button" aria-pressed={on} onClick={() => setPage(id)} className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 text-left text-[15px] font-semibold transition duration-240 active:scale-[0.98] ${on ? "border-transparent bg-[#161618] text-white shadow-float dark:bg-[#f5f5f7] dark:text-[#1d1d1f]" : "border-line bg-tile text-fg hover:border-fg/25"}`}>
              <Icon className={`h-5 w-5 shrink-0 ${on ? "text-[#ff5247] dark:text-[#d6000e]" : "text-fg2"}`} />
              <span className="min-w-0 flex-1">{label}</span>
              {ads && <span className={`text-sm font-medium tabular-nums ${on ? "opacity-80" : "text-fg2"}`}>{count}</span>}
            </button>
          );
        })}
      </div>

      {failed ? <LoadError what="Your ads" onRetry={load} /> : !ads ? <Loading rows={5} label="Loading ads" /> : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div key={page} className={`view-in overflow-hidden p-4 sm:p-6 xl:sticky xl:top-10 ${card}`}>
            <p className="mb-4 text-sm text-fg2">Press a slot to fill it or change its ad.</p>
            {page === "home" && (
              <div className="space-y-4">
                {slot("Top Leaderboard", "h-14")}
                <div className="grid grid-cols-3 gap-4"><div className="col-span-2 space-y-3"><Block className="h-32" /><Lines /></div><div className="space-y-4"><Block className="h-20" /><Block className="h-20" /></div></div>
                <div className="grid grid-cols-2 gap-4">{slot("Homepage Hero", "h-24")}{slot("Homepage Hero", "h-24", 1)}</div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-4"><Lines />{slot("Home Feed Inject", "h-28")}</div>
                  <div className="space-y-4">{slot("Home Feed Inject", "h-28", 1)}<Lines /></div>
                  <div className="space-y-4"><Lines />{slot("Home Feed Inject", "h-28", 2)}</div>
                </div>
              </div>
            )}
            {page === "article" && (
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2 space-y-4"><Block className="h-6 w-5/6" /><Block className="h-36" /><Lines />{slot("Article Inline", "h-24")}<Lines /></div>
                <div className="space-y-4">{slot("Sidebar Banner", "h-56")}<div><p className="mb-2 text-xs font-semibold text-fg2">Pop-up</p>{slot("Full Coverage Pop-up", "h-28")}</div></div>
              </div>
            )}
            {page === "search" && (
              <div className="space-y-4">
                <Block className="mx-auto h-11 w-2/3 !rounded-full" />{slot("Top Leaderboard", "h-14")}
                <div className="grid grid-cols-4 gap-4">{slot("Sidebar Banner", "h-48")}<div className="col-span-2 space-y-4"><Block className="h-20" /><Block className="h-20" /></div>{slot("Sidebar Banner", "h-48", 1)}</div>
              </div>
            )}
            {page === "shorts" && <div className="mx-auto w-56 rounded-[32px] bg-[#161618] p-4 text-white [&_button]:!border-white/40 [&_button_span]:text-white">{slot("Shorts Vertical Feed", "h-80")}<div className="mt-4 h-2.5 w-3/4 rounded-full bg-white/25" /></div>}
          </div>

          <div className="space-y-6">
            {groups.map(({ zone, list }) => (zone === ANYWHERE && !list.length ? null : (
              <section key={zone} aria-label={zone}>
                <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-fg">{zone === ANYWHERE ? "Any page" : zone}</h2>
                  <Button kind="plain" icon={<Plus className="h-4 w-4 text-accent" />} aria-label={`Add an ad to ${zone}`} onClick={() => onAdd(zone)}>Add</Button>
                </div>
                <ul className={`divide-y divide-line ${card}`}>
                  {list.map((ad) => {
                    const on = ad.status !== "draft";
                    return (
                      <li key={ad._id} className="flex flex-wrap items-center gap-x-1 gap-y-1 p-3">
                        <span className="grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-fill text-fg2">
                          {pictureOf(ad) ? <img src={pictureOf(ad)} alt="" className={`h-full w-full object-cover ${on ? "" : "opacity-50"}`} /> : <Megaphone className="h-5 w-5" />}
                        </span>
                        <span className="min-w-0 flex-1 basis-28 px-2"><span className="block truncate text-[15px] font-semibold text-fg">{ad.headline}</span><span className="block text-sm text-fg2">{on ? "Live" : "Off"}</span></span>
                        <span className="ml-auto flex items-center">
                          <button type="button" role="switch" aria-checked={on} aria-label={`Show ${ad.headline} on the site`} onClick={() => toggle(ad)} className="grid h-11 place-items-center rounded-full px-2">
                            <span aria-hidden="true" className={`relative block h-[26px] w-[44px] rounded-full transition-colors duration-240 ${on ? "bg-brand" : "bg-fg/40"}`}><span className={`absolute left-[3px] top-[3px] h-5 w-5 rounded-full bg-white shadow-control transition-[translate] duration-240 ease-swift ${on ? "translate-x-[18px]" : ""}`} /></span>
                          </button>
                          <IconButton label={`Edit ${ad.headline}`} onClick={() => onEdit(ad)}><Pencil className="h-[18px] w-[18px]" /></IconButton>
                          <IconButton danger label={`Delete ${ad.headline}`} onClick={() => remove(ad)}><Trash2 className="h-[18px] w-[18px]" /></IconButton>
                        </span>
                      </li>
                    );
                  })}
                  {!list.length && <li className="p-4 text-[15px] text-fg2">No ads in this slot</li>}
                </ul>
              </section>
            )))}
          </div>
        </div>
      )}
    </>
  );
}
