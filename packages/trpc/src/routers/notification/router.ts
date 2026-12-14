import {
  conversationCreateSchema,
  messageCreateSchema,
  messageListSchema,
  notificationCreateSchema,
  notificationIdSchema,
  notificationListSchema,
} from "@team-sync/validators";
import { protectedProcedure, router } from "../../trpc";
import { createConversationHandler } from "./create-conversation.handler";
import { createNotificationHandler } from "./create.handler";
import { listConversationsHandler } from "./list-conversations.handler";
import { listMessagesHandler } from "./list-messages.handler";
import { listNotificationsHandler } from "./list.handler";
import { markAllNotificationsReadHandler } from "./read-all.handler";
import { markNotificationReadHandler } from "./read.handler";
import { sendMessageHandler } from "./send-message.handler";

export const notificationRouter = router({
  create: protectedProcedure
    .input(notificationCreateSchema)
    .mutation(createNotificationHandler),
  list: protectedProcedure
    .input(notificationListSchema)
    .query(listNotificationsHandler),
  markRead: protectedProcedure
    .input(notificationIdSchema)
    .mutation(markNotificationReadHandler),
  markAllRead: protectedProcedure.mutation(markAllNotificationsReadHandler),

  createConversation: protectedProcedure
    .input(conversationCreateSchema)
    .mutation(createConversationHandler),
  listConversations: protectedProcedure.query(listConversationsHandler),

  sendMessage: protectedProcedure
    .input(messageCreateSchema)
    .mutation(sendMessageHandler),
  listMessages: protectedProcedure
    .input(messageListSchema)
    .query(listMessagesHandler),
});
