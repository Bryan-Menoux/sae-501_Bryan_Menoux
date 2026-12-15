-- AlterTable
ALTER TABLE "User" ADD COLUMN     "bio" TEXT,
ADD COLUMN     "home_country" CHAR(2),
ADD COLUMN     "preferred_language" CHAR(2) NOT NULL DEFAULT 'fr';

-- CreateTable
CREATE TABLE "UserAvatar" (
    "user_id" TEXT NOT NULL,
    "content" BYTEA NOT NULL,
    "mime_type" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "UserAvatar_pkey" PRIMARY KEY ("user_id")
);

-- AddForeignKey
ALTER TABLE "UserAvatar" ADD CONSTRAINT "UserAvatar_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
