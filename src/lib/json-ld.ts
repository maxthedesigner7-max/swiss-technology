/**
 * Serialises structured data for an inline `<script type="application/ld+json">`.
 *
 * `JSON.stringify` leaves `<` untouched, so a product description containing
 * `</script>` would close the tag early and let the rest run as HTML. Escaping
 * every `<` as `<` keeps the JSON identical to parsers while making it
 * impossible to break out of the script element.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
