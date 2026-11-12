-- 2026-11-12: Admin → Home banners (Banner): scheduled campaign slides for the home page.
-- Additive only: one new table, nothing existing changes. Run once with psql before restarting the app.
BEGIN;

-- CreateTable
CREATE TABLE "Banner" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleAr" TEXT,
    "eyebrow" TEXT,
    "eyebrowAr" TEXT,
    "subtitle" TEXT,
    "subtitleAr" TEXT,
    "ctaLabel" TEXT,
    "ctaLabelAr" TEXT,
    "href" TEXT NOT NULL,
    "image" TEXT,
    "theme" TEXT NOT NULL DEFAULT 'red',
    "showCountdown" BOOLEAN NOT NULL DEFAULT false,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Banner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Banner_sortOrder_idx" ON "Banner"("sortOrder");

COMMIT;
