-- CreateTable
CREATE TABLE "TravelPreference" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "minimum_eur" DECIMAL(12,2),
    "maximum_eur" DECIMAL(12,2),

    CONSTRAINT "TravelPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "preference_id" TEXT NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserPreference_user_id_preference_id_key" ON "UserPreference"("user_id", "preference_id");

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "TravelPreference"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Predefined values
INSERT INTO "TravelPreference" ("id", "category", "label") VALUES
    ('activity-culture', 'activity', 'Culture'),
    ('activity-adventure', 'activity', 'Aventure'),
    ('activity-relaxation', 'activity', 'Détente'),
    ('transport-plane', 'transport', 'Vol'),
    ('transport-bus', 'transport', 'Bus'),
    ('transport-train', 'transport', 'Train'),
    ('transport-ferry', 'transport', 'Ferry'),
    ('transport-taxi', 'transport', 'Taxi'),
    ('transport-vehicle', 'transport', 'Véhicule');
