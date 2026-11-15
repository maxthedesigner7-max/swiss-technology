/** Set by src/proxy.ts on every page request: "ar" under /ar, "en" elsewhere. Read by the root layout for <html lang>. */
export const LOCALE_HEADER = "x-swt-locale";

/**
 * Set by src/proxy.ts on every page request: the path and query asked for.
 * Layouts can't see the URL; the account layout uses this to send a
 * signed-out visitor to sign in and back to the exact page.
 */
export const PATH_HEADER = "x-swt-path";
