/**
 * The banner's anonymous view and click counts (Admin → Banners). Nothing
 * personal is kept: a count per day, slide and kind of device.
 */

/** "banner:<id>" for a campaign, "product:<slug>" for a device. */
export const HERO_KEY_RE = /^(banner|product):[A-Za-z0-9_-]{1,120}$/;

export type HeroEvent = { key: string; e: "v" | "c" };

/** At most `limit` well-formed events from whatever a browser sent. */
export function sanitizeHeroEvents(raw: unknown, limit = 12): HeroEvent[] {
  if (!raw || typeof raw !== "object") return [];
  const list = (raw as { events?: unknown }).events;
  if (!Array.isArray(list)) return [];
  const events: HeroEvent[] = [];
  for (const entry of list) {
    if (events.length >= limit) break;
    if (!entry || typeof entry !== "object") continue;
    const { key, e } = entry as { key?: unknown; e?: unknown };
    if (typeof key !== "string" || !HERO_KEY_RE.test(key)) continue;
    if (e !== "v" && e !== "c") continue;
    events.push({ key, e });
  }
  return events;
}

/** The day a count belongs to, in UAE time ("2026-11-19"). */
export function uaeDay(now: Date = new Date()): string {
  return new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** Browser side: sends events without holding anything up. Fails quietly. */
export function sendHeroEvents(events: HeroEvent[]): void {
  if (events.length === 0 || typeof navigator === "undefined") return;
  const body = JSON.stringify({ events: events.slice(0, 12) });
  try {
    if (navigator.sendBeacon?.("/api/hero", body)) return;
    void fetch("/api/hero", { method: "POST", body, keepalive: true, headers: { "content-type": "text/plain" } }).catch(() => undefined);
  } catch {
    /* counting must never get in the way */
  }
}
