-- Additive only: a new enum and a new table. No existing table or row changes.

-- CreateEnum
CREATE TYPE "vacation_status" AS ENUM ('requested', 'accepted');

-- CreateTable
CREATE TABLE "vacation_periods" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "person_id" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE NOT NULL,
    "status" "vacation_status" NOT NULL DEFAULT 'requested',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vacation_periods_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vacation_periods_person_id_year_idx" ON "vacation_periods"("person_id", "year");

-- AddForeignKey
ALTER TABLE "vacation_periods" ADD CONSTRAINT "vacation_periods_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Hand-written: Prisma cannot express these. Do not remove.
ALTER TABLE "vacation_periods" ADD CONSTRAINT "vacation_periods_year_check" CHECK ("year" BETWEEN 2000 AND 2100);
-- AA days can be taken until 31 January of the next year.
ALTER TABLE "vacation_periods" ADD CONSTRAINT "vacation_periods_dates_check" CHECK ("starts_on" <= "ends_on" AND "starts_on" >= make_date("year", 1, 1) AND "ends_on" <= make_date("year" + 1, 1, 31));
ALTER TABLE "vacation_periods" ENABLE ROW LEVEL SECURITY;
