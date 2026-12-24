"use client";
import { useEffect, type RefObject } from "react";

// Loads /liquid-glass.js once, only when a component that uses the glass effect is on screen
// (instead of on every page), then applies the refraction effect to the element.
// Safari/iOS/Firefox automatically get a frosted-blur fallback from the script itself.
let scriptPromise: Promise<void> | null = null;

function loadLiquidGlass(): Promise<void> {
  const w = window as any;
  if (w.liquidGlass) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/liquid-glass.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("liquid-glass.js failed to load"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export function useLiquidGlass(ref: RefObject<HTMLElement | null>, options: Record<string, unknown> = {}) {
  const optionsKey = JSON.stringify(options);

  useEffect(() => {
    let glass: { destroy?: () => void } | null = null;
    let cancelled = false;

    loadLiquidGlass()
      .then(() => {
        const w = window as any;
        if (cancelled || !ref.current || typeof w.liquidGlass !== "function") return;
        glass = w.liquidGlass(ref.current, { scale: -60, chroma: 2, blur: 2, border: 0.1, ...JSON.parse(optionsKey) });
      })
      .catch(() => {
        /* keep the plain frosted CSS look */
      });

    return () => {
      cancelled = true;
      glass?.destroy?.();
    };
  }, [ref, optionsKey]);
}
