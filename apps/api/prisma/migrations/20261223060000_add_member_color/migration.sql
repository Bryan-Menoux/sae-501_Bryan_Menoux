-- AlterTable
ALTER TABLE "TripMembership" ADD COLUMN     "color" INTEGER NOT NULL DEFAULT 1;

-- Backfill
UPDATE "TripMembership" AS membership
SET "color" = ranked."color"
FROM (
  SELECT "id", ((ROW_NUMBER() OVER (PARTITION BY "trip_id" ORDER BY ("left_at" IS NOT NULL), "joined_at", "id") - 1) % 10 + 1)::INTEGER AS "color"
  FROM "TripMembership"
) AS ranked
WHERE membership."id" = ranked."id";
