"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const NAV_START_EVENT = "siapcpns:nav-start";

/** Trigger the top loading bar before programmatic router.push() calls. */
export function startTopLoader() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NAV_START_EVENT));
  }
}

function TopLoadingBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (trickleRef.current) clearInterval(trickleRef.current);
    if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    trickleRef.current = null;
    doneTimerRef.current = null;
    safetyTimerRef.current = null;
  }, []);

  const finish = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimers();
    setProgress(100);
    doneTimerRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 240);
  }, [clearTimers]);

  const start = useCallback(() => {
    clearTimers();
    activeRef.current = true;
    setVisible(true);
    setProgress(16);

    trickleRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const step = prev < 45 ? 10 : prev < 70 ? 5 : 2;
        return Math.min(90, prev + step);
      });
    }, 180);

    // Guard against stuck bar if a navigation is aborted or errors out
    safetyTimerRef.current = setTimeout(() => finish(), 10_000);
  }, [clearTimers, finish]);

  // Complete whenever Next.js commits the new route or query params
  useEffect(() => {
    finish();
  }, [routeKey, finish]);

  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:")) {
        return;
      }

      let dest: URL;
      try {
        dest = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (dest.origin !== window.location.origin) return;
      const currentUrl = window.location.pathname + window.location.search;
      const nextUrl = dest.pathname + dest.search;
      if (currentUrl === nextUrl) return;

      start();
    }

    function handleCustomStart() {
      start();
    }

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener(NAV_START_EVENT, handleCustomStart);
    window.addEventListener("popstate", handleCustomStart);

    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener(NAV_START_EVENT, handleCustomStart);
      window.removeEventListener("popstate", handleCustomStart);
      clearTimers();
    };
  }, [start, clearTimers]);

  if (!visible && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 z-[100] h-[3px] pointer-events-none transition-opacity duration-200 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="h-full bg-pine transition-[width] duration-200 ease-out shadow-[0_0_10px_rgba(22,91,69,0.65)]"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function TopLoadingBar() {
  return (
    <Suspense fallback={null}>
      <TopLoadingBarInner />
    </Suspense>
  );
}
