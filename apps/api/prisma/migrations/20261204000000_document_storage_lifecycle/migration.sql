CREATE TYPE "DocumentStorageBackend" AS ENUM ('LOCAL', 'R2');

ALTER TABLE "Document"
ADD COLUMN "storageBackend" "DocumentStorageBackend" NOT NULL DEFAULT 'LOCAL',
ADD COLUMN "deletionPending" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Document"
SET "storageBackend" = 'R2'
WHERE "filePath" LIKE 'schools/%/documentsClasse/%'
	OR "filePath" LIKE 'documents/%/%';

CREATE INDEX "Document_classeId_deletionPending_idx"
ON "Document"("classeId", "deletionPending");

CREATE UNIQUE INDEX "Document_filePath_key"
ON "Document"("filePath")
WHERE "storageBackend" = 'R2';