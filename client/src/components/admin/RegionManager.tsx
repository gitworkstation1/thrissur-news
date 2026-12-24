"use client";
import { useEffect, useState } from "react";
import { MapPin, Plus, Trash2, X } from "lucide-react";
import { fetchLive, saveRegions } from "@/lib/api";
import { field } from "./field";
import { Button, Empty, IconButton, LoadError, Loading, PageHeader, card, useAdmin } from "./ui";

type District = { name: string; locals: string[] };
type Region = { state: string; districts: District[] };

const small = `${field} !h-11 min-w-0 flex-1`;

export default function RegionManager({ setUnsaved }: { setUnsaved: (on: boolean) => void }) {
  const { toast, ask } = useAdmin();
  const [regions, setRegions] = useState<Region[] | null>(null);
  const [saved, setSaved] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fresh, setFresh] = useState(""); // the box that was just added gets the cursor

  // If the list can't be loaded nothing is shown: saving a made-up list would replace the real one
  const load = () => {
    setFailed(false);
    fetchLive("regions").then((data) => {
      if (!Array.isArray(data)) throw new Error();
      setRegions(data);
      setSaved(JSON.stringify(data));
    }).catch(() => setFailed(true));
  };
  useEffect(load, []);

  const changed = regions !== null && JSON.stringify(regions) !== saved;
  useEffect(() => { setUnsaved(changed); }, [changed, setUnsaved]);

  const edit = (work: (copy: Region[]) => void) => {
    const copy: Region[] = structuredClone(regions!);
    work(copy);
    setRegions(copy);
  };
  const removeWithUndo = (what: string, work: (copy: Region[]) => void) => {
    const before = regions!;
    edit(work);
    toast(`${what || "Empty place"} removed`, { action: { label: "Undo", run: () => setRegions(before) } });
  };
  const removeState = async (s: number) => {
    const { state, districts } = regions![s];
    if (districts.length && !(await ask({ title: `Remove ${state}?`, note: `Its ${districts.length === 1 ? "district and all its places" : `${districts.length} districts and all their places`} go too. The site changes when you press Save Changes.`, yes: "Remove", no: "Keep it" }))) return;
    removeWithUndo(state, (c) => c.splice(s, 1));
  };
  const removeDistrict = async (s: number, d: number) => {
    const { name, locals } = regions![s].districts[d];
    if (locals.length && !(await ask({ title: `Remove ${name}?`, note: `Its ${locals.length === 1 ? "place goes" : `${locals.length} places go`} too. The site changes when you press Save Changes.`, yes: "Remove", no: "Keep it" }))) return;
    removeWithUndo(name, (c) => c[s].districts.splice(d, 1));
  };

  const save = async () => {
    const tidy = regions!.map((r) => ({ ...r, state: r.state.trim(), districts: r.districts.map((d) => ({ ...d, name: d.name.trim(), locals: d.locals.map((l) => l.trim()).filter(Boolean) })) }));
    if (tidy.some((r) => !r.state || r.districts.some((d) => !d.name))) return toast("Give every state and district a name first", { bad: true });
    const names = tidy.map((r) => r.state.toLowerCase());
    if (new Set(names).size < names.length) return toast("Two states have the same name", { bad: true });
    if (!tidy.length && !(await ask({ title: "Save an empty list?", note: "Readers won't be able to choose any place.", yes: "Save anyway" }))) return;
    setBusy(true);
    try {
      await saveRegions(tidy);
      setRegions(tidy);
      setSaved(JSON.stringify(tidy));
      toast("Places saved");
    } catch (err: any) {
      toast(err.message, { bad: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Territory Manager" note="The states, districts and places readers can choose from." />
      {failed ? <LoadError what="Your places" onRetry={load} /> : !regions ? <Loading rows={5} label="Loading places" /> : (
        <div className="space-y-5">
          {!regions.length && <Empty icon={<MapPin className="h-6 w-6" />} title="No places yet" note="Add a state to begin."><span /></Empty>}
          {regions.map((region, s) => (
            <section key={s} aria-label={region.state || "New state"} className={`view-in p-4 sm:p-6 ${card}`}>
              <div className="flex items-center gap-2">
                <input aria-label="State name" autoFocus={fresh === `${s}`} value={region.state} placeholder="State name" onChange={(e) => edit((c) => { c[s].state = e.target.value; })} className={`${field} min-w-0 flex-1 !text-lg font-bold`} />
                <IconButton danger label={`Remove ${region.state || "state"}`} onClick={() => removeState(s)}><Trash2 className="h-5 w-5" /></IconButton>
              </div>
              {region.districts.map((district, d) => (
                <div key={d} className="mt-5 border-t border-line pt-5">
                  <div className="flex items-center gap-2">
                    <input aria-label="District name" autoFocus={fresh === `${s}.${d}`} value={district.name} placeholder="District name" onChange={(e) => edit((c) => { c[s].districts[d].name = e.target.value; })} className={`${small} font-semibold`} />
                    <span className="hidden shrink-0 px-2 text-sm text-fg2 sm:block">{district.locals.length} {district.locals.length === 1 ? "place" : "places"}</span>
                    <IconButton danger label={`Remove ${district.name || "district"}`} onClick={() => removeDistrict(s, d)}><Trash2 className="h-[18px] w-[18px]" /></IconButton>
                  </div>
                  <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {district.locals.map((local, l) => (
                      <li key={l} className="relative">
                        <input aria-label="Ward or town name" autoFocus={fresh === `${s}.${d}.${l}`} value={local} placeholder="Ward or town" onChange={(e) => edit((c) => { c[s].districts[d].locals[l] = e.target.value; })} className={`${small} !pr-11`} />
                        <button type="button" aria-label={`Remove ${local || "place"}`} onClick={() => removeWithUndo(local, (c) => c[s].districts[d].locals.splice(l, 1))} className="absolute right-0 top-0 grid h-11 w-11 place-items-center rounded-xl text-fg2 hover:text-accent"><X className="h-4 w-4" /></button>
                      </li>
                    ))}
                    <li><Button className="w-full !rounded-xl" icon={<Plus className="h-4 w-4 text-accent" />} onClick={() => { setFresh(`${s}.${d}.${district.locals.length}`); edit((c) => c[s].districts[d].locals.push("")); }}>Add place</Button></li>
                  </ul>
                </div>
              ))}
              <Button className="mt-5" icon={<Plus className="h-4 w-4 text-accent" />} onClick={() => { setFresh(`${s}.${region.districts.length}`); edit((c) => c[s].districts.push({ name: "", locals: [] })); }}>Add district</Button>
            </section>
          ))}
          <Button icon={<Plus className="h-4 w-4 text-accent" />} onClick={() => { setFresh(`${regions.length}`); edit((c) => c.push({ state: "", districts: [] })); }}>Add state</Button>

          {changed && (
            <div className={`view-in sticky bottom-4 z-30 flex items-center gap-3 p-3 pl-5 shadow-float ${card}`}>
              <span className="min-w-0 flex-1 text-[15px] font-semibold text-fg">Unsaved changes</span>
              <Button onClick={() => setRegions(JSON.parse(saved))}>Undo all</Button>
              <Button kind="primary" busy={busy} onClick={save}>Save Changes</Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
