"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const KEY = "swt_cart";
const EVENT = "swt:cart";
const MAX_QTY = 10;

export type CartLine = { slug: string; qty: number };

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

function parse(raw: string): CartLine[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Map<string, number>();
    for (const item of parsed) {
      if (!item || typeof item.slug !== "string" || !item.slug) continue;
      const qty = Number(item.qty);
      if (!Number.isFinite(qty) || qty < 1) continue;
      seen.set(item.slug, Math.min(MAX_QTY, (seen.get(item.slug) ?? 0) + Math.floor(qty)));
    }
    return [...seen].map(([slug, qty]) => ({ slug, qty }));
  } catch {
    return [];
  }
}

function read(): CartLine[] {
  return parse(getSnapshot());
}

function write(lines: CartLine[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* storage unavailable */
  }
}

function normalizeQty(qty: number): number {
  return Math.max(1, Math.min(MAX_QTY, Math.floor(qty)));
}

/**
 * Puts a device in the cart (or adds to its quantity). For buttons that only
 * add, such as the cards' quick add: unlike `useCart`, it doesn't subscribe the
 * component to the cart, so a page of cards doesn't re-read it once per card.
 */
export function addToCart(slug: string, qty = 1) {
  const current = read();
  const existing = current.find((line) => line.slug === slug);
  if (existing) {
    write(current.map((line) => (line.slug === slug ? { ...line, qty: normalizeQty(line.qty + qty) } : line)));
  } else {
    write([...current, { slug, qty: normalizeQty(qty) }]);
  }
}

function subscribeNever() {
  return () => {};
}
const clientReady = () => true;
const serverReady = () => false;

export function useCart() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const lines = useMemo(() => parse(raw), [raw]);
  const ready = useSyncExternalStore(subscribeNever, clientReady, serverReady);

  const add = useCallback((slug: string, qty = 1) => addToCart(slug, qty), []);

  const setQty = useCallback((slug: string, qty: number) => {
    if (qty < 1) {
      write(read().filter((line) => line.slug !== slug));
      return;
    }
    write(read().map((line) => (line.slug === slug ? { ...line, qty: normalizeQty(qty) } : line)));
  }, []);

  const remove = useCallback((slug: string) => {
    write(read().filter((line) => line.slug !== slug));
  }, []);

  const clear = useCallback(() => write([]), []);

  const count = lines.reduce((sum, line) => sum + line.qty, 0);

  return {
    lines,
    count,
    ready,
    add,
    setQty,
    remove,
    clear,
    qtyOf: (slug: string) => lines.find((line) => line.slug === slug)?.qty ?? 0,
  };
}
