"use client";
import { useLayoutEffect, useRef, useState } from "react";

type Option<T extends string> = { value: T; label: string; icon?: React.ReactNode };

// A row of choices with one highlight that slides to the chosen one
export default function Segmented<T extends string>({ options, value, onChange, label, className = "", pill = false }: {
  options: Option<NoInfer<T>>[]; value: T; onChange: (value: T) => void; label: string; className?: string; pill?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const on = el.querySelector<HTMLElement>("[aria-pressed='true']");
      if (on) setBox({ x: on.offsetLeft, w: on.offsetWidth });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [value]);

  const corner = pill ? "rounded-full" : "rounded-lg";
  return (
    <div ref={root} role="group" aria-label={label} className={`relative flex bg-fill p-1 ${pill ? "rounded-full" : "rounded-xl"} ${className}`}>
      {box && (
        <span aria-hidden="true" className={`absolute inset-y-1 left-0 bg-tile shadow-control dark:bg-white/15 transition-[translate,width] duration-240 ease-swift ${corner}`} style={{ translate: `${box.x}px 0`, width: box.w }} />
      )}
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className={`relative flex h-9 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap px-3 sm:px-5 text-sm font-semibold transition-colors sm:flex-none ${corner} ${o.value === value ? "text-fg" : "text-fg2 hover:text-fg"}`}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}
