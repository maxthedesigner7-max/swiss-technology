import type { CategoryInfo } from "@/lib/category-list";
import { CATEGORY_EXTRAS, PHRASE_ALIASES, STOP_WORDS, WORD_ALIASES } from "@/lib/search-aliases";

/**
 * The shop's search. Every word a shopper types has to match somewhere on the
 * device, but not all in one field, so "macbook m2" finds "MacBook Air 13″ M2".
 * Arabic and English are both understood: spellings are normalised (أ إ آ → ا,
 * ة → ه, diacritics and Eastern digits removed), Arabic brand and device words
 * are mapped to the English words the catalogue uses, and a single slip in a
 * long word still matches. Results are ranked: a hit in the name beats one in
 * the brand, category or specs, and those beat one in the description.
 *
 * Pure and dependency-free, so it runs in the shop page, the live suggestions
 * and the tests alike.
 */

/** The fields of a device the search reads (a ProductView has them all). */
export type Searchable = {
  name: string;
  brand: string;
  category: string;
  condition: string;
  description: string;
  descriptionAr: string | null;
  features: string[];
  featuresAr: string[];
  color: string | null;
  colorAr: string | null;
  storage: string | null;
  ram: string | null;
  processor: string | null;
  graphics: string | null;
  screen: string | null;
};

export type SearchContext = {
  /** Category names (English and Arabic) so a search for "laptop" finds the MacBooks. */
  categories?: Pick<CategoryInfo, "key" | "name" | "nameAr">[];
};

// Written as escapes: Latin accents, Arabic vowel marks and tatweel.
const COMBINING = /[\u0300-\u036f]/g;
const ARABIC_MARKS = /[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;

/** Lower-case, accent-free text with Arabic spellings and digits made uniform. */
export function normalizeText(input: string): string {
  return input
    .normalize("NFKD")
    .replace(COMBINING, "")
    .replace(ARABIC_MARKS, "")
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660)) // Arabic-Indic digits
    .replace(/[\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0)) // Persian digits
    .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627") // أ إ آ ٱ become ا
    .replace(/[\u0649\u0626\u06cc]/g, "\u064a") // ى ئ ی become ي
    .replace(/\u0624/g, "\u0648") // ؤ becomes و
    .replace(/\u0629/g, "\u0647") // ة becomes ه
    .replace(/\u06a9/g, "\u0643") // ک becomes ك
    .toLowerCase();
}

/** Words and numbers; "12.9" stays one token. */
export function tokenize(normalized: string): string[] {
  return normalized.match(/[\p{L}\p{N}]+(?:\.[\p{N}]+)?/gu) ?? [];
}

type QueryToken = { text: string; alternatives: string[] };
export type ParsedQuery = { raw: string; tokens: QueryToken[] };

function applyPhrases(tokens: string[]): string[] {
  let out = tokens;
  for (const [phrase, replacement] of PHRASE_ALIASES) {
    const next: string[] = [];
    for (let index = 0; index < out.length; ) {
      if (phrase.every((word, offset) => out[index + offset] === word)) {
        next.push(...replacement.split(" "));
        index += phrase.length;
      } else {
        next.push(out[index]);
        index += 1;
      }
    }
    out = next;
  }
  return out;
}

const parsedCache = new Map<string, ParsedQuery>();

/** Splits a typed query into words, each with the alternatives it may stand for. */
export function parseQuery(raw: string): ParsedQuery {
  const cached = parsedCache.get(raw);
  if (cached) return cached;

  const words = applyPhrases(tokenize(normalizeText(raw))).filter((word) => !STOP_WORDS.has(word));
  const tokens = words.map((text) => {
    const alternatives = new Set<string>([text]);
    // "الايفون" is "ايفون" with the article.
    const bare = text.length > 4 && text.startsWith("ال") ? text.slice(2) : null;
    if (bare) alternatives.add(bare);
    for (const word of bare ? [text, bare] : [text]) for (const alias of WORD_ALIASES[word] ?? []) alternatives.add(alias);
    return { text, alternatives: [...alternatives] };
  });

  const parsed = { raw, tokens };
  if (parsedCache.size > 300) parsedCache.clear();
  parsedCache.set(raw, parsed);
  return parsed;
}

