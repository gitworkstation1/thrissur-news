"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { fetchArticleById } from "@/lib/api";
import AdminComposer from "./AdminComposer";
import AdminSidebar, { TITLES } from "./AdminSidebar";
import Analytics from "./Analytics";
import AppSettings from "./AppSettings";
import CategoryManager from "./CategoryManager";
import Library, { FIRST_FILTER, type LibraryFilter } from "./Library";
import RegionManager from "./RegionManager";
import StaffManager from "./StaffManager";
import VisualAdManager from "./VisualAdManager";
import { hrefFor, viewFrom, youTubeId, type View } from "./nav";
import { AdminTools, LoadError, Loading, useAdmin } from "./ui";

type Mode = "news" | "shorts" | "ad" | "obituary";
const MODE: Record<string, Mode> = { Obituary: "obituary", Shorts: "shorts", Advertisement: "ad" };

const blank = (category = "News", landmark = "") => ({
  headline: "", body: category === "Advertisement" ? "Sponsored Advertisement" : "", keyPoints: [], isBreaking: false, isTicker: false, category,
  location: { ward: category === "Advertisement" ? "All Places" : "", landmark }, status: "published", externalLink: "", media: [], reportedBy: "", photographedBy: "",
});
const formFrom = (a: any) => ({
  ...blank(a.category), headline: a.headline, body: a.body || "", keyPoints: a.keyPoints || [], isBreaking: !!a.isBreaking, isTicker: !!a.isTicker,
  location: { ward: a.location?.ward || "", landmark: a.location?.landmark || "" }, status: a.status || "published", externalLink: a.externalLink || "",
  media: a.media || [], credits: a.credits, reportedBy: a.reportedBy || "", photographedBy: a.photographedBy || "",
});

export default function Dashboard() {
  return <AdminTools><Shell /></AdminTools>;
}

function Shell() {
  const path = usePathname() || "";
  const params = useSearchParams();
  const view = viewFrom(path, params.get("view"));
  const id = params.get("id");
  const zone = params.get("zone") || "";
  const { ask, toast } = useAdmin();
  const [filter, setFilter] = useState<LibraryFilter>(FIRST_FILTER);
  const [round, setRound] = useState(0); // a fresh form each time a new post is started
  const opened = useRef<any>(null); // the story that was just clicked, so it doesn't need loading again
  const unsaved = useRef(false);
  const setUnsaved = useCallback((on: boolean) => { unsaved.current = on; }, []);

  const go = useCallback(async (to: View, extra?: Record<string, string>) => {
    if (unsaved.current && !(await ask({ title: "Leave without saving?", note: "Your changes on this page will be lost.", yes: "Leave", no: "Keep editing" }))) return;
    unsaved.current = false;
    setRound((n) => n + 1);
    window.history.pushState(null, "", hrefFor(to, extra));
    window.scrollTo(0, 0);
  }, [ask]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (unsaved.current) e.preventDefault(); };
    const back = () => { unsaved.current = false; };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("popstate", back);
    return () => { window.removeEventListener("beforeunload", warn); window.removeEventListener("popstate", back); };
  }, []);

  useEffect(() => { document.title = `${TITLES[view]} | Fides Admin`; }, [view]);

  const edit = (item: any) => {
    opened.current = item;
    go(item.category === "Advertisement" ? "ad" : "edit", { id: item._id });
  };
  const home: View = view === "ad" ? "ads" : "library";
  const saved = (message: string) => { unsaved.current = false; go(home); toast(message); };

  return (
    <div className="flex min-h-screen bg-page">
      <AdminSidebar view={view} go={go} />
      <div className="min-w-0 flex-1 px-4 pb-16 pt-20 sm:px-8 lg:ml-64 lg:px-10 lg:pt-10">
        <div className="mx-auto max-w-6xl">
          {view === "library" && <Library filter={filter} setFilter={setFilter} onEdit={edit} onNew={() => go("compose")} />}
          {view === "ads" && <VisualAdManager onEdit={edit} onAdd={(z) => go("ad", z ? { zone: z } : undefined)} />}
          {view === "staff" && <StaffManager />}
          {view === "categories" && <CategoryManager />}
          {view === "regions" && <RegionManager setUnsaved={setUnsaved} />}
          {view === "analytics" && <Analytics />}
          {view === "settings" && <AppSettings />}
          {(view === "compose" || view === "obituary" || view === "edit" || view === "ad") && (
            <Editor key={`${view}-${id}-${zone}-${round}`} view={view} id={id} zone={zone} known={opened.current} setUnsaved={setUnsaved} onCancel={() => go(home)} onSaved={saved} />
          )}
        </div>
      </div>
    </div>
  );
}

// Prepares the form: an empty one, the story that was clicked, or (after a refresh) the story from the server
function Editor({ view, id, zone, known, setUnsaved, onCancel, onSaved }: {
  view: View; id: string | null; zone: string; known: any; setUnsaved: (on: boolean) => void; onCancel: () => void; onSaved: (message: string) => void;
}) {
  const [item, setItem] = useState<any>(id && known?._id === id ? known : null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    if (!id) return;
    setFailed(false);
    fetchArticleById(id, true).then(setItem).catch(() => setFailed(true));
  }, [id]);
  useEffect(() => { if (id && !item) load(); }, []);

  const data = useMemo(
    () => (item ? formFrom(item) : blank(view === "obituary" ? "Obituary" : view === "ad" ? "Advertisement" : "News", zone)),
    [item, view, zone],
  );
  if (failed) return <LoadError what="This story" onRetry={load} />;
  if (id && !item) return <Loading rows={6} label="Loading the story" />;

  const video = item?.media?.[0]?.type === "youtube-short" ? youTubeId(item.media[0].url) : "";
  return (
    <AdminComposer
      initialData={data} editingId={id}
      defaultMode={item ? MODE[item.category] ?? "news" : view === "obituary" ? "obituary" : view === "ad" ? "ad" : "news"}
      initialShortUrl={video ? `https://www.youtube.com/shorts/${video}` : ""}
      onUnsaved={setUnsaved} onCancel={onCancel} onSuccess={onSaved}
    />
  );
}
