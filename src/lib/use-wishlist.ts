"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useAccount } from "@/components/account/account-provider";
import { clearWishlist, setWishlistItem } from "@/lib/actions/account";

const KEY = "swt_wishlist";
const EVENT = "swt:wishlist";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// The raw string is a stable snapshot; parsing happens in a memo below.
function getSnapshot(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot(): string {
  return "[]";
}

function parse(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function read(): string[] {
  return parse(getSnapshot());
}

/** The wishlist saved in this browser (used by the account sync). */
export function readWishlist(): string[] {
  return read();
}

/** Replaces this browser's wishlist, e.g. with the signed-in account's list. */
export function replaceWishlist(slugs: string[]) {
  write(slugs);
}

function write(slugs: string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(slugs));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* storage unavailable */
  }
}

// True on the client once hydration has completed, false on the server.
function subscribeNever() {
  return () => {};
}
const clientReady = () => true;
const serverReady = () => false;

export function useWishlist() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const slugs = useMemo(() => parse(raw), [raw]);
  const ready = useSyncExternalStore(subscribeNever, clientReady, serverReady);

  // Signed in, every change is also saved to the account (the browser copy
  // updates first, so the heart reacts instantly).
  const accountId = useAccount()?.id ?? null;

  const toggle = useCallback((slug: string) => {
    const current = read();
    const saved = !current.includes(slug);
    write(saved ? [...current, slug] : current.filter((s) => s !== slug));
    if (accountId) setWishlistItem(slug, saved).catch(() => undefined);
  }, [accountId]);

  const remove = useCallback((slug: string) => {
    write(read().filter((s) => s !== slug));
    if (accountId) setWishlistItem(slug, false).catch(() => undefined);
  }, [accountId]);

  const clear = useCallback(() => {
    write([]);
    if (accountId) clearWishlist().catch(() => undefined);
  }, [accountId]);

  return {
    slugs,
    count: slugs.length,
    ready,
    toggle,
    remove,
    clear,
    has: (slug: string) => slugs.includes(slug),
  };
}
