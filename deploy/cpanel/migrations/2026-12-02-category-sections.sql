-- 2026-12-02: Category section customization (icon, descriptions, badges, footer & dedicated home sections).
-- Additive only: new nullable / defaulted columns on Category. Run once with psql before restarting the app.
BEGIN;

ALTER TABLE "Category"
  ADD COLUMN IF NOT EXISTS "icon" TEXT,
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "descriptionAr" TEXT,
  ADD COLUMN IF NOT EXISTS "badge" TEXT,
  ADD COLUMN IF NOT EXISTS "badgeAr" TEXT,
  ADD COLUMN IF NOT EXISTS "showInFooter" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "showHomeSection" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "homeLimit" INTEGER NOT NULL DEFAULT 8;

COMMIT;
