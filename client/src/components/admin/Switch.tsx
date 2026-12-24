"use client";

// On/off row: the whole row is the button
export default function Switch({ checked, onChange, title, note }: { checked: boolean; onChange: (on: boolean) => void; title: string; note: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-fg/[0.03]">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-fg">{title}</span>
        <span className="block text-sm text-fg2">{note}</span>
      </span>
      <span aria-hidden="true" className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors duration-240 ${checked ? "bg-brand" : "bg-fg/40"}`}>
        <span className={`absolute left-[3px] top-[3px] h-6 w-6 rounded-full bg-white shadow-control transition-[translate] duration-240 ease-swift ${checked ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
