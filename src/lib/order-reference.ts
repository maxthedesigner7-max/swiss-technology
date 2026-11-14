import "server-only";

import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";

// No 0/O or 1/I, so a reference read out over the phone can't be misheard.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A fresh customer-facing order reference, e.g. SWT-7K3QXP. */
export function newOrderReference(): string {
  let code = "";
  for (let i = 0; i < 6; i += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return `SWT-${code}`;
}

/**
 * The references a customer might mean: "swt-7k3qxp", "SWT 7K3QXP" and
 * "7K3QXP" all mean SWT-7K3QXP. Older orders have shorter codes (SWT-1042).
 */
export function referenceCandidates(input: string): string[] {
  const compact = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const codes = [compact];
  if (compact.startsWith("SWT")) codes.push(compact.slice(3));
  return [...new Set(codes.filter((code) => /^[A-Z0-9]{3,12}$/.test(code)).map((code) => `SWT-${code}`))];
}

/** True when Prisma rejected a write because the order reference already exists. */
export function isReferenceClash(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    JSON.stringify(error.meta?.target ?? "").includes("reference")
  );
}

/**
 * Runs `create` with a new reference, retrying with another one if it happens
 * to be taken already. `create` must be safe to repeat — a transaction that
 * rolls back on failure, or a single insert.
 */
export async function withFreshReference<T>(
  create: (reference: string) => Promise<T>,
  attempts = 3,
): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await create(newOrderReference());
    } catch (error) {
      if (attempt < attempts && isReferenceClash(error)) continue;
      throw error;
    }
  }
}
