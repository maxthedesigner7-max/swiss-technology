"use client";

import { useEffect, useRef } from "react";
import { STAMP_FIELD, TRAP_FIELD } from "@/lib/bot-check";

/**
 * The two hidden fields behind the bots check (see src/lib/bot-check.ts). Put
 * it inside a public form. The visible-looking field is moved off screen and
 * hidden from screen readers and the keyboard, so only a script ever fills it.
 */
export function BotTrap() {
  const stamp = useRef<HTMLInputElement>(null);
  // Written straight to the field once the page is interactive, so the server-rendered HTML and the first client render match.
  useEffect(() => {
    if (stamp.current) stamp.current.value = String(Date.now());
  }, []);

  return (
    <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}>
      <label>
        Leave this field empty
        <input type="text" name={TRAP_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
      <input ref={stamp} type="hidden" name={STAMP_FIELD} defaultValue="" />
    </div>
  );
}
