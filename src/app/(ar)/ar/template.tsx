import { ViewTransition } from "react";

/**
 * Moving to another part of the shop cross-fades the page under the fixed
 * header. A template remounts only when the first part of the
 * path changes (/ar/shop → /ar/account), so switching account tabs, filtering
 * the shop, submitting a form or refreshing data never replays it — those
 * update in place. Timing, and the phone opt-out, are under "Page
 * transitions" in globals.css.
 */
export default function ArabicTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">{children}</main>
    </ViewTransition>
  );
}
