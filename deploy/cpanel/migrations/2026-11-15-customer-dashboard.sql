-- 2026-11-15: Customer dashboard (order details, cancel & return requests, devices, address book, security).
-- Additive only: new columns with defaults and one new table; nothing existing changes.
-- StoreSetting.returnWindowDays defaults to 7: customers can ask for a return from My account for 7 days
-- after delivery (Admin → Settings → Customer accounts; 0 turns online return requests off).
-- Accounts that already saved an address get it in their address book the first time they open it.
-- Run once with psql before restarting the app.
BEGIN;

-- AlterTable
ALTER TABLE "OrderReturn" ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'staff';

-- AlterTable
ALTER TABLE "StoreSetting" ADD COLUMN     "returnWindowDays" INTEGER NOT NULL DEFAULT 7;

-- AlterTable
ALTER TABLE "CustomerSession" ADD COLUMN     "lastSeenAt" TIMESTAMP(3),
ADD COLUMN     "userAgent" TEXT;

-- AlterTable
ALTER TABLE "WishlistItem" ADD COLUMN     "savedPrice" INTEGER;

-- CreateTable
CREATE TABLE "CustomerAddress" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "label" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL,
    "emirate" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerAddress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CustomerAddress_customerId_idx" ON "CustomerAddress"("customerId");

-- AddForeignKey
ALTER TABLE "CustomerAddress" ADD CONSTRAINT "CustomerAddress_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
