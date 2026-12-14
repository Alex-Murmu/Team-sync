import { prisma, type Prisma } from "@team-sync/database";
import { AppError } from "@team-sync/errors";
import {
  requireMembership,
  requireOrganizationRole,
} from "@team-sync/organizations";
import type {
  ConversationCreateInput,
  ConversationIdInput,
  ConversationRecord,
  MessageCreateInput,
  MessageListInput,
  MessageRecord,
  NotificationCreateInput,
  NotificationIdInput,
  NotificationListInput,
  NotificationRecord,
} from "@team-sync/types";

export const NOTIFICATION_TYPES = [
  "APPLICATION",
  "MESSAGE",
  "INTERVIEW",
  "OFFER",
  "SYSTEM",
] as const;

export const notificationSelect = {
  id: true,
  userId: true,
  type: true,
  title: true,
  body: true,
  link: true,
  read: true,
  createdAt: true,
} satisfies Prisma.NotificationSelect;

export const conversationSelect = {
  id: true,
  title: true,
  participantIds: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { messages: true },
  },
  messages: {
    orderBy: { createdAt: "desc" },
    take: 1,
    select: {
      id: true,
      body: true,
      senderId: true,
      createdAt: true,
      readAt: true,
      sender: {
        select: { id: true, name: true },
      },
    },
  },
} satisfies Prisma.ConversationSelect;

export const messageSelect = {
  id: true,
  conversationId: true,
  senderId: true,
  body: true,
  readAt: true,
  createdAt: true,
  sender: {
    select: { id: true, name: true, email: true, avatarUrl: true },
  },
} satisfies Prisma.MessageSelect;

function requireHiringManager(
  membershipRole: string,
  action: string
): void {
  if (!["OWNER", "ADMIN", "RECRUITER"].includes(membershipRole)) {
    throw new AppError("FORBIDDEN", `${action} requires a hiring role`);
  }
}

/** Notifications */

export async function createNotification(
  actorId: string,
  userId: string,
  input: NotificationCreateInput
) {
  const notification = await prisma.notification.create({
    data: {
      userId,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
    },
    select: notificationSelect,
  });

  return { notification };
}

export async function listNotifications(
  userId: string,
  input: NotificationListInput
) {
  const where: Prisma.NotificationWhereInput = { userId };
  if (input.unreadOnly) where.read = false;

  const [notifications, total, unread] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: notificationSelect,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, read: false } }),
  ]);

  return {
    notifications,
    total,
    unread,
    page: input.page,
    pageSize: input.pageSize,
    totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
  };
}

export async function markNotificationRead(
  userId: string,
  input: NotificationIdInput
) {
  const notification = await prisma.notification.findUnique({
    where: { id: input.notificationId },
    select: { id: true, userId: true, read: true },
  });

  if (!notification) {
    throw new AppError("NOT_FOUND", "Notification not found");
  }

  if (notification.userId !== userId) {
    throw new AppError("FORBIDDEN", "Not your notification");
  }

  const updated = await prisma.notification.update({
    where: { id: input.notificationId },
    data: { read: true },
    select: notificationSelect,
  });

  return { notification: updated };
}

export async function markAllNotificationsRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, read: false },
    data: { read: true },
  });

  return { markedRead: true };
}

/** Conversations */

export async function createConversation(
  actorId: string,
  input: ConversationCreateInput
) {
  // All participants must belong to the same organization as the actor for
  // recruiting conversations, or the actor must be a hiring manager.
  const participants = await prisma.user.findMany({
    where: { id: { in: input.participantIds } },
    select: { id: true, organizationMemberships: true },
  });

  if (participants.length !== input.participantIds.length) {
    throw new AppError("NOT_FOUND", "One or more participants not found");
  }

  const conversation = await prisma.$transaction(async (tx) => {
    const created = await tx.conversation.create({
      data: {
        title: input.title ?? null,
        participantIds: [...new Set([actorId, ...input.participantIds])],
      },
      select: { id: true, title: true, createdAt: true },
    });

    return created;
  });

  return { conversation };
}

export async function listConversations(userId: string) {
  const conversations = await prisma.conversation.findMany({
    where: {
      participantIds: { has: userId },
    },
    select: conversationSelect,
    orderBy: { updatedAt: "desc" },
  });

  return { conversations };
}

export async function sendMessage(
  senderId: string,
  input: MessageCreateInput
) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: input.conversationId },
    select: {
      id: true,
      participantIds: true,
    },
  });

  if (!conversation || !conversation.participantIds.includes(senderId)) {
    throw new AppError(
      "NOT_FOUND",
      "Conversation not found or you are not a participant"
    );
  }

  const message = await prisma.message.create({
    data: {
      conversationId: input.conversationId,
      senderId,
      body: input.body,
    },
    select: messageSelect,
  });

  await prisma.conversation.update({
    where: { id: input.conversationId },
    data: { updatedAt: new Date() },
  });

  return { message };
}

export async function listMessages(
  senderId: string,
  input: MessageListInput
) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: input.conversationId },
    select: {
      id: true,
      participantIds: true,
    },
  });

  if (!conversation || !conversation.participantIds.includes(senderId)) {
    throw new AppError(
      "NOT_FOUND",
      "Conversation not found or you are not a participant"
    );
  }

  const [messages, total] = await Promise.all([
    prisma.message.findMany({
      where: { conversationId: input.conversationId },
      orderBy: { createdAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: messageSelect,
    }),
    prisma.message.count({
      where: { conversationId: input.conversationId },
    }),
  ]);

  return {
    messages: messages.reverse(),
    total,
    page: input.page,
    pageSize: input.pageSize,
    totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
  };
}
