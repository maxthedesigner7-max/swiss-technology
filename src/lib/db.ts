import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// For SQLite: ensure busy_timeout (5s) and WAL mode are configured so concurrent writes never throw SQLITE_BUSY.
if (!/^postgres(ql)?:\/\//i.test(process.env.DATABASE_URL ?? "")) {
  Promise.all([
    prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL;"),
    prisma.$queryRawUnsafe("PRAGMA busy_timeout = 5000;"),
    prisma.$queryRawUnsafe("PRAGMA synchronous = NORMAL;"),
  ]).catch(() => undefined);
}

/**
 * `contains` filter for user-typed searches that ignores letter case on both
 * databases. SQLite's LIKE is already case-insensitive (for ASCII), while
 * Postgres compares exactly and needs `mode: "insensitive"` — which Prisma
 * rejects on SQLite. The provider follows DATABASE_URL, and the return type is
 * the plain `{ contains }` shape so this compiles against either generated
 * client.
 */
export function containsText(value: string): { contains: string } {
  const postgres = /^postgres(ql)?:\/\//i.test(process.env.DATABASE_URL ?? "");
  return postgres
    ? ({ contains: value, mode: "insensitive" } as { contains: string })
    : { contains: value };
}
