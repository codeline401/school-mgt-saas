-- AlterTable
ALTER TABLE "Conversation"
ADD COLUMN "clientRequestId" TEXT;

-- AlterTable
ALTER TABLE "Message"
ADD COLUMN "clientRequestId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_schoolId_createdById_clientRequestId_key"
ON "Conversation"("schoolId", "createdById", "clientRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "Message_conversationId_senderId_clientRequestId_key"
ON "Message"("conversationId", "senderId", "clientRequestId");
