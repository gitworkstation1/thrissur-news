"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Database, ExternalLink, Eye, EyeOff, Globe, Newspaper, Pencil, Pin, Plus, Search, Trash2, X, Zap } from "lucide-react";
import { deleteArticle, fetchArticles, fetchCategories, fetchStats, updateArticle } from "@/lib/api";
import { formatShortDate, langOf } from "@/lib/format";
import CountUp from "./CountUp";
import Segmented from "./Segmented";
import Select from "./Select";
import { pictureOf } from "./nav";
import { Button, Empty, IconButton, IconLink, LoadError, Loading, PageHeader, card, useAdmin } from "./ui";

export type Show = "published" | "draft" | "breaking" | "all";
export type LibraryFilter = { show: Show; tab: "news" | "shorts" | "obituary"; category: string; q: string; page: number };
export const FIRST_FILTER: LibraryFilter = { show: "published", tab: "news", category: "All", q: "", page: 1 };

const STARTER = ["News", "Crime", "Politics", "Sports", "Business", "Education", "Local", "Health"];
const EMPTY_TEXT: Record<Show, string> = { published: "Nothing published here yet", draft: "No drafts waiting", breaking: "Nothing is marked as breaking", all: "Nothing here yet" };

export default function Library({ filter, setFilter, onEdit, onNew }: {
  filter: LibraryFilter; setFilter: (f: LibraryFilter) => void; onEdit: (item: any) => void; onNew: () => void;
}) {
  const { toast, ask } = useAdmin();
  const [stats, setStats] = useState<{ total: number; published: number; drafts: number; breaking: number } | null>(null);
  const [items, setItems] = useState<any[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pages, setPages] = useState(1);
  const [categories, setCategories] = useState<string[]>(STARTER);
  const [text, setText] = useState(filter.q);
  const [turn, setTurn] = useState(0); // goes up to load the list again
  const latest = useRef(0);
  const { show, tab, category, q, page } = filter;
  const change = (part: Partial<LibraryFilter>) => setFilter({ ...filter, page: 1, ...part });

  useEffect(() => {
    fetchCategories().then((list: any[]) => {
      if (list?.length) setCategories([...list].sort((a, b) => a.order - b.order).map((c) => c.name));
    });
  }, []);

  useEffect(() => { fetchStats().then(setStats).catch(() => setStats(null)); }, [turn]);

  useEffect(() => {
    if (text === q) return;
    const timer = setTimeout(() => change({ q: text }), 300);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const id = ++latest.current; // a slow, older answer never replaces a newer one
    setFailed(false);
    const section = tab === "shorts" ? "Shorts" : tab === "obituary" ? "Obituary" : category;
    fetchArticles(section, q, page, 12, show === "breaking" ? "published" : show, "All Places", show === "breaking" || undefined, undefined, true)
      .then((data) => {
        if (id !== latest.current) return;
        setItems(data.articles || []);
        setPages(data.totalPages || 1);
      })
      .catch(() => id === latest.current && setFailed(true));
  }, [show, tab, category, q, page, turn]);

  const reload = () => setTurn((n) => n + 1);
  const setStatus = async (item: any, status: "draft" | "published", undo = true) => {
    try {
      await updateArticle(item._id, { status } as any);
      reload();
      toast(status === "draft" ? "Moved to drafts. Readers can't see it now." : "Published. Readers can see it now.",
        undo ? { action: { label: "Undo", run: () => setStatus(item, status === "draft" ? "published" : "draft", false) } } : undefined);
    } catch (e: any) {
      toast(e.message, { bad: true });
    }
  };
  const remove = async (item: any) => {
    if (!(await ask({ title: "Delete this story?", note: `“${item.headline}” will be gone for good. To only take it off the site, move it to drafts instead.`, yes: "Delete", no: "Keep it" }))) return;
    try {
      await deleteArticle(item._id);
      if (items?.length === 1 && page > 1) change({ page: page - 1 });
      reload();
      toast("Story deleted");
    } catch (e: any) {
      toast(e.message, { bad: true });
    }
  };

  const cards: { show: Show; label: string; value?: number; Icon: typeof Globe }[] = [
    { show: "published", label: "Live stories", value: stats?.published, Icon: Globe },
    { show: "draft", label: "Drafts", value: stats?.drafts, Icon: EyeOff },
    { show: "breaking", label: "Breaking now", value: stats?.breaking, Icon: Zap },
    { show: "all", label: "All stories", value: stats?.total, Icon: Database },
  ];
  const filtered = q || (tab === "news" && category !== "All");

  return (
    <>
      <PageHeader title="Content Library" note="Find, edit and publish everything on the site.">
        <Button kind="primary" icon={<Plus className="h-4 w-4" />} onClick={onNew} className="w-full sm:w-auto">Add New Story</Button>
      </PageHeader>

      <div role="group" aria-label="Show stories" className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {cards.map(({ show: to, label, value, Icon }, i) => {
          const on = tab === "news" && show === to;
          return (
            <button key={to} type="button" aria-pressed={on} style={{ "--i": i } as React.CSSProperties}
              onClick={() => { setText(""); setFilter({ ...FIRST_FILTER, show: to }); }}
              className={`card-in flex flex-col gap-3 rounded-2xl border p-4 text-left transition duration-240 ease-glide active:scale-[0.98] sm:p-5 ${on ? "border-transparent bg-[#161618] text-white shadow-float dark:bg-[#f5f5f7] dark:text-[#1d1d1f]" : "border-line bg-tile text-fg hover:border-fg/25"}`}>
              <span className={`flex items-center gap-2 text-sm font-medium ${on ? "opacity-80" : "text-fg2"}`}>
                <Icon className={`h-4 w-4 shrink-0 ${on ? "text-[#ff5247] dark:text-[#d6000e]" : ""}`} />{label}
              </span>
              <span className="text-3xl font-bold leading-none tracking-tight">{value === undefined ? "–" : <CountUp value={value} />}</span>
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
        <Segmented label="Type of content" className="w-full xl:w-max" value={tab}
          onChange={(t) => change({ tab: t, category: "All", show: show === "breaking" ? "published" : show })}
          options={[{ value: "news", label: "Written News" }, { value: "shorts", label: "Shorts Feed" }, { value: "obituary", label: "Obituaries" }]} />
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg2" />
            <input type="text" aria-label="Search stories" placeholder="Search stories" value={text} onChange={(e) => setText(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-tile pl-11 pr-11 text-base text-fg !outline-none transition placeholder:text-fg2 focus:border-brand focus:ring-4 focus:ring-brand/15 sm:text-sm" />
            {text && <button type="button" aria-label="Clear search" onClick={() => setText("")} className="absolute right-0 top-0 grid h-11 w-11 place-items-center text-fg2 hover:text-fg"><X className="h-4 w-4" /></button>}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <Select look="box" label="Status" className={`sm:w-40 ${tab === "news" ? "" : "col-span-2"}`} value={show} onChange={(v) => change({ show: v as Show })}
              options={[{ value: "published", label: "Published" }, { value: "draft", label: "Drafts" }, ...(tab === "news" ? [{ value: "breaking", label: "Breaking" }] : []), { value: "all", label: "All" }]} />
            {tab === "news" && (
              <Select look="box" label="Category" className="sm:w-44" value={category} onChange={(v) => change({ category: v })}
                options={[{ value: "All", label: "All Categories" }, ...categories.map((c) => ({ value: c, label: c }))]} />
            )}
          </div>
        </div>
      </div>

      {failed ? <LoadError what="Your stories" onRetry={reload} /> : !items ? <Loading rows={6} label="Loading stories" /> : !items.length ? (
        <Empty icon={<Newspaper className="h-6 w-6" />} title={filtered ? "No stories match" : EMPTY_TEXT[show]} note={filtered ? "Try another word or category." : "New stories you add will show up here."}>
          {filtered ? <Button onClick={() => { setText(""); change({ q: "", category: "All" }); }}>Clear filters</Button> : <Button kind="dark" onClick={onNew} icon={<Plus className="h-4 w-4" />}>Add New Story</Button>}
        </Empty>
      ) : (
        <ul className={`divide-y divide-line ${card}`}>
          {items.map((item, i) => {
            const draft = item.status === "draft";
            const picture = pictureOf(item);
            return (
              <li key={item._id} style={{ "--i": Math.min(i, 8) } as React.CSSProperties} className="card-in flex flex-col gap-2 p-3 transition-colors hover:bg-fg/[0.02] sm:flex-row sm:items-center sm:gap-4 sm:p-4">
                <button type="button" onClick={() => onEdit(item)} className="flex min-w-0 flex-1 items-center gap-4 rounded-xl text-left">
                  <span className="grid h-[72px] w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-fill text-fg2 sm:w-28">
                    {picture ? <img src={picture} alt="" loading="lazy" className={`h-full w-full object-cover ${draft ? "opacity-60" : ""}`} /> : <Newspaper className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span lang={langOf(item.headline)} className="line-clamp-2 text-base font-semibold leading-snug text-fg">{item.headline}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg2">
                      {draft && <span className="inline-flex items-center gap-1 rounded-full bg-fg px-2.5 py-0.5 text-xs font-semibold text-tile"><EyeOff className="h-3 w-3" />Draft</span>}
                      {item.isBreaking && <span className="inline-flex items-center gap-1 font-semibold text-accent"><Zap className="h-3.5 w-3.5" />Breaking</span>}
                      {item.isTicker && <span className="inline-flex items-center gap-1 font-semibold text-fg"><Pin className="h-3.5 w-3.5" />In ticker</span>}
                      <span>{item.category}</span>
                      {item.location?.ward && <span>{item.location.ward}</span>}
                      <span>{formatShortDate(item.createdAt)}</span>
                    </span>
                  </span>
                </button>
                <span className="flex shrink-0 justify-end">
                  {!draft && tab === "news" && <IconLink label={`View on site: ${item.headline}`} href={`/full-coverage/${item._id}`} target="_blank"><ExternalLink className="h-[18px] w-[18px]" /></IconLink>}
                  <IconButton label={draft ? `Publish: ${item.headline}` : `Move to drafts: ${item.headline}`} onClick={() => setStatus(item, draft ? "published" : "draft")}>{draft ? <Eye className="h-[18px] w-[18px]" /> : <EyeOff className="h-[18px] w-[18px]" />}</IconButton>
                  <IconButton label={`Edit: ${item.headline}`} onClick={() => onEdit(item)}><Pencil className="h-[18px] w-[18px]" /></IconButton>
                  <IconButton danger label={`Delete: ${item.headline}`} onClick={() => remove(item)}><Trash2 className="h-[18px] w-[18px]" /></IconButton>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && !failed && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-2">
          <IconButton label="Previous page" disabled={page === 1} onClick={() => { change({ page: page - 1 }); window.scrollTo({ top: 0 }); }}><ChevronLeft className="h-5 w-5" /></IconButton>
          <span className="min-w-28 text-center text-sm font-medium tabular-nums text-fg2">Page {page} of {pages}</span>
          <IconButton label="Next page" disabled={page >= pages} onClick={() => { change({ page: page + 1 }); window.scrollTo({ top: 0 }); }}><ChevronRight className="h-5 w-5" /></IconButton>
        </nav>
      )}
    </>
  );
}
