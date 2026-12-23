-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "conversation_id" TEXT;

-- AlterTable
ALTER TABLE "TripMembership" ADD COLUMN     "group_read_at" TIMESTAMPTZ;

-- CreateTable
CREATE TABLE "DirectConversation" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "first_user_id" TEXT,
    "second_user_id" TEXT,
    "first_read_at" TIMESTAMPTZ,
    "second_read_at" TIMESTAMPTZ,

    CONSTRAINT "DirectConversation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DirectConversation_trip_id_first_user_id_second_user_id_key" ON "DirectConversation"("trip_id", "first_user_id", "second_user_id");

-- CreateIndex
CREATE INDEX "Message_conversation_id_created_at_idx" ON "Message"("conversation_id", "created_at");

-- AddForeignKey
ALTER TABLE "DirectConversation" ADD CONSTRAINT "DirectConversation_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectConversation" ADD CONSTRAINT "DirectConversation_first_user_id_fkey" FOREIGN KEY ("first_user_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectConversation" ADD CONSTRAINT "DirectConversation_second_user_id_fkey" FOREIGN KEY ("second_user_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "DirectConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

