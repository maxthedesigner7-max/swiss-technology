/**
 * Canonical address and language twins for a storefront page. Every page
 * names itself as canonical (so filtered or tracked URLs fold into it) and
 * points search engines at its English and Arabic versions.
 */
export function alternatesFor(path: string, locale: "en" | "ar") {
  const clean = path === "/" ? "" : path;
  const en = clean || "/";
  const ar = `/ar${clean}`;
  return {
    canonical: locale === "ar" ? ar : en,
    languages: { en, ar, "x-default": en },
  };
}
