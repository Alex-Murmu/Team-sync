import type { z } from "zod";
import type {
  conversationCreateSchema,
  conversationIdSchema,
  messageCreateSchema,
  messageListSchema,
  notificationCreateSchema,
  notificationIdSchema,
  notificationListSchema,
  notificationTypeSchema,
} from "@team-sync/validators";
import type { Id } from "./common.types";
import type { PublicUser } from "./user.types";

export type NotificationType = z.infer<typeof notificationTypeSchema>;

export type NotificationCreateInput = z.infer<typeof notificationCreateSchema>;
export type NotificationIdInput = z.infer<typeof notificationIdSchema>;
export type NotificationListInput = z.infer<typeof notificationListSchema>;

export type ConversationCreateInput = z.infer<typeof conversationCreateSchema>;
export type ConversationIdInput = z.infer<typeof conversationIdSchema>;
export type MessageCreateInput = z.infer<typeof messageCreateSchema>;
export type MessageListInput = z.infer<typeof messageListSchema>;

export interface NotificationRecord {
  id: Id;
  userId: Id;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: Date;
}

export interface ConversationRecord {
  id: Id;
  title: string | null;
  participantIds: string[];
  createdAt: Date;
  updatedAt: Date;
  _count: { messages: number };
  messages: Array<{
    id: Id;
    body: string;
    senderId: Id;
    createdAt: Date;
    readAt: Date | null;
    sender: Pick<PublicUser, "id" | "name">;
  }>;
}

export interface MessageRecord {
  id: Id;
  conversationId: Id;
  senderId: Id;
  body: string;
  readAt: Date | null;
  createdAt: Date;
  sender: Pick<PublicUser, "id" | "name" | "email" | "avatarUrl">;
}