type Field = { tokens: string[]; compact: string };

function field(...texts: (string | null | undefined)[]): Field {
  const tokens = tokenize(normalizeText(texts.filter(Boolean).join(" ")));
  return { tokens, compact: tokens.join("") };
}

type Index = { name: Field; brand: Field; category: Field; specs: Field; text: Field; nameText: string };

const indexes = new WeakMap<object, Index>();

function indexOf(product: Searchable, context: SearchContext | undefined): Index {
  const known = indexes.get(product);
  if (known) return known;
  const info = context?.categories?.find((category) => category.key === product.category);
  const index: Index = {
    name: field(product.name),
    brand: field(product.brand),
    category: field(
      product.category.replace(/-/g, " "),
      info?.name,
      info?.nameAr,
      ...(CATEGORY_EXTRAS[product.category] ?? []),
    ),
    specs: field(
      product.storage,
      product.ram,
      product.processor,
      product.graphics,
      product.screen,
      product.color,
      product.colorAr,
      product.condition,
    ),
    text: field(product.description, product.descriptionAr, product.features.join(" "), product.featuresAr.join(" ")),
    nameText: normalizeText(product.name).replace(/[^\p{L}\p{N}.]+/gu, " ").trim(),
  };
  indexes.set(product, index);
  return index;
}

const NUMERIC = /^\d+(?:\.\d+)?$/;
const UNIT_AFTER_NUMBER = /^(\d+(?:\.\d+)?)(?:gb|tb|mm|in|inch|st|nd|rd|th)$/;

/** True when the two words differ by at most one letter added, dropped, changed or swapped. */
function withinOneEdit(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  if (a.length === b.length) {
    if (a.slice(start + 1) === b.slice(start + 1)) return true; // one letter changed
    return a[start] === b[start + 1] && a[start + 1] === b[start] && a.slice(start + 2) === b.slice(start + 2); // two swapped
  }
  const [shorter, longer] = a.length < b.length ? [a, b] : [b, a];
  return shorter.slice(start) === longer.slice(start + 1);
}

type Weights = { exact: number; prefix: number; compact: number; fuzzy: number };

function fieldScore(word: string, target: Field, weights: Weights): number {
  if (target.tokens.length === 0) return 0;
  if (target.tokens.includes(word)) return weights.exact;
  if (NUMERIC.test(word)) {
    // "256" is the 256GB model, "12" is the 12.9″ one, but never the 128GB one.
    const fits = target.tokens.some((token) => UNIT_AFTER_NUMBER.exec(token)?.[1] === word || token.startsWith(`${word}.`));
    return fits ? weights.prefix : 0;
  }
  if (word.length >= 2 && target.tokens.some((token) => token.startsWith(word))) return weights.prefix;
  if (weights.compact && word.length >= 3 && target.compact.includes(word)) return weights.compact;
  if (weights.fuzzy && word.length >= 4 && !/\d/.test(word) && target.tokens.some((token) => token.length >= 4 && withinOneEdit(word, token))) {
    return weights.fuzzy;
  }
  return 0;
}

const NAME: Weights = { exact: 100, prefix: 85, compact: 65, fuzzy: 55 };
const BRAND: Weights = { exact: 75, prefix: 65, compact: 50, fuzzy: 45 };
const CATEGORY: Weights = { exact: 60, prefix: 50, compact: 40, fuzzy: 0 };
const SPECS: Weights = { exact: 45, prefix: 35, compact: 0, fuzzy: 0 };
const TEXT: Weights = { exact: 18, prefix: 12, compact: 0, fuzzy: 0 };

type WordResult = { score: number; primary: boolean };

