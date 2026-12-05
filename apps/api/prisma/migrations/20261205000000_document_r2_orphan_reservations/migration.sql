CREATE TABLE "R2OrphanCleanup" (
    "objectKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "R2OrphanCleanup_pkey" PRIMARY KEY ("objectKey")
);