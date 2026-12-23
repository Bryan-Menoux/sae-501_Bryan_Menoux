-- CreateTable
CREATE TABLE "UserBanner" (
    "user_id" TEXT NOT NULL,
    "content" BYTEA NOT NULL,
    "mime_type" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "UserBanner_pkey" PRIMARY KEY ("user_id")
);

-- AddForeignKey
ALTER TABLE "UserBanner" ADD CONSTRAINT "UserBanner_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
