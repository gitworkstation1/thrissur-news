"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, TriangleAlert } from "lucide-react";

/* Every button, message and question in the dashboard comes from this file, so they all look and act the same. */

const KIND = {
  primary: "bg-brand text-white hover:bg-brand-deep",
  dark: "bg-fg text-tile hover:opacity-90",
  quiet: "bg-fill text-fg hover:bg-fill-strong",
  plain: "text-fg2 hover:bg-fill hover:text-fg",
};

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof KIND; busy?: boolean; icon?: React.ReactNode };

export function Button({ kind = "quiet", busy, icon, children, className = "", disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} disabled={disabled || busy} {...rest}
      className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition duration-[120ms] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${KIND[kind]} ${className}`}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}{children}
    </button>
  );
}

const iconButton = "grid h-11 w-11 shrink-0 place-items-center rounded-full text-fg2 transition-colors duration-[120ms] hover:bg-fill hover:text-fg disabled:pointer-events-none disabled:opacity-30";

export function IconButton({ label, danger, className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return <button type="button" aria-label={label} title={label} {...rest} className={`${iconButton} ${danger ? "hover:!bg-brand/10 hover:!text-accent" : ""} ${className}`} />;
}

export function IconLink({ label, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { label: string }) {
  return <a aria-label={label} title={label} {...rest} className={iconButton} />;
}

export function PageHeader({ title, note, inline, children }: { title: string; note: string; inline?: boolean; children?: React.ReactNode }) {
  return (
    <header className={`view-in mb-6 flex gap-4 sm:mb-8 sm:flex-row sm:items-start sm:justify-between ${inline ? "items-start justify-between" : "flex-col"}`}>
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold leading-8 tracking-tight text-fg sm:text-3xl">{title}</h1>
        <p className="mt-1 text-[15px] text-fg2">{note}</p>
      </div>
      {children && <div className="flex shrink-0 items-center gap-3">{children}</div>}
    </header>
  );
}

export const card = "rounded-2xl border border-line bg-tile";

export function Loading({ rows = 5, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className={`skeleton-pulse divide-y divide-line overflow-hidden ${card}`}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-4">
          <div className="h-12 w-12 shrink-0 rounded-xl bg-fill-strong" />
          <div className="flex-1 space-y-2.5"><div className="h-4 w-3/5 rounded-md bg-fill-strong" /><div className="h-3 w-1/3 rounded-md bg-fill" /></div>
        </div>
      ))}
    </div>
  );
}

export function Empty({ icon, title, note, children }: { icon: React.ReactNode; title: string; note: string; children?: React.ReactNode }) {
  return (
    <div className={`view-in flex flex-col items-center px-6 py-14 text-center ${card}`}>
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-fill text-fg2">{icon}</span>
      <p className="text-lg font-bold text-fg">{title}</p>
      <p className="mb-5 mt-1 max-w-sm text-[15px] text-fg2">{note}</p>
      {children}
    </div>
  );
}

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <Empty icon={<TriangleAlert className="h-6 w-6" />} title={`${what} didn't load`} note="The news server didn't answer. It can take a minute to wake up.">
      <Button kind="dark" onClick={onRetry}>Try again</Button>
    </Empty>
  );
}

/* Short messages at the bottom, and the "are you sure" window ------------------------------------ */
type Toast = { id: number; text: string; bad?: boolean; action?: { label: string; run: () => void } };
type Ask = { title: string; note: string; yes: string; no?: string };
type Tools = { toast: (text: string, more?: { bad?: boolean; action?: Toast["action"] }) => void; ask: (q: Ask) => Promise<boolean> };

const Context = createContext<Tools>({ toast: () => {}, ask: async () => false });
export const useAdmin = () => useContext(Context);

export function AdminTools({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<Toast | null>(null);
  const [question, setQuestion] = useState<Ask | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const answer = useRef<(yes: boolean) => void>(() => {});

  const toast = useCallback<Tools["toast"]>((text, more) => setMessage({ id: Date.now(), text, ...more }), []);
  const ask = useCallback<Tools["ask"]>((q) => new Promise((resolve) => { answer.current = resolve; setQuestion(q); }), []);
  const [tools] = useState<Tools>({ toast, ask });

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), message.bad || message.action ? 7000 : 3500);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => { if (question) dialog.current?.showModal(); }, [question]);
  const settle = (yes: boolean) => {
    dialog.current?.close();
    setQuestion(null);
    answer.current(yes);
  };

  return (
    <Context.Provider value={tools}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[70] flex justify-center lg:bottom-8 lg:left-64">
        {message && (
          <div key={message.id} className="pop-in pointer-events-auto flex min-h-12 max-w-md items-center gap-3 rounded-2xl bg-[#1d1d1f] py-2 pl-4 pr-2 text-[15px] font-medium text-white shadow-float dark:bg-[#3a3a3c]">
            {message.bad ? <TriangleAlert className="h-5 w-5 shrink-0 text-[#ff6961]" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-white/70" />}
            <span className="min-w-0 py-1 pr-2">{message.text}</span>
            {message.action && (
              <button type="button" onClick={() => { message.action!.run(); setMessage(null); }} className="h-9 shrink-0 rounded-full bg-white/15 px-4 text-sm font-semibold hover:bg-white/25">{message.action.label}</button>
            )}
          </div>
        )}
      </div>
      <dialog ref={dialog} aria-labelledby="ask-title" onCancel={(e) => { e.preventDefault(); settle(false); }} onClick={(e) => e.target === dialog.current && settle(false)}
        className="m-auto w-[min(400px,calc(100vw-32px))] rounded-3xl border border-line bg-tile p-0 text-fg shadow-float backdrop:bg-black/50 open:animate-[menu-in_0.2s_ease-out]">
        {question && (
          <div className="p-6">
            <h2 id="ask-title" className="text-xl font-bold">{question.title}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-fg2">{question.note}</p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button onClick={() => settle(false)}>{question.no ?? "Cancel"}</Button>
              <Button kind="primary" onClick={() => settle(true)}>{question.yes}</Button>
            </div>
          </div>
        )}
      </dialog>
    </Context.Provider>
  );
}
