"use server";

import { requireAdmin } from "@/lib/auth";
import { mergeUserPreferences } from "@/lib/preferences";

/** Saves one list's preferences (saved views, hidden columns) for the current user. */
export async function saveListPreferences(
  listKey: string,
  patch: { views?: { id: string; name: string; params: string }[]; hidden?: string[] },
): Promise<{ ok: boolean }> {
  const user = await requireAdmin();
  if (!listKey || typeof listKey !== "string") return { ok: false };
  await mergeUserPreferences(user.id, listKey.slice(0, 40), {
    views: Array.isArray(patch?.views)
      ? patch.views.slice(0, 50).map((view) => ({
          id: String(view.id).slice(0, 60),
          name: String(view.name).slice(0, 60),
          params: String(view.params).slice(0, 500),
        }))
      : undefined,
    hidden: Array.isArray(patch?.hidden) ? patch.hidden.slice(0, 20).map(String) : undefined,
  });
  return { ok: true };
}
