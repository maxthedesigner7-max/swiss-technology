-- 2026-11-12: Home banners can run a store-wide sale (Banner.salePercent).
-- Additive only: one new nullable column. Run once with psql before restarting the app.
BEGIN;

-- AlterTable
ALTER TABLE "Banner" ADD COLUMN "salePercent" INTEGER;

COMMIT;
