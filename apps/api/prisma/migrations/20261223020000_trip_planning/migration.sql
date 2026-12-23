-- CreateEnum
CREATE TYPE "TransportMode" AS ENUM ('PLANE', 'BUS', 'TRAIN', 'FERRY', 'TAXI', 'VEHICLE', 'WALK');

-- CreateEnum
CREATE TYPE "EquipmentStatus" AS ENUM ('TO_BUY', 'BOUGHT', 'ALREADY_OWNED', 'TO_RENT', 'RENTED', 'TO_PREPARE', 'READY');

-- CreateEnum
CREATE TYPE "RentalProposalStatus" AS ENUM ('PROPOSED', 'VALIDATED', 'REJECTED');

-- AlterTable
ALTER TABLE "TripMembership" ADD COLUMN     "excluded_at" TIMESTAMPTZ;

-- CreateTable
CREATE TABLE "TripAvatar" (
    "trip_id" TEXT NOT NULL,
    "content" BYTEA NOT NULL,
    "mime_type" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "TripAvatar_pkey" PRIMARY KEY ("trip_id")
);

-- CreateTable
CREATE TABLE "TripBanner" (
    "trip_id" TEXT NOT NULL,
    "content" BYTEA NOT NULL,
    "mime_type" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "TripBanner_pkey" PRIMARY KEY ("trip_id")
);

