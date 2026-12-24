"use client";
import { useEffect, useState } from "react";
import { fetchLive, saveSettings } from "@/lib/api";
import { Button, LoadError, Loading, PageHeader, card, useAdmin } from "./ui";

export default function AppSettings() {
  const { toast } = useAdmin();
  const [saved, setSaved] = useState<number | null>(null);
  const [speed, setSpeed] = useState(30);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setFailed(false);
    fetchLive("settings").then((s) => { const n = Number(s?.tickerSpeed) || 30; setSaved(n); setSpeed(n); }).catch(() => setFailed(true));
  };
  useEffect(load, []);

  const save = async () => {
    setBusy(true);
    try {
      await saveSettings({ tickerSpeed: speed });
      try { localStorage.setItem("fides_ticker_speed", String(speed)); } catch {}
      window.dispatchEvent(new Event("tickerSpeedChanged"));
      setSaved(speed);
      toast(`Saved. One lap now takes ${speed} seconds.`);
    } catch (err: any) {
      toast(err.message, { bad: true });
    } finally {
      setBusy(false);
    }
  };

  const line = "Move the slider to see how fast your headlines will pass by";
  return (
    <>
      <PageHeader title="App Settings" note="These apply to everyone who opens the site." />
      {failed ? <LoadError what="Your settings" onRetry={load} /> : saved === null ? <Loading rows={2} label="Loading settings" /> : (
        <section className={`view-in max-w-3xl p-4 sm:p-6 ${card}`}>
          <h2 className="text-lg font-bold text-fg">Latest News ticker speed</h2>
          <p className="mt-1 text-[15px] text-fg2">How long the moving headlines take to go around once.</p>

          <div aria-hidden="true" className="my-6 flex h-11 items-center overflow-hidden rounded-xl bg-black text-sm font-semibold text-white">
            <span className="z-10 flex h-full shrink-0 items-center bg-brand px-4">Preview</span>
            <div className="min-w-0 flex-1 overflow-hidden">
              <div key={speed} className="flex w-max" style={{ animation: `ticker ${speed}s linear infinite` }}>
                {[0, 1].map((n) => (
                  <span key={n} className="flex shrink-0">{[0, 1, 2].map((k) => <span key={k} className="flex items-center whitespace-nowrap">{line}<span className="mx-6 h-1.5 w-1.5 rounded-full bg-brand" /></span>)}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-baseline justify-between">
            <label htmlFor="speed" className="text-sm font-semibold text-fg">One lap</label>
            <output htmlFor="speed" className="text-2xl font-bold tabular-nums text-fg">{speed}s</output>
          </div>
          <input id="speed" type="range" min={10} max={90} step={2} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-valuetext={`${speed} seconds`} className="h-11 w-full cursor-pointer accent-[#e3000f]" />
          <div aria-hidden="true" className="flex justify-between text-sm text-fg2"><span>Faster</span><span>Slower</span></div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-line pt-5">
            <Button disabled={speed === saved} onClick={() => setSpeed(saved)}>Undo</Button>
            <Button kind="primary" busy={busy} disabled={speed === saved} onClick={save}>Save Settings</Button>
          </div>
        </section>
      )}
    </>
  );
}
