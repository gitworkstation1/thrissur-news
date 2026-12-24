"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { langOf } from "@/lib/format";

// Accept initialSpeed as a prop
export default function TickerClient({ articles, initialSpeed }: { articles: any[], initialSpeed: number }) {
  // Initialize state with the database speed
  const [speed, setSpeed] = useState<number>(initialSpeed);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    // Listen for the live updates from the AppSettings admin panel
    const handleSpeedChange = () => {
      // You can either re-fetch here, or just let the dashboard use localStorage strictly for instant admin previews
      const savedSpeed = localStorage.getItem("fides_ticker_speed");
      if (savedSpeed) setSpeed(Number(savedSpeed));
    };

    window.addEventListener("tickerSpeedChanged", handleSpeedChange);
    return () => window.removeEventListener("tickerSpeedChanged", handleSpeedChange);
  }, []);

  // The list is drawn twice and moves by exactly one list, so the loop has no visible jump
  const list = (copy: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={copy || undefined}>
      {articles.map((article, index) => (
        <div key={article._id || index} className="flex shrink-0 items-center whitespace-nowrap">
          <Link
            href={`/full-coverage/${article._id}`}
            lang={langOf(article.headline)}
            tabIndex={copy ? -1 : undefined}
            className="flex h-11 items-center text-xs max-md:text-sm md:h-11 font-semibold transition-opacity hover:opacity-70 md:text-sm"
          >
            {article.headline}
          </Link>
          <span className="mx-6 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
        </div>
      ))}
    </div>
  );

  return (
    <>
    <div className="relative ml-[92px] flex h-full flex-1 items-center overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_20px,#000_calc(100%-56px),transparent)] md:ml-[132px] motion-reduce:overflow-x-auto md:[mask-image:linear-gradient(to_right,transparent,#000_32px,#000_calc(100%-120px),transparent)]">
      <div
        key={speed} // restart cleanly when the admin changes the speed
        className="ticker-track flex w-max will-change-transform focus-within:[animation-play-state:paused] hover:[animation-play-state:paused] active:[animation-play-state:paused]"
        style={{ animation: `ticker ${speed * 2}s linear infinite`, ...(paused && { animationPlayState: "paused" }) }}
      >
        {list(false)}
        {list(true)}
      </div>
    </div>
    <button
      type="button"
      onClick={() => setPaused(!paused)}
      aria-label={paused ? "Play headlines" : "Pause headlines"}
      className="flex h-11 w-11 shrink-0 items-center justify-center opacity-70 transition-opacity hover:opacity-100 motion-reduce:hidden"
    >
      {paused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4 fill-current" />}
    </button>
    </>
  );
}
