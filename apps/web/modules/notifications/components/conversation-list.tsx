"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Button } from "@team-sync/ui";

import { trpc } from "@/lib/trpc/react";
import { formatJobDate } from "@/modules/jobs/lib/job";

export function ConversationList() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [participantEmails, setParticipantEmails] = useState("");

  const conversations = trpc.notification.listConversations.useQuery();
  const create = trpc.notification.createConversation.useMutation({
    onSuccess() {
      setOpen(false);
      setTitle("");
      setParticipantEmails("");
    },
  });

  const pending = create.isPending;
  const list = conversations.data?.conversations ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Messages
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Message hiring teams and candidates.
          </p>
        </div>
        <Button
          onClick={() => setOpen(true)}
          disabled={pending}
        >
          New conversation
        </Button>
      </div>

      {list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <h3 className="font-semibold text-foreground">No conversations yet</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Start a conversation with a hiring team or candidate.
          </p>
          <Button onClick={() => setOpen(true)} className="mt-4">
            New conversation
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {list.map((conversation) => {
            const last = conversation.messages[0];
            return (
              <li key={conversation.id} className="px-6 py-4">
                <Link
                  className="block hover:bg-muted/30"
                  href={`/messages/${conversation.id}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
                      {conversation.title?.[0]?.toUpperCase() ?? "C"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">
                        {conversation.title ?? "Conversation"}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground truncate">
                        {last?.body ?? "No messages yet"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-foreground">
                        {last ? formatJobDate(last.createdAt) : "—"}
                      </p>
                      <Badge variant="secondary">
                        {conversation._count.messages}
                      </Badge>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div
            className="fixed inset-0 z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md rounded-xl border border-border bg-card p-6">
              <h3 className="font-semibold text-foreground mb-4">
                New conversation
              </h3>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground block">
                    Title
                  </label>
                  <input
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="e.g. Senior Platform Engineer role"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground block">
                    Participant emails
                  </label>
                  <input
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    value={participantEmails}
                    onChange={(event) => setParticipantEmails(event.target.value)}
                    placeholder="recruiter@company.com, candidate@example.com"
                  />
                  <p className="text-xs text-muted-foreground">
                    Comma-separated email addresses.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex items-center justify-end gap-3">
                <Button
                  onClick={() => setOpen(false)}
                  variant="outline"
                >
                  Cancel
                </Button>
                <Button
                  disabled={pending || !participantEmails.trim()}
                  onClick={() => {
                    const ids = participantEmails
                      .split(",")
                      .map((e) => e.trim())
                      .filter(Boolean);
                    create.mutate({ title, participantIds: ids });
                  }}
                >
                  {pending ? "Creating…" : "Create"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
