-- Additive only: a new enum and two new tables. No existing table or row changes.

-- CreateEnum
CREATE TYPE "absence_kind" AS ENUM ('permit', 'sick');

-- CreateTable
CREATE TABLE "absences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "person_id" UUID NOT NULL,
    "kind" "absence_kind" NOT NULL,
    "permit_type" TEXT,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE,
    "cover_not_needed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "absences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "absence_covers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "absence_id" UUID NOT NULL,
    "person_id" UUID,
    "name" TEXT,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE,

    CONSTRAINT "absence_covers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "absences_person_id_idx" ON "absences"("person_id");

-- CreateIndex
CREATE INDEX "absence_covers_absence_id_idx" ON "absence_covers"("absence_id");

-- CreateIndex
CREATE INDEX "absence_covers_person_id_idx" ON "absence_covers"("person_id");

-- AddForeignKey
ALTER TABLE "absences" ADD CONSTRAINT "absences_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absence_covers" ADD CONSTRAINT "absence_covers_absence_id_fkey" FOREIGN KEY ("absence_id") REFERENCES "absences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "absence_covers" ADD CONSTRAINT "absence_covers_person_id_fkey" FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Hand-written: Prisma cannot express these. Do not remove.
-- A sick leave never holds a type (GDPR Art. 9).
ALTER TABLE "absences" ADD CONSTRAINT "absences_permit_type_check" CHECK (("kind" = 'permit') = ("permit_type" IS NOT NULL));
ALTER TABLE "absences" ADD CONSTRAINT "absences_dates_check" CHECK ("starts_on" BETWEEN '2000-01-01' AND '2100-12-31' AND ("ends_on" IS NULL OR "ends_on" BETWEEN "starts_on" AND '2100-12-31'));
-- A person of the team or a typed name, never both.
ALTER TABLE "absence_covers" ADD CONSTRAINT "absence_covers_who_check" CHECK (num_nonnulls("person_id", "name") = 1 AND ("name" IS NULL OR char_length(btrim("name")) BETWEEN 1 AND 80));
ALTER TABLE "absence_covers" ADD CONSTRAINT "absence_covers_dates_check" CHECK ("starts_on" BETWEEN '2000-01-01' AND '2100-12-31' AND ("ends_on" IS NULL OR "ends_on" BETWEEN "starts_on" AND '2100-12-31'));
ALTER TABLE "absences" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "absence_covers" ENABLE ROW LEVEL SECURITY;
