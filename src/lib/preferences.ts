import { prisma } from "@/lib/db";

/**
 * Per-user list preferences (saved views and hidden columns).
 *
 * They live on the staff account so they follow the user between devices; the
 * browser keeps a copy for instant paint and offline use.
 */

export type ListPreferences = Record<
  string,
  {
    views?: { id: string; name: string; params: string }[];
    hidden?: string[];
  }
>;

export function parsePreferences(raw: string | null | undefined): ListPreferences {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as ListPreferences;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

/** Reads the preferences of the signed-in user. */
export async function getUserPreferences(userId: string): Promise<ListPreferences> {
  const user = await prisma.adminUser.findUnique({
    where: { id: userId },
    select: { preferences: true },
  });
  return parsePreferences(user?.preferences);
}

/** Merges one list's preferences into the user's stored preferences. */
export async function mergeUserPreferences(
  userId: string,
  listKey: string,
  patch: { views?: { id: string; name: string; params: string }[]; hidden?: string[] },
): Promise<ListPreferences> {
  const user = await prisma.adminUser.findUnique({
    where: { id: userId },
    select: { preferences: true },
  });
  const current = parsePreferences(user?.preferences);
  const next: ListPreferences = {
    ...current,
    [listKey]: { ...current[listKey], ...patch },
  };
  await prisma.adminUser.update({
    where: { id: userId },
    data: { preferences: JSON.stringify(next) },
  });
  return next;
}
