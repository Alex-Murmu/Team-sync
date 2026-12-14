"use client";

import Link from "next/link";
import { Bell, ChevronRight } from "lucide-react";
import { Badge, Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { formatJobDate } from "@/modules/jobs/lib/job";

const TYPE_LABEL: Record<string, string> = {
  APPLICATION: "Application",
  MESSAGE: "Message",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  SYSTEM: "System",
};

export function NotificationsList() {
  const utils = trpc.useUtils();
  const notifications = trpc.notification.list.useQuery({
    unreadOnly: false,
    page: 1,
    pageSize: 25,
  });
  const markRead = trpc.notification.markRead.useMutation({
    onSuccess() {
      utils.notification.list.invalidate();
    },
  });
  const markAllRead = trpc.notification.markAllRead.useMutation({
    onSuccess() {
      utils.notification.list.invalidate();
    },
  });

  const list = notifications.data?.notifications ?? [];
  const unread = notifications.data?.unread ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Notifications
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {unread > 0 ? `${unread} unread` : "No unread notifications"}
          </p>
        </div>
        {unread > 0 ? (
          <Button
            variant="outline"
            disabled={markAllRead.isPending}
            onClick={() => {
              markAllRead.mutate();
            }}
          >
            Mark all as read
          </Button>
        ) : null}
      </div>

      {notifications.isLoading ? (
        <div className="space-y-3 p-6">
          <div className="h-16 animate-pulse rounded-lg bg-muted" />
          <div className="h-16 animate-pulse rounded-lg bg-muted" />
        </div>
      ) : notifications.error ? (
        <p className="px-6 py-8 text-sm text-destructive" role="alert">
          {notifications.error.message}
        </p>
      ) : list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <Bell className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground" />
          <h3 className="mt-4 font-semibold text-foreground">No notifications</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            You&apos;re all caught up. New activity will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {list.map((notification) => (
            <li
              key={notification.id}
              className={`flex items-start gap-4 px-6 py-4 transition-colors hover:bg-muted/30 ${
                !notification.read ? "bg-muted/20" : ""
              }`}
            >
              <div className="mt-0.5 flex size-5 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Bell size={3} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-foreground">
                    {TYPE_LABEL[notification.type] ?? notification.type}
                  </p>
                  {!notification.read ? (
                    <Badge variant="outline">
                      New
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-foreground leading-relaxed">
                  {notification.body}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatJobDate(notification.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => markRead.mutate({ notificationId: notification.id })}
                  disabled={markRead.isPending}
                >
                  <ChevronRight size={3} />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function NotificationBell() {
  const { data } = trpc.notification.list.useQuery({
    unreadOnly: true,
    page: 1,
    pageSize: 5,
  });
  const unread = data?.unread ?? 0;

  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="relative"
    >
      <Link href="/notifications">
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute top-0 right-0 flex size-2 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px]">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Link>
    </Button>
  );
}
