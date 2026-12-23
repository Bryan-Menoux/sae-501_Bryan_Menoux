-- AlterTable
ALTER TABLE "TripMembership" ADD COLUMN     "custom_color" TEXT;

-- Backfill
UPDATE "TripMembership" SET "custom_color" = '#7d4f30' WHERE "color" = 9;
UPDATE "TripMembership" SET "color" = 9 WHERE "color" = 10;
