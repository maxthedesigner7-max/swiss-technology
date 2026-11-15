/**
 * A short, human description of a browser from its user-agent string, for
 * the "Where you're signed in" list: "Chrome · Windows", "Safari · iPhone".
 * Deliberately simple — it only has to be recognisable, not exact.
 */

export type DeviceKind = "phone" | "tablet" | "computer";

export type DescribedAgent = { browser: string | null; os: string | null; kind: DeviceKind };

const BROWSERS: [RegExp, string][] = [
  [/SamsungBrowser\//, "Samsung Internet"],
  [/EdgA?\/|Edg\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/CriOS\/|Chrome\//, "Chrome"],
  [/Safari\//, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/Mac OS X|Macintosh/, "Mac"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];

export function describeUserAgent(ua: string | null | undefined): DescribedAgent {
  const agent = ua ?? "";
  const browser = BROWSERS.find(([pattern]) => pattern.test(agent))?.[1] ?? null;
  const os = SYSTEMS.find(([pattern]) => pattern.test(agent))?.[1] ?? null;
  const kind: DeviceKind = /iPad|Tablet/.test(agent) || (/Android/.test(agent) && !/Mobile/.test(agent))
    ? "tablet"
    : /iPhone|Mobile|Android/.test(agent)
      ? "phone"
      : "computer";
  return { browser, os, kind };
}
