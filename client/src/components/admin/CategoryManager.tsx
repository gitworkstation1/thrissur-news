"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { createCategory, deleteCategory, fetchLive, reorderCategories, updateCategory } from "@/lib/api";
import { field } from "./field";
import { Button, Empty, IconButton, LoadError, Loading, PageHeader, card, useAdmin } from "./ui";

export default function CategoryManager() {
  const { toast, ask } = useAdmin();
  const [list, setList] = useState<any[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const before = useRef<any[]>([]);

  const load = () => {
    setFailed(false);
    return fetchLive("categories").then((data) => setList([...data].sort((a, b) => a.order - b.order))).catch(() => setFailed(true));
  };
  useEffect(() => { load(); }, []);

  const guard = async (work: () => Promise<unknown>, done: string) => {
    try {
      await work();
      if (done) toast(done);
      return true;
    } catch (err: any) {
      toast(err.message, { bad: true });
      load();
      return false;
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    if (list?.some((c) => c.name.toLowerCase() === clean.toLowerCase())) return toast(`${clean} is already in the list`, { bad: true });
    setBusy(true);
    if (await guard(() => createCategory(clean, list?.length ?? 0), `${clean} added`)) { setName(""); await load(); }
    setBusy(false);
  };
  const toggle = (cat: any) => {
    const isVisible = !cat.isVisible;
    setList((l) => l!.map((c) => (c._id === cat._id ? { ...c, isVisible } : c)));
    guard(() => updateCategory(cat._id, { isVisible }), isVisible ? `${cat.name} is in the menu` : `${cat.name} is hidden from the menu`);
  };
  const rename = async () => {
    if (!editing) return;
    const { id, name: raw } = editing;
    const clean = raw.trim();
    const old = list!.find((c) => c._id === id)?.name;
    setEditing(null);
    if (!clean || clean === old) return;
    setList((l) => l!.map((c) => (c._id === id ? { ...c, name: clean } : c)));
    guard(() => updateCategory(id, { name: clean }), `Renamed to ${clean}`);
  };
  const remove = async (cat: any) => {
    if (!(await ask({ title: `Delete ${cat.name}?`, note: "Stories in it are kept, but the section leaves the menu. To only hide it, turn off its switch.", yes: "Delete", no: "Keep it" }))) return;
    if (await guard(() => deleteCategory(cat._id), `${cat.name} deleted`)) setList((l) => l!.filter((c) => c._id !== cat._id));
  };

  const shift = (from: number, to: number) => {
    const next = [...list!];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setList(next);
    return next;
  };
  const saveOrder = (next: any[]) => guard(() => reorderCategories(next.map((c, order) => ({ _id: c._id, order }))), "Order saved");

  return (
    <>
      <PageHeader title="Category Manager" note="Choose which sections show in the site menu, and in what order." />
      <form onSubmit={add} className="mb-6 flex max-w-xl flex-col gap-3 sm:flex-row">
        <input value={name} onChange={(e) => setName(e.target.value)} aria-label="New category name" placeholder="New category name" className={`${field} min-w-0 sm:flex-1 !bg-tile`} />
        <Button type="submit" kind="primary" busy={busy} disabled={!name.trim()} icon={<Plus className="h-4 w-4" />} className="!h-12">Add Category</Button>
      </form>

      {failed ? <LoadError what="Your categories" onRetry={load} /> : !list ? <Loading rows={8} label="Loading categories" /> : !list.length ? (
        <Empty icon={<Layers className="h-6 w-6" />} title="No categories yet" note="Add the first one above."><span /></Empty>
      ) : (
        <ul className={`max-w-3xl divide-y divide-line ${card}`}>
          {list.map((cat, i) => (
            <li key={cat._id} draggable={!editing}
              onDragStart={(e) => { before.current = list; setDragging(i); e.dataTransfer.effectAllowed = "move"; }}
              onDragOver={(e) => { e.preventDefault(); if (dragging !== null && dragging !== i) { shift(dragging, i); setDragging(i); } }}
              onDragEnd={() => { setDragging(null); if (list.some((c, n) => c._id !== before.current[n]?._id)) saveOrder(list); }}
              className={`flex flex-wrap items-center gap-x-2 py-2 pl-3 pr-2 transition-colors sm:flex-nowrap ${dragging === i ? "bg-fill" : ""}`}>
              <GripVertical aria-hidden="true" className="hidden h-5 w-5 shrink-0 cursor-grab text-fg2/60 lg:block" />
              {editing?.id === cat._id ? (
                <form onSubmit={(e) => { e.preventDefault(); rename(); }} className="flex min-w-0 flex-1 gap-2">
                  <input autoFocus aria-label={`New name for ${cat.name}`} value={editing!.name} onChange={(e) => setEditing({ id: cat._id, name: e.target.value })}
                    onKeyDown={(e) => e.key === "Escape" && setEditing(null)} className={`${field} !h-11 min-w-0 flex-1`} />
                  <Button type="submit" kind="dark">Save</Button>
                </form>
              ) : (
                <>
                  <span className={`min-w-0 flex-1 truncate pl-1 text-[15px] font-semibold ${cat.isVisible ? "text-fg" : "text-fg2"}`}>{cat.name}{!cat.isVisible && <span className="ml-2 font-normal">Hidden</span>}</span>
                  <button type="button" role="switch" aria-checked={cat.isVisible} aria-label={`Show ${cat.name} in the menu`} onClick={() => toggle(cat)} className="grid h-11 place-items-center rounded-full px-2 sm:order-last">
                    <span aria-hidden="true" className={`relative block h-[26px] w-[44px] rounded-full transition-colors duration-240 ${cat.isVisible ? "bg-brand" : "bg-fg/40"}`}>
                      <span className={`absolute left-[3px] top-[3px] h-5 w-5 rounded-full bg-white shadow-control transition-[translate] duration-240 ease-swift ${cat.isVisible ? "translate-x-[18px]" : ""}`} />
                    </span>
                  </button>
                  <span className="flex w-full justify-end sm:w-auto">
                    <IconButton label={`Move ${cat.name} up`} disabled={i === 0} onClick={() => saveOrder(shift(i, i - 1))}><ArrowUp className="h-[18px] w-[18px]" /></IconButton>
                    <IconButton label={`Move ${cat.name} down`} disabled={i === list.length - 1} onClick={() => saveOrder(shift(i, i + 1))}><ArrowDown className="h-[18px] w-[18px]" /></IconButton>
                    <IconButton label={`Rename ${cat.name}`} onClick={() => setEditing({ id: cat._id, name: cat.name })}><Pencil className="h-[18px] w-[18px]" /></IconButton>
                    <IconButton danger label={`Delete ${cat.name}`} onClick={() => remove(cat)}><Trash2 className="h-[18px] w-[18px]" /></IconButton>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
