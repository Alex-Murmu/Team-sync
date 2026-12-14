ALTER TABLE "conversations" ADD COLUMN "participant_ids" TEXT[] NOT NULL DEFAULT '{}';

DROP TABLE "_ConversationToUser";