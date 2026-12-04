ALTER TABLE "Document"
ADD COLUMN "deletionRetryAt" TIMESTAMP(3);

CREATE INDEX "Document_deletionPending_deletionRetryAt_idx"
ON "Document"("deletionPending", "deletionRetryAt");