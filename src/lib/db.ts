import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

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
