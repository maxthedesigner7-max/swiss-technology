-- 2026-11-19: Outgoing email queue (src/lib/email-queue.ts).
-- Additive only: one new table and its index; nothing existing changes.
-- Outgoing mail is recorded here first, so a receipt or a password-reset email is not lost when the mail
-- server is slow. Until SMTP is set up (Admin does not need it) the app writes nothing to this table.
-- Run once with psql BEFORE swapping in the release that contains it (the app reads this table when it
-- sends mail and from Admin's email-queue page).
BEGIN;

-- CreateTable
CREATE TABLE IF NOT EXISTS "QueuedEmail" (
    "id" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "html" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "QueuedEmail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "QueuedEmail_status_createdAt_idx" ON "QueuedEmail"("status", "createdAt");

COMMIT;
