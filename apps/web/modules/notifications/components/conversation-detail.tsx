"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Input } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { useSession } from "@/lib/auth/use-session";

export function ConversationDetail({
  conversationId,
}: {
  conversationId: string;
}) {
  const { user } = useSession();
  const [body, setBody] = useState("");
  const messages = trpc.notification.listMessages.useQuery({
    conversationId,
    page: 1,
    pageSize: 50,
  });

  const send = trpc.notification.sendMessage.useMutation({
    onSuccess() {
      setBody("");
      messages.refetch();
    },
  });

  if (messages.isLoading) {
    return (
      <div className="p-6">
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  }

  if (messages.error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
        {messages.error.message}
      </div>
    );
  }

  const msgList = messages.data?.messages ?? [];
  const currentUserId = user?.id;

  return (
    <div className="flex flex-col h-full">
      <header className="border-b border-border bg-card px-6 py-4 flex items-center justify-between">
        <Link href="/messages" className="text-sm text-muted-foreground hover:text-foreground">
          Back to messages
        </Link>
        <span className="text-xs font-medium text-muted-foreground">
          {msgList.length} message{msgList.length === 1 ? "" : "s"}
        </span>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {msgList.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center">
            <p className="text-sm text-muted-foreground">
              No messages yet. Start the conversation.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {msgList.map((message) => {
              const isMine = message.senderId === currentUserId;
              const time = new Date(message.createdAt).toLocaleTimeString(
                [],
                { hour: "2-digit", minute: "2-digit" }
              );
              const bubbleClass = isMine
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground";
              const metaClass = isMine
                ? "text-primary-foreground/60"
                : "text-muted-foreground/60";

              return (
                <div
                  key={message.id}
                  className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-4 py-2 text-sm ${bubbleClass}`}
                  >
                    {message.body}
                    <p className={`text-[10px] mt-1 text-right ${metaClass}`}>
                      {message.sender.name ?? "You"} · {time}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-border bg-card p-4">
        <form
          className="flex items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!body.trim()) return;
            send.mutate({ conversationId, body });
          }}
        >
          <Input
            className="flex-1"
            placeholder="Type a message…"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            disabled={send.isPending}
          />
          <Button
            disabled={send.isPending || !body.trim()}
            onClick={(event) => {
              event.preventDefault();
              if (!body.trim()) return;
              send.mutate({ conversationId, body });
            }}
          >
            Send
          </Button>
        </form>
        {send.error ? (
          <p className="mt-2 text-xs text-destructive">
            {send.error.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
