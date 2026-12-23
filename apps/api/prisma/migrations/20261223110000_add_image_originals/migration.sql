-- AlterTable
ALTER TABLE "TripAvatar" ADD COLUMN     "crop_x" DOUBLE PRECISION,
ADD COLUMN     "crop_y" DOUBLE PRECISION,
ADD COLUMN     "crop_zoom" DOUBLE PRECISION,
ADD COLUMN     "original" BYTEA;

-- AlterTable
ALTER TABLE "TripBanner" ADD COLUMN     "crop_x" DOUBLE PRECISION,
ADD COLUMN     "crop_y" DOUBLE PRECISION,
ADD COLUMN     "crop_zoom" DOUBLE PRECISION,
ADD COLUMN     "original" BYTEA;

-- AlterTable
ALTER TABLE "UserAvatar" ADD COLUMN     "crop_x" DOUBLE PRECISION,
ADD COLUMN     "crop_y" DOUBLE PRECISION,
ADD COLUMN     "crop_zoom" DOUBLE PRECISION,
ADD COLUMN     "original" BYTEA;

-- AlterTable
ALTER TABLE "UserBanner" ADD COLUMN     "crop_x" DOUBLE PRECISION,
ADD COLUMN     "crop_y" DOUBLE PRECISION,
ADD COLUMN     "crop_zoom" DOUBLE PRECISION,
ADD COLUMN     "original" BYTEA;
