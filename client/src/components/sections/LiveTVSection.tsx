"use client";

import { X, Tv, Maximize2, Minimize2, Play, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const SRC =
  "https://www.youtube.com/embed/live_stream?channel=UCf8w5m0YsRa8MHQ5bwSGmbw&autoplay=1&mute=1&playsinline=1&enablejsapi=1";

type Corner = "br" | "bl" | "tr" | "tl";

const CORNER: Record<Corner, string> = {
  br: "right-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:right-6 md:bottom-6",
  bl: "left-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] md:left-6 md:bottom-6",
  tr: "right-4 top-[calc(4.5rem+var(--bar))] md:right-6 md:top-[calc(5rem+var(--bar))]",
  tl: "left-4 top-[calc(4.5rem+var(--bar))] md:left-6 md:top-[calc(5rem+var(--bar))]",
};

const SWIFT = "cubic-bezier(0.32, 0.72, 0, 1)";
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const spring = () => getComputedStyle(document.documentElement).getPropertyValue("--spring").trim() || SWIFT;

/** The transform that makes box `to` look as if it were at box `from` */
const morph = (from: DOMRect, to: DOMRect) =>
  `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;

/*
  Live TV. On computers it sits in the right column; scroll down and it glides into the corner. On phones it grows out of the red
  TV button once the reader scrolls down.

  Mini player:  drag it to any corner, flick it down or off the side to close, tap to expand, pinch to resize.
  Expanded:     swipe down to shrink it again.

  It is one element that changes place with CSS, so the broadcast never restarts, and only transform/opacity are animated.
*/
export default function LiveTVSection() {
  const [isFloating, setIsFloating] = useState(false);
  const [isDismissed, setIsDismissed] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [corner, setCorner] = useState<Corner>("br");
  const [isBig, setIsBig] = useState(false);

  const slot = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLButtonElement>(null);
  const tint = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const iframe = useRef<HTMLIFrameElement>(null);

  const from = useRef<{ box: DOMRect; how: "swift" | "spring" | "bubble" } | null>(null);
  const closedByReader = useRef(false);
  const leaving = useRef(false);

  const place = isExpanded ? "expanded" : isFloating ? "mini" : "inline";
  const hidden = place === "mini" && isDismissed;

  /* ---------- moving between places ---------- */

  const remember = useCallback((how: "swift" | "spring" = "swift") => {
    const el = card.current;
    from.current = el && !el.inert ? { box: el.getBoundingClientRect(), how } : null;
  }, []);

  // The button is scaled down while the player is open, so take its centre and its real size
  const bubbleBox = () => {
    const r = bubble.current!.getBoundingClientRect();
    return new DOMRect(r.left + r.width / 2 - 24, r.top + r.height / 2 - 24, 48, 48);
  };

  const glide = useCallback(() => {
    const el = card.current;
    const start = from.current;
    from.current = null;
    if (!el) return;
    el.getAnimations().forEach((a) => a.cancel());
    el.style.transform = "";
    if (!start || !start.box.width || calm()) return;
    const to = el.getBoundingClientRect();
    if (!to.width) return;
    const opening = start.how === "bubble";
    el.animate(
      [
        { transformOrigin: "0 0", transform: morph(start.box, to), ...(opening && { borderRadius: "50%" }) },
        ...(opening ? [{ borderRadius: "24px", offset: 0.35 }] : []),
        { transformOrigin: "0 0", transform: "none" },
      ],
      { duration: start.how === "swift" ? 620 : 760, easing: start.how === "swift" ? SWIFT : spring() }
    );
    // The red of the button melts into the picture
    if (opening) tint.current?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }], { duration: 480, easing: "ease-out" });
  }, []);

  useLayoutEffect(() => {
    if (!hidden) glide();
  }, [place, corner, isBig, hidden, glide]);

  const open = useCallback(() => {
    if (bubble.current) from.current = { box: bubbleBox(), how: "bubble" };
    setIsDismissed(false);
  }, []);

  // Leaves towards `to` (a box), then hides. Used by the close button, a flick, and going back to the top on phones.
  const leave = useCallback(async (to: DOMRect, fade: number, stop: boolean) => {
    const el = card.current;
    if (!el || leaving.current) return;
    leaving.current = true;
    let run: Animation | undefined;
    if (!calm()) {
      const now = el.getBoundingClientRect();
      const inline = el.style.transform;
      el.style.transform = "";
      el.getAnimations().forEach((a) => a.cancel());
      const base = el.getBoundingClientRect();
      el.style.transform = inline;
      run = el.animate(
        [
          { transformOrigin: "0 0", transform: morph(now, base), opacity: 1 },
          { transformOrigin: "0 0", transform: morph(to, base), opacity: fade },
        ],
        { duration: 280, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" }
      );
      await run.finished.catch(() => {});
    }
    flushSync(() => {
      setIsExpanded(false);
      setIsDismissed(true);
      if (stop) setIsPlaying(false);
    });
    el.style.transform = "";
    run?.cancel();
    leaving.current = false;
  }, []);

  const close = () => {
    closedByReader.current = true;
    leave(bubbleBox(), 0.3, true);
  };

  const expand = useCallback(
    (on: boolean) => {
      remember();
      setIsExpanded(on);
    },
    [remember]
  );

  const play = () => {
    setIsMuted(true); // browsers only allow a muted start
    setIsPlaying(true);
  };

  const toggleMute = () => {
    iframe.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: isMuted ? "unMute" : "mute", args: [] }), "*");
    setIsMuted(!isMuted);
  };

  /* ---------- when it appears ---------- */

  // Leave for the corner while about a third of the card is still showing, so the reader sees it go
  useEffect(() => {
    const el = slot.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const away = entry.intersectionRatio < 0.35 && entry.boundingClientRect.top < 0;
        remember();
        setIsFloating(away || el.offsetHeight === 0);
      },
      { threshold: [0, 0.35] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [remember]);

  // Phones: opens when scrolling down, tucks away at the top. Once closed by the reader, it stays closed.
  useEffect(() => {
    if (window.innerWidth >= 1024) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const showing = card.current && !card.current.inert;
      if (!closedByReader.current && !leaving.current) {
        if (y > 260 && y > last && !showing) open();
        else if (y < 80 && y < last && showing && !isPlaying && !isExpanded) leave(bubbleBox(), 0.3, false);
      }
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isPlaying, isExpanded, open, leave]);

  // On computers it starts by itself (muted), once the page has finished loading. YouTube is ~1 MB, so it waits its turn;
  // phones and data-saver readers press play instead.
  useEffect(() => {
    if (window.innerWidth < 1024) return;
    setIsDismissed(false);
    if ((navigator as any).connection?.saveData) return;
    let timer: ReturnType<typeof setTimeout>;
    const start = () => (timer = setTimeout(() => setIsPlaying(true), 1200));
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", start);
    };
  }, []);

  useEffect(() => {
    if (!isExpanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && expand(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isExpanded, expand]);

  // Lets the Flash read and back-to-top buttons step aside when the player is parked on their side
  useEffect(() => {
    const root = document.documentElement;
    if (place === "mini" && !hidden) root.dataset.tvCorner = corner;
    else delete root.dataset.tvCorner;
    return () => {
      delete root.dataset.tvCorner;
    };
  }, [place, hidden, corner]);

  // At the very top of the page the ticker and section bar are showing: an upper corner starts below them.
  // They scroll away with the page, and the player moves up with them.
  const [drop, setDrop] = useState(0);
  useEffect(() => {
    if (place !== "mini" || hidden || corner[0] !== "t") return setDrop(0);
    const measure = () => {
      const bar = document.querySelector("[data-section-bar]");
      const pinned = parseFloat(getComputedStyle(document.body).getPropertyValue("--bar")) || 0;
      const base = (window.innerWidth >= 768 ? 80 : 72) + pinned;
      setDrop(bar ? Math.max(0, Math.round(bar.getBoundingClientRect().bottom + 12 - base)) : 0);
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    return () => window.removeEventListener("scroll", measure);
  }, [place, hidden, corner]);

  /* ---------- gestures ---------- */

  const g = useRef({ pts: new Map<number, { x: number; y: number }>(), x0: 0, y0: 0, dx: 0, dy: 0, vx: 0, vy: 0, x: 0, y: 0, t: 0, moved: false, pinch0: 0, pinch: 1 });

  const settle = (how: "swift" | "spring" = "spring") => {
    remember(how);
    glide();
    if (backdrop.current) backdrop.current.style.opacity = "";
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (place === "inline" || e.button > 0 || leaving.current || (e.target as HTMLElement).closest("[data-nodrag]")) return;
    const s = g.current;
    if (e.isPrimary) s.pts.clear(); // a first finger always starts a fresh gesture
    s.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (s.pts.size === 1) Object.assign(s, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, dx: 0, dy: 0, vx: 0, vy: 0, t: e.timeStamp, moved: false, pinch0: 0, pinch: 1 });
    else if (s.pts.size === 2 && place === "mini") {
      const [a, b] = [...s.pts.values()];
      s.pinch0 = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      s.moved = true;
      s.pts.forEach((_, id) => card.current?.setPointerCapture(id));
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const s = g.current;
    const el = card.current;
    if (!s.pts.has(e.pointerId) || !el) return;
    s.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (s.pinch0 && s.pts.size === 2) {
      const [a, b] = [...s.pts.values()];
      s.pinch = Math.min(2, Math.max(0.6, Math.hypot(a.x - b.x, a.y - b.y) / s.pinch0));
      el.style.transform = `scale(${s.pinch})`;
      return;
    }
    if (s.pinch0) return;

    const dt = Math.max(1, e.timeStamp - s.t);
    s.vx = 0.7 * ((e.clientX - s.x) / dt) + 0.3 * s.vx;
    s.vy = 0.7 * ((e.clientY - s.y) / dt) + 0.3 * s.vy;
    Object.assign(s, { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: e.clientX - s.x0, dy: e.clientY - s.y0 });

    if (!s.moved) {
      if (Math.hypot(s.dx, s.dy) < 7) return;
      s.moved = true;
      el.setPointerCapture(e.pointerId);
      el.getAnimations().forEach((a) => a.cancel());
    }
    if (place === "expanded") {
      const down = Math.max(0, s.dy);
      const k = Math.min(1, down / window.innerHeight);
      el.style.transform = `translate3d(${s.dx * 0.25}px, ${down}px, 0) scale(${1 - k * 0.35})`;
      if (backdrop.current) backdrop.current.style.opacity = String(1 - k);
    } else {
      el.style.transform = `translate3d(${s.dx}px, ${s.dy}px, 0)`;
    }
  };

  // After a pinch over a video, some browsers send the next tap without its click. If none arrives, press the button ourselves.
  const lastClick = useRef(0);
  const ensureClick = (e: PointerEvent) => {
    const button = (e.target as HTMLElement).closest("button");
    if (!button || e.type !== "pointerup" || e.pointerType !== "touch") return;
    const before = lastClick.current;
    setTimeout(() => {
      if (lastClick.current === before && button.isConnected) button.click();
    }, 90);
  };

  const onPointerUp = (e: PointerEvent) => {
    const s = g.current;
    if (place !== "inline" && !s.moved && card.current?.contains(e.target as Node)) ensureClick(e);
    if (!s.pts.delete(e.pointerId) || !s.moved) return;
    const el = card.current!;
    // Ignore only the click this very drag may produce; the next tap must work
    if (s.pts.size === 0) setTimeout(() => (s.moved = false), 60);

    if (s.pinch0) {
      if (s.pts.size > 0) return; // wait for the second finger
      const { pinch } = s;
      s.pinch0 = 0;
      if (pinch > 1.15 && isBig) expand(true);
      else if (pinch > 1.15) (remember("spring"), setIsBig(true));
      else if (pinch < 0.87 && isBig) (remember("spring"), setIsBig(false));
      else settle();
      return;
    }
    if (e.type === "pointercancel") return settle();
    if (e.timeStamp - s.t > 90) s.vx = s.vy = 0; // held still before letting go: not a flick

    if (place === "expanded") {
      if (s.dy > 120 || s.vy > 0.55) {
        expand(false);
        if (backdrop.current) backdrop.current.style.opacity = "";
      } else settle("swift");
      return;
    }

    // Where the player would come to rest if it kept its speed
    const box = el.getBoundingClientRect();
    const cx = box.left + box.width / 2 + s.vx * 190;
    const cy = box.top + box.height / 2 + s.vy * 190;
    const W = window.innerWidth;
    const H = window.innerHeight;
    // Close only when it is thrown off the edge it was already parked at (or dragged right over an edge);
    // thrown across the screen, it flies to the corner on that side instead
    const midX = box.left + box.width / 2;
    const midY = box.top + box.height / 2;
    const sideways = Math.abs(s.vx) > Math.abs(s.vy);
    const offLeft = midX < 24 || (cx < 0 && corner[1] === "l" && sideways);
    const offRight = midX > W - 24 || (cx > W && corner[1] === "r" && sideways);
    const offBottom = midY > H - 60 || (cy > H - 30 && corner[0] === "b");
    if (offLeft || offRight || offBottom) {
      closedByReader.current = true;
      const x = offLeft ? -box.width - 40 : offRight ? W + 40 : box.left + s.vx * 120;
      const y = offLeft || offRight ? box.top + s.vy * 120 : H + 40;
      leave(new DOMRect(x, y, box.width, box.height), 0.6, true);
      return;
    }
    const next = `${cy < H / 2 ? "t" : "b"}${cx < W / 2 ? "l" : "r"}` as Corner;
    if (next === corner) settle();
    else {
      remember("spring");
      setCorner(next);
    }
  };

  // Follow the pointer on the whole window: a quick mouse can leave the small player before the drag has begun
  const live = useRef({ move: onPointerMove, up: onPointerUp });
  useEffect(() => {
    live.current = { move: onPointerMove, up: onPointerUp };
  });
  useEffect(() => {
    const move = (e: PointerEvent) => live.current.move(e);
    const up = (e: PointerEvent) => live.current.up(e);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  // A drag must not count as a tap on whatever was under the finger
  const swallowClick = (e: React.MouseEvent) => {
    lastClick.current++;
    if (!g.current.moved) return;
    g.current.moved = false;
    e.preventDefault();
    e.stopPropagation();
  };

  // The same moves from the keyboard
  const onMiniKey = (e: React.KeyboardEvent) => {
    const [v, h] = corner;
    const next = { ArrowUp: `t${h}`, ArrowDown: `b${h}`, ArrowLeft: `${v}l`, ArrowRight: `${v}r` }[e.key] as Corner | undefined;
    if (!next) return;
    e.preventDefault();
    if (next === corner) return;
    remember("spring");
    setCorner(next);
  };

  /* ---------- view ---------- */

  const round = "flex items-center justify-center rounded-full text-white transition-[background-color,scale] duration-200 active:scale-90";
  const miniBtn = `${round} h-9 w-9 bg-black/65 hover:bg-black/80`;
  const bigBtn = `${round} h-11 w-11 bg-white/15 hover:bg-white/25`;
  const muteIcon = isMuted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />;

  const liveDot = (
    <span className="relative flex h-2 w-2">
      <span className="absolute inline-flex h-full w-full rounded-full bg-brand opacity-75 motion-safe:animate-ping" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
    </span>
  );

  return (
    <div className="relative w-full lg:mb-6">
      {/* Holds the card's place in the column, so nothing on the page moves when it floats */}
      <div ref={slot} className="hidden lg:block">
        <div className="h-12" />
        <div className="aspect-video" />
      </div>

      <div
        ref={backdrop}
        onClick={() => expand(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-[999] touch-none bg-black transition-opacity md:bg-black/75 ${isExpanded ? "opacity-100 duration-300" : "pointer-events-none opacity-0 duration-200"}`}
      />

      <div
        ref={card}
        data-tv={place}
        role={isExpanded ? "dialog" : undefined}
        aria-modal={isExpanded || undefined}
        aria-label="Live TV"
        inert={hidden}
        style={{ translate: drop ? `0 ${drop}px` : undefined, transition: place === "mini" ? "translate 0.45s cubic-bezier(0.32, 0.72, 0, 1)" : undefined }}
        onPointerDown={onPointerDown}
        onClickCapture={swallowClick}
        className={`flex flex-col overflow-hidden ${
          place === "expanded"
            ? "fixed inset-0 z-[1000] touch-none bg-black md:inset-auto md:left-1/2 md:top-1/2 md:w-[min(1200px,90vw,calc((100dvh-8rem)*16/9))] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl"
            : place === "mini"
            ? `float-shadow fixed z-[75] cursor-grab touch-none select-none rounded-2xl bg-black active:cursor-grabbing ${CORNER[corner]} ${isBig ? "w-[min(320px,calc(100vw-2rem))] md:w-[440px]" : "w-56 md:w-80"} ${hidden ? "opacity-0" : ""}`
            : "absolute inset-0 z-[75] rounded-2xl border border-line bg-tile"
        }`}
      >
        {place === "expanded" ? (
          <div className="relative flex shrink-0 items-center gap-2 px-4 pb-2 pt-[calc(1.25rem+env(safe-area-inset-top))] text-white md:pt-3">
            <span className="absolute left-1/2 top-[calc(0.5rem+env(safe-area-inset-top))] h-1 w-10 -translate-x-1/2 rounded-full bg-white/35 md:hidden" aria-hidden="true" />
            <h2 className="mr-auto flex items-center gap-2.5 text-[17px] font-semibold">{liveDot} Live TV</h2>
            {isPlaying && (
              <button type="button" data-nodrag onClick={toggleMute} className={bigBtn} aria-label={isMuted ? "Turn sound on" : "Turn sound off"}>{muteIcon}</button>
            )}
            <button type="button" data-nodrag onClick={() => expand(false)} className={bigBtn} aria-label="Make Live TV smaller"><Minimize2 className="h-[18px] w-[18px]" /></button>
            <button type="button" data-nodrag onClick={close} className={bigBtn} aria-label="Close Live TV"><X className="h-5 w-5" /></button>
          </div>
        ) : place === "inline" ? (
          <div className="flex h-12 shrink-0 items-center justify-between px-3">
            <h2 className="flex items-center gap-2 text-xl font-bold text-fg">{liveDot} Live TV</h2>
            <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[12px] font-medium leading-none text-accent">Streaming</span>
          </div>
        ) : null}

        <div className={`relative w-full bg-black ${place === "inline" ? "min-h-0 flex-1" : place === "expanded" ? "aspect-video max-md:my-auto" : "aspect-video"}`}>
          {isPlaying ? (
            <iframe
              ref={iframe}
              className="absolute inset-0 h-full w-full"
              src={SRC}
              title="Live TV"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={play}
              className="group absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(120%_130%_at_50%_0%,#48484a,#111_75%)] text-white"
              aria-label="Play Live TV"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand transition-transform duration-500 ease-glide group-hover:scale-105 group-active:scale-90">
                <Play className="ml-0.5 h-5 w-5 fill-white" />
              </span>
              <span className="text-[13px] font-medium">Watch live</span>
            </button>
          )}

          {place === "mini" && (
            <>
              {/* Catches the gestures: a video from another site keeps every touch to itself */}
              {isPlaying && (
                <button
                  type="button"
                  onClick={() => expand(true)}
                  onKeyDown={onMiniKey}
                  aria-label="Expand Live TV"
                  className="group absolute inset-0 flex cursor-[inherit] items-center justify-center"
                >
                  <span className="flex h-12 w-12 scale-90 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition duration-200 group-hover:scale-100 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Maximize2 className="h-5 w-5" />
                  </span>
                </button>
              )}
              <span className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1.5 text-[12px] font-semibold leading-none text-white">
                {liveDot} Live
              </span>
              <div className="absolute right-2 top-2 flex gap-1.5">
                {isPlaying && (
                  <button type="button" data-nodrag onClick={toggleMute} className={miniBtn} aria-label={isMuted ? "Turn sound on" : "Turn sound off"}>{muteIcon}</button>
                )}
                <button type="button" data-nodrag onClick={close} className={miniBtn} aria-label="Close Live TV"><X className="h-[18px] w-[18px]" /></button>
              </div>
            </>
          )}
        </div>

        {place === "expanded" && (
          <p className="pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-center text-[14px] text-white/60 md:hidden">Swipe down to keep reading while you watch</p>
        )}
        <div ref={tint} className="pointer-events-none absolute inset-0 bg-brand opacity-0" aria-hidden="true" />
      </div>

      {/* The button the mini player grows out of, and goes back into */}
      <button
        ref={bubble}
        type="button"
        onClick={() => {
          closedByReader.current = false;
          open();
          if (!isPlaying) play();
        }}
        inert={!hidden}
        className={`fixed right-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[75] flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-lg active:scale-90 md:bottom-6 md:right-6 ${
          hidden ? "tv-spring opacity-100" : "scale-50 opacity-0"
        }`}
        aria-label="Open Live TV"
      >
        <Tv className="h-5 w-5" />
      </button>
    </div>
  );
}
