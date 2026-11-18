"use client";

import { useEffect, useState } from "react";

/**
 * A submit button pinned to the bottom of a phone or tablet screen while the
 * form's own button (`targetId`) is out of sight, so a long form always has its
 * main action one tap away. It slides away as soon as the real button is on
 * screen. Place it inside the <form>: it submits that form.
 */
export function StickySubmit({
  targetId,
  disabled = false,
  children,
}: {
  targetId: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target || typeof IntersectionObserver === "undefined") return;
    // The bottom margin keeps the real button from counting as "visible" while it is still under this bar.
    const observer = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting), { rootMargin: "0px 0px -72px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 shadow-[0_-12px_30px_-18px_rgba(0,0,0,0.35)] backdrop-blur transition-transform duration-300 motion-reduce:transition-none lg:hidden ${
        show ? "translate-y-0" : "translate-y-full"
      }`}
      aria-hidden={!show}
      inert={!show}
    >
      <div className="container-page pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <button type="submit" className="btn-cta w-full" disabled={disabled}>
          {children}
        </button>
      </div>
    </div>
  );
}