-- CreateTable
CREATE TABLE "Invitation" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "revoked_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "author_id" TEXT,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "stop_id" TEXT,
    "creator_id" TEXT,
    "private_owner_id" TEXT,
    "title" TEXT NOT NULL,
    "is_done" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskAssignee" (
    "id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,

    CONSTRAINT "TaskAssignee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TripStop" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "arrival_at" TIMESTAMPTZ,
    "departure_at" TIMESTAMPTZ,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,

    CONSTRAINT "TripStop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TripSegment" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "from_stop_id" TEXT NOT NULL,
    "to_stop_id" TEXT NOT NULL,

    CONSTRAINT "TripSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransportSegment" (
    "id" TEXT NOT NULL,
    "leg_id" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "transport_mode" "TransportMode" NOT NULL,
    "departure_at" TIMESTAMPTZ,
    "arrival_at" TIMESTAMPTZ,
    "notes" TEXT,

    CONSTRAINT "TransportSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL,
    "stop_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "location" TEXT,
    "starts_at" TIMESTAMPTZ,
    "ends_at" TIMESTAMPTZ,
    "booking_reference" TEXT,
    "description" TEXT,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Accommodation" (
    "id" TEXT NOT NULL,
    "stop_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "check_in_at" TIMESTAMPTZ,
    "check_out_at" TIMESTAMPTZ,
    "booking_reference" TEXT,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,

    CONSTRAINT "Accommodation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BudgetCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parent_id" TEXT,

    CONSTRAINT "BudgetCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalBudget" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "show_local_currency" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PersonalBudget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalBudgetItem" (
    "id" TEXT NOT NULL,
    "budget_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "planned_eur" DECIMAL(12,2) NOT NULL,
    "actual_eur" DECIMAL(12,2),
    "local_currency" VARCHAR(3),
    "activity_id" TEXT,
    "leg_id" TEXT,
    "accommodation_id" TEXT,
    "personal_equipment_id" TEXT,

    CONSTRAINT "PersonalBudgetItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SharedBudget" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,

    CONSTRAINT "SharedBudget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SharedBudgetItem" (
    "id" TEXT NOT NULL,
    "shared_budget_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "estimated_eur" DECIMAL(12,2) NOT NULL,
    "notes" TEXT,
    "activity_id" TEXT,
    "leg_id" TEXT,
    "accommodation_id" TEXT,

    CONSTRAINT "SharedBudgetItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EquipmentSuggestion" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "recommended_solution" TEXT,
    "location" TEXT,
    "price_per_person_eur" DECIMAL(12,2),

    CONSTRAINT "EquipmentSuggestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EquipmentSuggestionStop" (
    "id" TEXT NOT NULL,
    "suggestion_id" TEXT NOT NULL,
    "stop_id" TEXT NOT NULL,

    CONSTRAINT "EquipmentSuggestionStop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalEquipmentItem" (
    "id" TEXT NOT NULL,
    "budget_id" TEXT NOT NULL,
    "suggestion_id" TEXT,
    "name" TEXT NOT NULL,
    "status" "EquipmentStatus" NOT NULL,
    "notes" TEXT,
    "actual_eur" DECIMAL(12,2),
    "suggestion_removed" BOOLEAN NOT NULL DEFAULT false,
    "kept_price_eur" DECIMAL(12,2),

    CONSTRAINT "PersonalEquipmentItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RentalProposal" (
    "id" TEXT NOT NULL,
    "trip_id" TEXT NOT NULL,
    "stop_id" TEXT NOT NULL,
    "author_id" TEXT,
    "title" TEXT NOT NULL,
    "location" TEXT,
    "description" TEXT,
    "status" "RentalProposalStatus" NOT NULL,
    "validated_suggestion_id" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RentalProposal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Invitation_token_hash_key" ON "Invitation"("token_hash");

-- CreateIndex
CREATE INDEX "Message_trip_id_created_at_idx" ON "Message"("trip_id", "created_at");

-- CreateIndex
CREATE INDEX "Task_trip_id_idx" ON "Task"("trip_id");

-- CreateIndex
CREATE UNIQUE INDEX "TaskAssignee_task_id_user_id_key" ON "TaskAssignee"("task_id", "user_id");

-- CreateIndex
CREATE INDEX "TripStop_trip_id_position_idx" ON "TripStop"("trip_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "TripSegment_from_stop_id_to_stop_id_key" ON "TripSegment"("from_stop_id", "to_stop_id");

-- CreateIndex
CREATE INDEX "TransportSegment_leg_id_position_idx" ON "TransportSegment"("leg_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PersonalBudget_trip_id_user_id_key" ON "PersonalBudget"("trip_id", "user_id");

-- CreateIndex
CREATE INDEX "PersonalBudgetItem_budget_id_idx" ON "PersonalBudgetItem"("budget_id");

-- CreateIndex
CREATE UNIQUE INDEX "SharedBudget_trip_id_key" ON "SharedBudget"("trip_id");

-- CreateIndex
CREATE UNIQUE INDEX "EquipmentSuggestionStop_suggestion_id_stop_id_key" ON "EquipmentSuggestionStop"("suggestion_id", "stop_id");

-- CreateIndex
CREATE UNIQUE INDEX "PersonalEquipmentItem_budget_id_suggestion_id_key" ON "PersonalEquipmentItem"("budget_id", "suggestion_id");

-- CreateIndex
CREATE INDEX "RentalProposal_trip_id_idx" ON "RentalProposal"("trip_id");

-- AddForeignKey
ALTER TABLE "TripAvatar" ADD CONSTRAINT "TripAvatar_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripBanner" ADD CONSTRAINT "TripBanner_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "TripStop"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_private_owner_id_fkey" FOREIGN KEY ("private_owner_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskAssignee" ADD CONSTRAINT "TaskAssignee_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskAssignee" ADD CONSTRAINT "TaskAssignee_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripStop" ADD CONSTRAINT "TripStop_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripSegment" ADD CONSTRAINT "TripSegment_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripSegment" ADD CONSTRAINT "TripSegment_from_stop_id_fkey" FOREIGN KEY ("from_stop_id") REFERENCES "TripStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TripSegment" ADD CONSTRAINT "TripSegment_to_stop_id_fkey" FOREIGN KEY ("to_stop_id") REFERENCES "TripStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransportSegment" ADD CONSTRAINT "TransportSegment_leg_id_fkey" FOREIGN KEY ("leg_id") REFERENCES "TripSegment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "TripStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accommodation" ADD CONSTRAINT "Accommodation_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "TripStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BudgetCategory" ADD CONSTRAINT "BudgetCategory_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "BudgetCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalBudget" ADD CONSTRAINT "PersonalBudget_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalBudget" ADD CONSTRAINT "PersonalBudget_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalBudgetItem" ADD CONSTRAINT "PersonalBudgetItem_budget_id_fkey" FOREIGN KEY ("budget_id") REFERENCES "PersonalBudget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalBudgetItem" ADD CONSTRAINT "PersonalBudgetItem_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "BudgetCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalBudgetItem" ADD CONSTRAINT "PersonalBudgetItem_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "Activity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalBudgetItem" ADD CONSTRAINT "PersonalBudgetItem_leg_id_fkey" FOREIGN KEY ("leg_id") REFERENCES "TripSegment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalBudgetItem" ADD CONSTRAINT "PersonalBudgetItem_accommodation_id_fkey" FOREIGN KEY ("accommodation_id") REFERENCES "Accommodation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalBudgetItem" ADD CONSTRAINT "PersonalBudgetItem_personal_equipment_id_fkey" FOREIGN KEY ("personal_equipment_id") REFERENCES "PersonalEquipmentItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedBudget" ADD CONSTRAINT "SharedBudget_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedBudgetItem" ADD CONSTRAINT "SharedBudgetItem_shared_budget_id_fkey" FOREIGN KEY ("shared_budget_id") REFERENCES "SharedBudget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedBudgetItem" ADD CONSTRAINT "SharedBudgetItem_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "BudgetCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedBudgetItem" ADD CONSTRAINT "SharedBudgetItem_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "Activity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedBudgetItem" ADD CONSTRAINT "SharedBudgetItem_leg_id_fkey" FOREIGN KEY ("leg_id") REFERENCES "TripSegment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedBudgetItem" ADD CONSTRAINT "SharedBudgetItem_accommodation_id_fkey" FOREIGN KEY ("accommodation_id") REFERENCES "Accommodation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EquipmentSuggestion" ADD CONSTRAINT "EquipmentSuggestion_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EquipmentSuggestionStop" ADD CONSTRAINT "EquipmentSuggestionStop_suggestion_id_fkey" FOREIGN KEY ("suggestion_id") REFERENCES "EquipmentSuggestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EquipmentSuggestionStop" ADD CONSTRAINT "EquipmentSuggestionStop_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "TripStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalEquipmentItem" ADD CONSTRAINT "PersonalEquipmentItem_budget_id_fkey" FOREIGN KEY ("budget_id") REFERENCES "PersonalBudget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalEquipmentItem" ADD CONSTRAINT "PersonalEquipmentItem_suggestion_id_fkey" FOREIGN KEY ("suggestion_id") REFERENCES "EquipmentSuggestion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalProposal" ADD CONSTRAINT "RentalProposal_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalProposal" ADD CONSTRAINT "RentalProposal_stop_id_fkey" FOREIGN KEY ("stop_id") REFERENCES "TripStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalProposal" ADD CONSTRAINT "RentalProposal_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RentalProposal" ADD CONSTRAINT "RentalProposal_validated_suggestion_id_fkey" FOREIGN KEY ("validated_suggestion_id") REFERENCES "EquipmentSuggestion"("id") ON DELETE SET NULL ON UPDATE CASCADE;


INSERT INTO "BudgetCategory" ("id", "name") VALUES
  (gen_random_uuid()::text, 'Transport'),
  (gen_random_uuid()::text, 'Visa'),
  (gen_random_uuid()::text, 'Assurance de voyage'),
  (gen_random_uuid()::text, 'Équipement'),
  (gen_random_uuid()::text, 'Hébergement'),
  (gen_random_uuid()::text, 'Repas et restauration'),
  (gen_random_uuid()::text, 'Activité');

INSERT INTO "BudgetCategory" ("id", "name", "parent_id")
SELECT gen_random_uuid()::text, child.name, parent."id"
FROM "BudgetCategory" parent
JOIN (VALUES
  ('Transport', 'Vol'), ('Transport', 'Bus'), ('Transport', 'Train'), ('Transport', 'Ferry'), ('Transport', 'Taxi'), ('Transport', 'Véhicule'),
  ('Équipement', 'Achats avant le voyage'), ('Équipement', 'Affaires à emporter'), ('Équipement', 'Location'),
  ('Activité', 'Culture'), ('Activité', 'Aventure'), ('Activité', 'Détente')
) AS child(parent_name, name) ON child.parent_name = parent."name";

INSERT INTO "PersonalBudget" ("id", "trip_id", "user_id")
SELECT gen_random_uuid()::text, "trip_id", "user_id" FROM "TripMembership";

INSERT INTO "SharedBudget" ("id", "trip_id")
SELECT gen_random_uuid()::text, "id" FROM "Trip";
