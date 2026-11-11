-- 2026-11-11: computer specs on products (processor, RAM, graphics, screen).
-- Additive only: four optional columns. Run once with psql before restarting the app.
BEGIN;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "graphics" TEXT,
ADD COLUMN     "processor" TEXT,
ADD COLUMN     "ram" TEXT,
ADD COLUMN     "screen" TEXT;


COMMIT;
