/*
 * The shop's weekly opening hours in UAE time, for the "Open now" label.
 * Keep in step with SITE.hours in ./site.ts, which is the wording customers read.
 */

type Hours = { open: string; close: string };

/** By day of the week, Sunday = 0 … Saturday = 6. Also feeds the store's structured data for Google. */
export const WEEK: Record<number, Hours> = {
  0: { open: "10:00", close: "21:00" },
  1: { open: "10:00", close: "21:00" },
  2: { open: "10:00", close: "21:00" },
  3: { open: "10:00", close: "21:00" },
  4: { open: "10:00", close: "21:00" },
  5: { open: "14:00", close: "21:00" },
  6: { open: "10:00", close: "21:00" },
};

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type StoreStatus =
  | { open: true; until: string }
  | { open: false; opens: string; tomorrow: boolean };

function minutes(time: string): number {
  const [hours, mins] = time.split(":").map(Number);
  return hours * 60 + mins;
}

/** Whether the shop is open at `now` (UAE time), and until when, or when it next opens. */
export function storeStatus(now: Date = new Date()): StoreStatus {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dubai",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === type)?.value ?? "";
  const day = Math.max(0, DAYS.indexOf(part("weekday")));
  const current = Number(part("hour")) * 60 + Number(part("minute"));
  const today = WEEK[day];

  if (current >= minutes(today.open) && current < minutes(today.close)) return { open: true, until: today.close };
  if (current < minutes(today.open)) return { open: false, opens: today.open, tomorrow: false };
  return { open: false, opens: WEEK[(day + 1) % 7].open, tomorrow: true };
}
