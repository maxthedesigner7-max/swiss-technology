/**
 * Computer specs (processor, RAM, graphics, screen): how they are grouped for
 * the shop filters and shortened for product cards. Staff type them freely,
 * so the helpers recognise the common ways of writing each one.
 */

type WithSpecs = {
  processor: string | null;
  ram: string | null;
  storage: string | null;
};

/**
 * The processor family a shopper filters by:
 * "Intel Core i7-1165G7" → "Core i7", "AMD Ryzen 5 5600H" → "Ryzen 5",
 * "Apple M3 Pro" → "Apple M3 Pro", "Core Ultra 7 155H" → "Core Ultra 7".
 * Anything unrecognised is kept as typed (trimmed).
 */
export function processorFamily(processor: string | null | undefined): string | null {
  const value = processor?.replace(/\s+/g, " ").trim();
  if (!value) return null;

  // Apple silicon: "Apple M3 Pro" or just "M2" (not Intel's "Core m3").
  const apple = value.match(/\bM([1-9])(?:\s*(Pro|Max|Ultra))?\b/i);
  if (apple && (/apple/i.test(value) || /^M[1-9]\b/.test(value))) {
    return `Apple M${apple[1]}${apple[2] ? ` ${apple[2][0].toUpperCase()}${apple[2].slice(1).toLowerCase()}` : ""}`;
  }
  const ultra = value.match(/core\s*ultra\s*([3579])/i);
  if (ultra) return `Core Ultra ${ultra[1]}`;
  const core = value.match(/(?:core\s*)?\bi([3579])(?:[-\s]|\b)/i);
  if (core && /intel|core|\bi[3579]\b|\bi[3579]-/i.test(value)) return `Core i${core[1]}`;
  const ryzen = value.match(/ryzen\s*(?:ai\s*)?([3579])/i);
  if (ryzen) return `Ryzen ${ryzen[1]}`;
  if (/celeron/i.test(value)) return "Celeron";
  if (/pentium/i.test(value)) return "Pentium";
  if (/snapdragon/i.test(value)) return "Snapdragon";
  if (/xeon/i.test(value)) return "Xeon";
  return value.length > 40 ? `${value.slice(0, 40)}…` : value;
}

/** "16 GB DDR4" → "16GB"; the key the RAM filter uses. */
export function ramKey(ram: string | null | undefined): string | null {
  const match = ram?.replace(/\s+/g, "").toUpperCase().match(/(\d+)(GB|TB)/);
  return match ? `${Number(match[1])}${match[2]}` : null;
}

/** Sort order for RAM sizes (8GB before 16GB before 1TB). */
export function ramSize(key: string): number {
  const match = key.match(/^(\d+)(GB|TB)$/);
  if (!match) return Number.MAX_SAFE_INTEGER;
  return Number(match[1]) * (match[2] === "TB" ? 1024 : 1);
}

/** True when the product has any computer spec, i.e. it's a PC-type listing. */
export function hasComputerSpecs(product: { processor: string | null; ram: string | null; graphics?: string | null; screen?: string | null }): boolean {
  return Boolean(product.processor || product.ram || product.graphics || product.screen);
}

/** The short spec line on product cards, e.g. "Core i7 · 16GB RAM · 512GB". */
export function cardSpecLine(product: WithSpecs, ramLabel: string): string | null {
  const parts = [
    processorFamily(product.processor),
    product.ram ? `${ramKey(product.ram) ?? product.ram} ${ramLabel}` : null,
    product.storage,
  ].filter((part): part is string => Boolean(part));
  return product.processor || product.ram ? parts.join(" · ") : null;
}
