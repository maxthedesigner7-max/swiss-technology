/**
 * Backup helper for the local SQLite database.
 *
 *   npm run db:backup            # writes to <db folder>/backups, keeps 14
 *   BACKUP_DIR=D:\backups npm run db:backup
 *
 * For Postgres use `pg_dump` instead — see docs/deployment.md.
 */
import { PrismaClient } from "@prisma/client";
import { copyFile, mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = process.env.DATABASE_URL ?? "";
const keep = Math.max(1, Number(process.env.BACKUP_KEEP ?? 14));

function resolveDatabasePath(raw) {
  const value = raw.replace(/^file:/, "").trim();
  if (!value) return null;
  if (path.isAbsolute(value)) return path.resolve(value);
  return path.resolve(projectRoot, "prisma", value);
}

async function main() {
  if (!url.startsWith("file:")) {
    console.error(
      "DATABASE_URL is not a SQLite file. For Postgres run:\n  pg_dump \"$DATABASE_URL\" -Fc -f backup.dump",
    );
    process.exitCode = 1;
    return;
  }

  const dbPath = resolveDatabasePath(url);
  if (!dbPath) throw new Error("Could not resolve the database path from DATABASE_URL.");

  // Fold the write-ahead log into the main file so the copy is complete.
  const prisma = new PrismaClient();
  try {
    await prisma.$executeRawUnsafe("PRAGMA wal_checkpoint(TRUNCATE)").catch(() => undefined);
  } finally {
    await prisma.$disconnect();
  }

  const backupDir = process.env.BACKUP_DIR
    ? path.resolve(process.env.BACKUP_DIR)
    : path.join(path.dirname(dbPath), "backups");
  await mkdir(backupDir, { recursive: true });

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const target = path.join(backupDir, `swiss-technology-${stamp}.db`);
  await copyFile(dbPath, target);

  const files = (await readdir(backupDir))
    .filter((file) => file.startsWith("swiss-technology-") && file.endsWith(".db"))
    .sort();

  while (files.length > keep) {
    const oldest = files.shift();
    if (oldest) await rm(path.join(backupDir, oldest), { force: true });
  }

  const size = (await stat(target)).size;
  console.log(`Backup written: ${target} (${(size / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
