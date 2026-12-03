/*
  Warnings:

  - A unique constraint covering the columns `[schoolId]` on the table `ConfigAttestationScolarite` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "ConfigAttestationScolarite_schoolId_key" ON "ConfigAttestationScolarite"("schoolId");
