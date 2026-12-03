"use client";
import { useEffect, useRef, useState } from "react";
import { StaticSculpture } from "./StaticSculpture";

const SLOW_KEY = "mvrx-sculpture-slow";

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Home page centrepiece. Shows the static artwork first, then loads the 3D scene after the
 * dashboard has rendered, only on desktop with a fine pointer, motion allowed and WebGL available.
 */
export function Sculpture() {
  const host = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"static" | "loading" | "3d">("static");

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 1024px) and (pointer: fine)");
    let dispose: (() => void) | null = null;
    let cancelled = false;
    let idle: number | undefined;

    const stop = () => {
      dispose?.();
      dispose = null;
      setMode("static");
    };
    const start = () => {
      if (dispose || cancelled || !host.current) return;
      if (reduce.matches || !desktop.matches || !webglAvailable()) return;
      if (sessionStorage.getItem(SLOW_KEY)) return;
      setMode("loading");
      import("./scene")
        .then(({ mountSculpture }) => {
          if (cancelled || !host.current || reduce.matches || !desktop.matches) return setMode("static");
          dispose = mountSculpture(host.current, {
            onReady: () => !cancelled && setMode("3d"),
            onSlow: () => {
              sessionStorage.setItem(SLOW_KEY, "1");
              stop();
            },
          });
        })
        .catch(() => setMode("static"));
    };
    const schedule = () => {
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) idle = ric(start, { timeout: 1500 });
      else idle = window.setTimeout(start, 400);
    };
    const onChange = () => (reduce.matches || !desktop.matches ? stop() : schedule());

    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    reduce.addEventListener("change", onChange);
    desktop.addEventListener("change", onChange);
    return () => {
      cancelled = true;
      if (idle) window.clearTimeout(idle);
      window.removeEventListener("load", schedule);
      reduce.removeEventListener("change", onChange);
      desktop.removeEventListener("change", onChange);
      dispose?.();
    };
  }, []);

  return (
    <div className="relative aspect-square w-full" data-sculpture-mode={mode} aria-hidden>
      <div className={`absolute inset-0 transition-opacity duration-700 ${mode === "3d" ? "opacity-0" : "opacity-100"}`}>
        <StaticSculpture />
      </div>
      <div ref={host} className={`absolute inset-0 transition-opacity duration-700 ${mode === "3d" ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}
