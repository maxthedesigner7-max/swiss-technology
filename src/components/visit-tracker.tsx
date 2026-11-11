"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// The first page of a page load is the visit's landing page (unless the
// visitor came from another page of this site); it carries the referrer.
// Later client-side navigations keep the same document.referrer, so they
// mustn't send it again.
let landed = false;
// Effects can run twice for one page (React dev mode, re-mounts): send once.
let lastPath: string | null = null;

function fromThisSite(referrer: string): boolean {
  try {
    return Boolean(referrer) && new URL(referrer).host === window.location.host;
  } catch {
    return false;
  }
}

/** Reports each storefront page view to /api/track (no cookies). */
export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname === lastPath) return;
    lastPath = pathname;
    const landing = !landed && !fromThisSite(document.referrer);
    landed = true;
    let utm: string | null = null;
    try {
      utm = new URLSearchParams(window.location.search).get("utm_source");
    } catch {
      /* ignore */
    }
    const payload = JSON.stringify({
      path: pathname,
      landing,
      referrer: landing ? document.referrer : "",
      utm: landing ? utm : null,
    });
    try {
      const blob = new Blob([payload], { type: "application/json" });
      if (!navigator.sendBeacon?.("/api/track", blob)) {
        void fetch("/api/track", { method: "POST", body: payload, keepalive: true }).catch(() => undefined);
      }
    } catch {
      /* tracking must never break the page */
    }
  }, [pathname]);

  return null;
}
