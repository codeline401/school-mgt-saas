-- CreateEnum
CREATE TYPE "TypeAttestationScolarite" AS ENUM ('SCOLARITE', 'SCOLARITE_INSCRIPTION', 'AUTRE');

-- CreateTable
CREATE TABLE "ConfigAttestationScolarite" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "titre" TEXT NOT NULL DEFAULT 'CERTIFICAT DE SCOLARITE',
    "introduction" TEXT NOT NULL,
    "classeAffiche" BOOLEAN NOT NULL DEFAULT true,
    "dateNaissance" BOOLEAN NOT NULL DEFAULT true,
    "lieuNaissance" BOOLEAN NOT NULL DEFAULT true,
    "matricule" BOOLEAN NOT NULL DEFAULT true,
    "periodeAffiche" BOOLEAN NOT NULL DEFAULT true,
    "mentionSignature" BOOLEAN NOT NULL DEFAULT true,
    "mentionDirecteur" BOOLEAN NOT NULL DEFAULT true,
    "piedPage" TEXT,
    "formatPDF" TEXT NOT NULL DEFAULT 'A5',
    "orientationPDF" TEXT NOT NULL DEFAULT 'paysage',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfigAttestationScolarite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttestationScolarite" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "eleveId" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "objet" "TypeAttestationScolarite" NOT NULL DEFAULT 'SCOLARITE',
    "type" TEXT NOT NULL DEFAULT 'Certificat de scolarité',
    "anneeScolaire" TEXT NOT NULL,
    "periode" TEXT,
    "pdfNom" TEXT NOT NULL,
    "pdfPath" TEXT,
    "pdfMime" TEXT NOT NULL DEFAULT 'application/pdf',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttestationScolarite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AttestationScolarite_schoolId_eleveId_createdAt_idx" ON "AttestationScolarite"("schoolId", "eleveId", "createdAt");

-- CreateIndex
CREATE INDEX "AttestationScolarite_eleveId_anneeScolaire_idx" ON "AttestationScolarite"("eleveId", "anneeScolaire");

-- CreateIndex
CREATE UNIQUE INDEX "AttestationScolarite_schoolId_numero_key" ON "AttestationScolarite"("schoolId", "numero");

-- AddForeignKey
ALTER TABLE "ConfigAttestationScolarite" ADD CONSTRAINT "ConfigAttestationScolarite_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttestationScolarite" ADD CONSTRAINT "AttestationScolarite_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttestationScolarite" ADD CONSTRAINT "AttestationScolarite_eleveId_fkey" FOREIGN KEY ("eleveId") REFERENCES "Eleve"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttestationScolarite" ADD CONSTRAINT "AttestationScolarite_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
