"use client";
import { useEffect } from "react";
import Link from "next/link";

// Shown when a page can't load. The header, footer and navigation stay in place around it.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <h1 className="font-title text-3xl font-bold leading-tight sm:text-4xl">This page didn&apos;t load</h1>
      <p className="mt-4 text-base text-fg2">Our news server may be waking up. It usually takes under a minute.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button onClick={reset} className="h-12 rounded-full bg-brand px-6 font-semibold text-white hover:bg-brand-deep">Try again</button>
        <Link href="/" className="flex h-12 items-center rounded-full bg-fill px-6 font-semibold text-fg hover:bg-fill-strong">Go to the home page</Link>
      </div>
    </div>
  );
}
