-- AlterTable
ALTER TABLE "SharedBudgetItem" ADD COLUMN     "is_for_everyone" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "SharedBudgetShare" (
    "id" TEXT NOT NULL,
    "item_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "paid_eur" DECIMAL(12,2),

    CONSTRAINT "SharedBudgetShare_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SharedBudgetShare_item_id_user_id_key" ON "SharedBudgetShare"("item_id", "user_id");

-- AddForeignKey
ALTER TABLE "SharedBudgetShare" ADD CONSTRAINT "SharedBudgetShare_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "SharedBudgetItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedBudgetShare" ADD CONSTRAINT "SharedBudgetShare_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