function wordScore(token: QueryToken, index: Index): WordResult {
  let primary = 0;
  let text = 0;
  let inCategory = 0;
  for (const word of token.alternatives) {
    // A single character only counts when it is a whole word ("s" in "s 24"), never a prefix.
    const single = word.length === 1;
    const weights = (w: Weights): Weights => (single ? { ...w, prefix: 0, compact: 0, fuzzy: 0 } : w);
    const category = fieldScore(word, index.category, weights(CATEGORY));
    inCategory = Math.max(inCategory, category);
    primary = Math.max(
      primary,
      fieldScore(word, index.name, weights(NAME)),
      fieldScore(word, index.brand, weights(BRAND)),
      category,
      fieldScore(word, index.specs, weights(SPECS)),
    );
    // Numbers in descriptions are camera sizes and battery capacities, not model numbers.
    if (!NUMERIC.test(word)) text = Math.max(text, fieldScore(word, index.text, weights(TEXT)));
  }
  const best = Math.max(primary, text);
  // A device that is also in the category being asked for (an iPad, not an iPad keyboard) ranks a little higher.
  const score = best > 0 && inCategory > 0 && best > inCategory ? best + 8 : best;
  return { score, primary: primary > 0 };
}

export type SearchDetail = {
  /** 0 when any word finds nothing, otherwise higher the better and nearer the match. */
  score: number;
  /** True when at least one word matched the name, brand, category or specs, not only the description. */
  primary: boolean;
};

const details = new WeakMap<object, Map<string, SearchDetail>>();

/**
 * How well a device answers the query: a score of 0 when any word finds
 * nothing, otherwise a number that grows with where and how closely the words
 * match, and whether the match is more than a passing mention in the text.
 */
export function searchDetail(product: Searchable, query: ParsedQuery, context?: SearchContext): SearchDetail {
  if (query.tokens.length === 0) return { score: 1, primary: true };
  let perProduct = details.get(product);
  if (!perProduct) details.set(product, (perProduct = new Map()));
  const known = perProduct.get(query.raw);
  if (known) return known;

  const index = indexOf(product, context);
  let total = 0;
  let primary = false;
  for (const token of query.tokens) {
    const result = wordScore(token, index);
    if (result.score === 0) {
      total = 0;
      primary = false;
      break;
    }
    total += result.score;
    primary ||= result.primary;
  }
  if (total > 0 && query.tokens.length > 1) {
    // The words together, in order, in the name: "iphone 15 pro" over "iPhone 14 Pro 15".
    const phrase = query.tokens.map((token) => token.text).join(" ");
    if (` ${index.nameText} `.includes(` ${phrase} `)) total += 60;
    else if (index.nameText.includes(phrase)) total += 30;
  }
  const detail = { score: total, primary };
  perProduct.set(query.raw, detail);
  return detail;
}

export function searchScore(product: Searchable, query: ParsedQuery, context?: SearchContext): number {
  return searchDetail(product, query, context).score;
}

/**
 * The test a device must pass to be listed for the query. A device found only
 * through a passing mention in its description ("charges your laptop") is left
 * out whenever something matches by name, brand, category or specs; when
 * nothing does, those mentions are all there is, so they are kept.
 */
export function searchFilter(all: Searchable[], query: ParsedQuery, context?: SearchContext): (product: Searchable) => boolean {
  if (query.tokens.length === 0) return () => true;
  const anyPrimary = all.some((product) => {
    const detail = searchDetail(product, query, context);
    return detail.score > 0 && detail.primary;
  });
  return (product) => {
    const detail = searchDetail(product, query, context);
    return detail.score > 0 && (!anyPrimary || detail.primary);
  };
}

/** Whether every word of the query matches one of the given labels (used for category and brand suggestions). */
export function matchesLabels(query: ParsedQuery, labels: (string | null | undefined)[]): boolean {
  if (query.tokens.length === 0) return false;
  const target = field(...labels);
  return query.tokens.every((token) =>
    token.alternatives.some((word) => fieldScore(word, target, { exact: 3, prefix: 2, compact: 1, fuzzy: 0 }) > 0),
  );
}
