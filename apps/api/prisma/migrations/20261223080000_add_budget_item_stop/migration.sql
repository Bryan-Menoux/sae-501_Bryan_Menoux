-- AlterTable
ALTER TABLE "PersonalBudgetItem" ADD COLUMN     "stop_id" TEXT;

-- AlterTable
ALTER TABLE "SharedBudgetItem" ADD COLUMN     "stop_id" TEXT;

-- AddForeignKey
ALTER TABLE "PersonalBudgetItem" ADD CONSTRAINT "PersonalBudgetItem_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "TripStop"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedBudgetItem" ADD CONSTRAINT "SharedBudgetItem_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "TripStop"("id") ON DELETE SET NULL ON UPDATE CASCADE;
