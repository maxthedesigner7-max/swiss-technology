/**
 * A quiet bot check for the public forms (contact, reserve, bulk quote, sign
 * up). Two things give a script away without bothering a person:
 *
 * - a hidden "website" field that people never see, so never fill in, but
 *   form-filling scripts usually do;
 * - the moment the form appeared, stamped into a hidden field by the browser:
 *   a form sent within a second and a half of showing up was not typed.
 *
 * No third-party service and nothing for visitors to solve. The rate limits on
 * each form still apply on top.
 */

export const TRAP_FIELD = "website";
export const STAMP_FIELD = "form_ts";

/** Fastest a person could plausibly fill in and send one of these forms. */
const MIN_FILL_MS = 1500;

export function looksLikeBot(formData: FormData, now: number = Date.now()): boolean {
  if (String(formData.get(TRAP_FIELD) ?? "").trim() !== "") return true;
  const shownAt = Number(formData.get(STAMP_FIELD));
  // A missing or unreadable stamp (no JavaScript, an old page) is not held against anyone.
  return Number.isFinite(shownAt) && shownAt > 0 && now - shownAt < MIN_FILL_MS;
}
