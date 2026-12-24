"use client";
import { useEffect } from "react";

// Lets the browser show our own page (with the reader's saved stories) when there is no internet.
// The worker in public/sw.js stores that one page only; news is always loaded fresh.
export default function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const start = () => navigator.serviceWorker.register("/sw.js").catch(() => {});
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);
  return null;
}
