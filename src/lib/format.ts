export function formatAED(price: number): string {
  return `AED ${price.toLocaleString("en-AE")}`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function parseJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * A period-over-period change: "▲ 12%", "▼ 4%", or "▲ 8.6×" once growth
 * passes 3× — against a near-empty previous period a four-digit percentage
 * reads as noise.
 */
export function formatDelta(value: number): string {
  const arrow = value > 0 ? "▲" : value < 0 ? "▼" : "•";
  if (value >= 200) {
    const multiple = (100 + value) / 100;
    return `${arrow} ${multiple < 10 ? multiple.toFixed(1) : Math.round(multiple)}×`;
  }
  return `${arrow} ${Math.abs(value)}%`;
}

/**
 * Keeps a phone number or an order reference reading left to right inside an
 * Arabic sentence. Without it the groups of a number such as +971 56 789 4691
 * come out in reverse. Wraps the text in Unicode left-to-right isolates, which
 * are invisible and harmless in English text, HTML, email and WhatsApp.
 */
export function ltr(text: string): string {
  return `${String.fromCharCode(0x2066)}${text}${String.fromCharCode(0x2069)}`;
}
