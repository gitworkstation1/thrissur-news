"use client";
import { useEffect, useMemo, useState } from "react";
import { fetchArticles } from "@/lib/api";
import CountUp from "./CountUp";
import Segmented from "./Segmented";
import { LoadError, Loading, PageHeader, card } from "./ui";

const LIMIT = 300;
const DAY = 86400000;
const dayKey = (d: Date | string | number) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const dayName = (key: string, long = false) => new Date(`${key}T12:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: long ? "long" : "short", ...(long && { weekday: "long" }) });
const stories = (n: number) => `${n} ${n === 1 ? "story" : "stories"}`;

// Counts, biggest first; everything past the sixth is added up as Other
const ranked = (items: any[], name: (a: any) => string) => {
  const counts = new Map<string, number>();
  items.forEach((a) => { const k = name(a); if (k) counts.set(k, (counts.get(k) || 0) + 1); });
  const all = [...counts].sort((a, b) => b[1] - a[1]);
  return all.length > 7 ? [...all.slice(0, 6), ["Other", all.slice(6).reduce((n, x) => n + x[1], 0)] as [string, number]] : all;
};

function Bars({ title, rows, empty }: { title: string; rows: [string, number][]; empty: string }) {
  const top = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className={`p-5 sm:p-6 ${card}`}>
      <h2 className="mb-4 text-lg font-bold text-fg">{title}</h2>
      {!rows.length && <p className="text-[15px] text-fg2">{empty}</p>}
      <ul className="space-y-3">
        {rows.map(([name, n]) => (
          <li key={name}>
            <span className="mb-1 flex justify-between gap-3 text-sm"><span className="truncate text-fg">{name}</span><span className="font-semibold tabular-nums text-fg">{n}</span></span>
            <span aria-hidden="true" className="block h-2"><span className={`block h-full rounded-r transition-[width] duration-240 ease-glide ${name === "Other" ? "bg-fg/40" : "bg-accent"}`} style={{ width: `${(n / top) * 100}%` }} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Analytics() {
  const [items, setItems] = useState<any[] | null>(null);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);
  const [range, setRange] = useState<"7" | "30">("7");
  const [hover, setHover] = useState<number | null>(null);

  const load = () => {
    setFailed(false);
    fetchArticles("All", "", 1, LIMIT, "all", "All Places", undefined, undefined, true)
      .then((d) => { setItems(d.articles || []); setTotal(d.total ?? d.articles.length); }).catch(() => setFailed(true));
  };
  useEffect(load, []);

  const data = useMemo(() => {
    if (!items) return null;
    const n = Number(range);
    const now = Date.now();
    const keys = Array.from({ length: n }, (_, i) => dayKey(now - (n - 1 - i) * DAY));
    const earlier = new Set(Array.from({ length: n }, (_, i) => dayKey(now - (n + i) * DAY)));
    const live = items.filter((a) => a.status !== "draft");
    const recent = live.filter((a) => keys.includes(dayKey(a.createdAt)));
    return {
      recent, before: live.filter((a) => earlier.has(dayKey(a.createdAt))).length,
      drafts: items.filter((a) => a.status === "draft").length,
      noPhoto: recent.filter((a) => !a.media?.some((m: any) => m.url)).length,
      noName: recent.filter((a) => !(a.credits?.reporter?.name || a.reportedBy)).length,
      days: keys.map((key) => ({ key, n: recent.filter((a) => dayKey(a.createdAt) === key).length })),
    };
  }, [items, range]);

  if (failed) return <><PageHeader title="Analytics Hub" note="What your newsroom has been publishing." /><LoadError what="Your numbers" onRetry={load} /></>;
  const top = data ? Math.max(1, ...data.days.map((d) => d.n)) : 1;
  const change = data ? data.recent.length - data.before : 0;

  return (
    <>
      <PageHeader title="Analytics Hub" note="What your newsroom has been publishing.">
        <Segmented label="Time" value={range} onChange={(v) => { setRange(v); setHover(null); }} options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }]} />
      </PageHeader>
      {!data ? <Loading rows={6} label="Loading numbers" /> : (
        <div className="view-in space-y-6">
          <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            {[
              { label: "Stories published", value: data.recent.length, note: change === 0 ? `Same as the ${range} days before` : `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than the ${range} days before`, lead: true },
              { label: "Drafts waiting", value: data.drafts, note: "From any day" },
              { label: "Without a photo", value: data.noPhoto, note: `Of ${stories(data.recent.length)}` },
              { label: "Without a reporter", value: data.noName, note: `Of ${stories(data.recent.length)}` },
            ].map(({ label, value, note, lead }) => (
              <div key={label} className={`flex flex-col rounded-2xl border p-4 sm:p-5 ${lead ? "border-transparent bg-[#161618] text-white dark:border-line dark:bg-tile" : "border-line bg-tile text-fg"}`}>
                <dt className={`text-sm font-medium ${lead ? "text-white/80" : "text-fg2"}`}>{label}</dt>
                <dd className="mt-2"><span className="block text-3xl font-bold leading-none"><CountUp value={value} /></span><span className={`mt-2 block text-sm ${lead ? "text-white/70" : "text-fg2"}`}>{note}</span></dd>
              </div>
            ))}
          </dl>

          <section className={`p-5 sm:p-6 ${card}`}>
            <div className="mb-5 flex min-h-7 flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="text-lg font-bold text-fg">Stories each day</h2>
              <p aria-live="polite" className="text-sm text-fg2">{hover === null ? "Choose a day to see it" : <><strong className="text-fg">{stories(data.days[hover].n)}</strong> on {dayName(data.days[hover].key, true)}</>}</p>
            </div>
            <div className="relative border-b border-fg/25">
              <span aria-hidden="true" className="absolute left-0 top-0 text-xs tabular-nums text-fg2">{top}</span>
              <div aria-hidden="true" className="absolute inset-x-0 left-6 top-2 border-t border-line" />
              <ul className="ml-6 flex h-52 items-end gap-0.5 pt-2" onMouseLeave={() => setHover(null)}>
                {data.days.map((d, i) => (
                  <li key={d.key} className="h-full min-w-0 flex-1">
                    <button type="button" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} aria-label={`${dayName(d.key, true)}: ${stories(d.n)}`} className="flex h-full w-full items-end justify-center rounded-t">
                      <span className={`block w-full max-w-8 rounded-t transition-[height,opacity] duration-240 ease-glide ${hover === null || hover === i ? "bg-accent" : "bg-accent/45"}`} style={{ height: `${(d.n / top) * 100}%` }} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div aria-hidden="true" className="ml-6 mt-2 flex justify-between text-xs text-fg2"><span>{dayName(data.days[0].key)}</span><span>Today</span></div>
          </section>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <Bars title="By category" empty="Nothing published in this time" rows={ranked(data.recent, (a) => a.category)} />
            <Bars title="By reporter" empty="No reporter was credited in this time" rows={ranked(data.recent, (a) => a.credits?.reporter?.name || a.reportedBy)} />
            <Bars title="By place" empty="No place was set in this time" rows={ranked(data.recent, (a) => a.location?.ward)} />
          </div>
          <p className="text-sm text-fg2">
            Written stories only. The site doesn&apos;t count readers or views yet, so they aren&apos;t shown here.{total > LIMIT && ` Based on your latest ${LIMIT} stories.`}
          </p>
        </div>
      )}
    </>
  );
}
