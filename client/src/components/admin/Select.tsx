"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
import { field } from "./field";

export type SelectOption = { value: string; label: string; group?: string; image?: string; person?: boolean; action?: boolean };

const LOOKS = {
  field,
  box: "h-[42px] w-full rounded-lg border border-line bg-tile px-3 text-sm text-fg !outline-none transition duration-[120ms] hover:border-fg/25 focus:border-brand focus:ring-4 focus:ring-brand/15",
  bare: "h-11 w-full rounded-xl px-4 text-sm font-medium text-fg transition-colors hover:bg-fill",
};

function Face({ option }: { option: SelectOption }) {
  if (option.action) return <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand/10"><Plus className="h-4 w-4" /></span>;
  if (!option.person) return null;
  return (
    <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full bg-fill-strong text-xs font-semibold text-fg">
      {option.image ? <img src={option.image} alt="" className="h-full w-full object-cover" /> : option.label.charAt(0).toUpperCase()}
    </span>
  );
}

// Dropdown with the site's own menu. Arrow keys, typing, Enter and Escape work as in a normal one.
export default function Select({ options, value, onChange, label, placeholder = "Choose", look = "field", disabled = false, className = "" }: {
  options: SelectOption[]; value: string; onChange: (value: string) => void; label: string;
  placeholder?: string; look?: keyof typeof LOOKS; disabled?: boolean; className?: string;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const canSearch = options.length > 8;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q) || o.group?.toLowerCase().includes(q)) : options;
  }, [options, query]);
  const chosen = options.find((o) => o.value === value);

  const show = () => {
    const box = button.current?.getBoundingClientRect();
    if (box) setUp(window.innerHeight - box.bottom < 340 && box.top > window.innerHeight - box.bottom);
    setQuery("");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) button.current?.focus({ preventScroll: true });
  };
  const pick = (o?: SelectOption) => {
    if (!o) return;
    close();
    onChange(o.value);
  };

  useEffect(() => {
    if (!open) return;
    search.current?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  // Keep the highlighted row in view by scrolling the menu only, never the page
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector<HTMLElement>(`[data-row="${active}"]`);
    if (!open || !box || !row) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop - 32;
    else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight + 6;
  }, [active, open, query]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const inSearch = e.target === search.current;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    const last = shown.length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(last, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === "Home" && !inSearch) { e.preventDefault(); setActive(0); }
    else if (e.key === "End" && !inSearch) { e.preventDefault(); setActive(last); }
    else if (e.key === "Enter" || (e.key === " " && !inSearch)) { e.preventDefault(); pick(shown[active]); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") close();
    else if (!inSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const hit = shown.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (hit >= 0) setActive(hit);
    }
  };

  const rowId = open && shown[active] ? `${id}-${active}` : undefined;
  return (
    <div ref={root} onKeyDown={onKeyDown} className={`relative ${open ? "z-50" : ""} ${className}`}>
      <button
        ref={button} type="button" role="combobox" disabled={disabled}
        aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={canSearch ? undefined : rowId}
        onClick={() => (open ? close() : show())}
        className={`flex items-center gap-2.5 text-left ${LOOKS[look]} ${open && look !== "bare" ? "!border-brand !bg-tile ring-4 ring-brand/15" : ""}`}
      >
        {chosen?.person && chosen.value && <Face option={chosen} />}
        <span className={`min-w-0 flex-1 truncate ${value ? "" : "text-fg2"}`}>{(value && (chosen?.label ?? value)) || placeholder}</span>
        <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-fg2 transition-transform duration-240 ease-swift ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className={`menu-in absolute left-0 w-full min-w-52 overflow-hidden rounded-2xl border border-line bg-tile shadow-float ${up ? "bottom-full mb-2 origin-bottom" : "top-full mt-2 origin-top"}`}>
          {canSearch && (
            <div className="relative border-b border-line">
              <Search aria-hidden="true" className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg2" />
              <input
                ref={search} type="text" value={query} aria-label={`Search ${label.toLowerCase()}`} placeholder="Search"
                aria-controls={`${id}-list`} aria-activedescendant={rowId} autoComplete="off" role="combobox" aria-expanded="true"
                onChange={(e) => { setQuery(e.target.value); setActive(0); }}
                className="h-12 w-full bg-transparent pl-11 pr-4 text-base sm:text-sm text-fg placeholder:text-fg2 !outline-none"
              />
            </div>
          )}
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} className="relative max-h-64 overflow-y-auto overscroll-contain p-1.5">
            {shown.map((o, i) => {
              const on = o.value === value;
              const heading = o.group && o.group !== shown[i - 1]?.group;
              return [
                heading && <li key={`g-${o.group}-${i}`} role="presentation" className="px-3 pb-1 pt-3 text-xs font-semibold text-fg2">{o.group}</li>,
                <li
                  key={`${o.group ?? ""}-${o.value}-${i}`} id={`${id}-${i}`} data-row={i} role="option" aria-selected={on}
                  onPointerMove={() => i !== active && setActive(i)} onClick={() => pick(o)}
                  className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[15px] ${i === active ? "bg-fill" : ""} ${o.action ? "font-semibold text-accent" : on ? "font-semibold text-fg" : "text-fg"}`}
                >
                  <Face option={o} />
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {on && !o.action && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />}
                </li>,
              ];
            })}
          </ul>
          {!shown.length && <p role="status" className="px-4 pb-5 pt-2 text-sm text-fg2">Nothing matches “{query}”</p>}
        </div>
      )}
    </div>
  );
}
