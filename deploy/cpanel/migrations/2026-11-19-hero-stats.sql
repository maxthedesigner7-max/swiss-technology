-- 2026-11-19: Home banner counts (Admin → Banners → "How the banner is doing").
-- Additive only: one new table and two indexes; nothing existing changes.
-- One row per UAE day, slide and kind of device, holding how often the slide was on screen and how often it
-- was clicked. No visitor ids or other personal data are kept.
-- Run once with psql BEFORE swapping in the release that contains it. Until then the banner works as usual and
-- the counts are simply not stored (the app tolerates the missing table).
BEGIN;

-- CreateTable
CREATE TABLE IF NOT EXISTS "HeroStat" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "slideKey" TEXT NOT NULL,
    "device" TEXT NOT NULL DEFAULT 'desktop',
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "HeroStat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HeroStat_day_idx" ON "HeroStat"("day");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "HeroStat_day_slideKey_device_key" ON "HeroStat"("day", "slideKey", "device");

COMMIT;
