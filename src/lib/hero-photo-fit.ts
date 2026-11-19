/**
 * How a home-banner photo sits in its box, as Tailwind classes.
 *
 * Landscape photos fill the box edge to edge (a little may be trimmed). Tall
 * photos, squares, very wide panoramas and photos whose shape isn't known show
 * whole on a plain light panel, so a phone or tablet is never cut in half.
 * On phones the box is wide and short (16:9), so only photos close to that
 * shape fill it; the in-between shapes fill it from the small-tablet width up.
 */
export const FILL_FROM = 1.2;
export const FILL_TO = 2;
export const FILL_ON_PHONES_FROM = 1.45;

export function heroPhotoFit(ratio: number | null | undefined): string {
  if (ratio == null || !(ratio >= FILL_FROM && ratio <= FILL_TO)) return "object-contain";
  return ratio >= FILL_ON_PHONES_FROM ? "object-cover" : "object-contain sm:object-cover";
}

/**
 * The swipe-row cards on phones show a square thumbnail beside the text, so
 * only photos close to square fill it (a little is trimmed at the sides);
 * anything else shows whole. From the small-tablet width up every slide has
 * the same box and follows `heroPhotoFit`'s rule.
 */
export const CARD_FILL_FROM = 0.8;
export const CARD_FILL_TO = 1.35;

export function heroCardFit(ratio: number | null | undefined): string {
  const phone = ratio != null && ratio >= CARD_FILL_FROM && ratio <= CARD_FILL_TO ? "object-cover" : "object-contain";
  const wide = ratio != null && ratio >= FILL_FROM && ratio <= FILL_TO ? "sm:object-cover" : "sm:object-contain";
  return `${phone} ${wide}`;
}
