-- CreateEnum
CREATE TYPE "TypeAnnonce" AS ENUM ('ANNONCE', 'CIRCULAIRE');

-- CreateEnum
CREATE TYPE "StatutAnnonce" AS ENUM ('BROUILLON', 'PROGRAMMEE', 'PUBLIEE', 'ARCHIVEE');

-- CreateEnum
CREATE TYPE "CibleAnnonce" AS ENUM ('ECOLE', 'ROLES', 'CLASSES');

-- CreateTable
CREATE TABLE "Annonce" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "type" "TypeAnnonce" NOT NULL DEFAULT 'ANNONCE',
    "titre" TEXT NOT NULL,
    "contenu" TEXT NOT NULL,
    "statut" "StatutAnnonce" NOT NULL DEFAULT 'BROUILLON',
    "cible" "CibleAnnonce" NOT NULL DEFAULT 'ECOLE',
    "roles" "Role"[],
    "classeIds" TEXT[],
    "accuseRequis" BOOLEAN NOT NULL DEFAULT false,
    "publieLe" TIMESTAMP(3),
    "expireLe" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Annonce_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnnonceDestinataire" (
    "id" TEXT NOT NULL,
    "annonceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "luAt" TIMESTAMP(3),
    "accuseLe" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnnonceDestinataire_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Annonce_schoolId_statut_publieLe_idx" ON "Annonce"("schoolId", "statut", "publieLe");

-- CreateIndex
CREATE INDEX "Annonce_schoolId_type_idx" ON "Annonce"("schoolId", "type");

-- CreateIndex
CREATE INDEX "Annonce_createdById_idx" ON "Annonce"("createdById");

-- CreateIndex
CREATE INDEX "AnnonceDestinataire_userId_luAt_idx" ON "AnnonceDestinataire"("userId", "luAt");

-- CreateIndex
CREATE INDEX "AnnonceDestinataire_annonceId_idx" ON "AnnonceDestinataire"("annonceId");

-- CreateIndex
CREATE UNIQUE INDEX "AnnonceDestinataire_annonceId_userId_key" ON "AnnonceDestinataire"("annonceId", "userId");

-- AddForeignKey
ALTER TABLE "Annonce" ADD CONSTRAINT "Annonce_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Annonce" ADD CONSTRAINT "Annonce_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnonceDestinataire" ADD CONSTRAINT "AnnonceDestinataire_annonceId_fkey" FOREIGN KEY ("annonceId") REFERENCES "Annonce"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnnonceDestinataire" ADD CONSTRAINT "AnnonceDestinataire_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
