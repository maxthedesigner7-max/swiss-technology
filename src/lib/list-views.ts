/**
 * Saved list views and hidden columns.
 *
 * The source of truth is the signed-in staff account (see
 * `src/lib/preferences.ts`); the browser keeps a copy for instant paint.
 */

export type SavedView = {
  id: string;
  name: string;
  params: string;
};
