"use client";

import {
  deleteDocumentsByFilter,
  getConversation,
  getHistoryMessages,
} from "@/actions";
import ConfirmButton from "@/components/shared/confirm_button";
import { Button } from "@/components/ui/button";
import { CircularSpinner } from "@/components/ui/circular_spinner";
import { Input } from "@/components/ui/input";
import { pairMessages, summarizeConversations } from "@/lib/chat_history";
import { unwrapServerAction } from "@/lib/unwrap_server_action";
import { useState } from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { ConversationModelSchema } from "typesense/lib/Typesense/ConversationModel";
import { ActiveConversation } from "./use_chat";

export const historyKey = (serverId: string, historyCollection?: string) =>
  historyCollection && `/server/${serverId}/chat-history/${historyCollection}`;

const describeTtl = (seconds: number) => {
  if (seconds >= 172_800) return `${Math.round(seconds / 86_400)} days`;
  if (seconds >= 7200) return `${Math.round(seconds / 3600)} hours`;
  if (seconds >= 120) return `${Math.round(seconds / 60)} minutes`;
  return `${seconds} seconds`;
};

const ConversationList = ({
  serverId,
  model,
  activeId,
  onOpen,
}: {
  serverId: string;
  model?: ConversationModelSchema;
  activeId?: string;
  onOpen: (
    conversation?: ActiveConversation,
    messages?: { question: string; answer: string }[],
  ) => void;
}) => {
  const historyCollection = model?.history_collection;
  const [filter, setFilter] = useState("");
  const [pages, setPages] = useState(1);
  const key = historyKey(serverId, historyCollection);
  const { data, error, isLoading, mutate } = useSWR(
    key && [key, pages],
    async () => {
      const loaded = await Promise.all(
        Array.from({ length: pages }, (_, index) =>
          unwrapServerAction(
            getHistoryMessages(serverId, historyCollection!, index + 1),
          ),
        ),
      );
      return {
        conversations: summarizeConversations(
          loaded.flatMap((p) => p.messages),
        ),
        nextPage: loaded[loaded.length - 1].hasMore ? pages + 1 : undefined,
      };
    },
    { keepPreviousData: true },
  );
  const shown = data?.conversations.filter(({ text }) =>
    text.includes(filter.trim().toLowerCase()),
  );

  const load = async (id: string) => {
    const result = await getConversation(serverId, historyCollection!, id);
    if (!result.success) {
      toast.error("Couldn't open the conversation", {
        description: result.error,
      });
      return;
    }
    return result.value;
  };

  const handleOpen = async (id: string) => {
    const messages = await load(id);
    if (messages) {
      onOpen(
        { id, historyCollection: historyCollection! },
        pairMessages(messages),
      );
    }
  };

  const handleExport = async (id: string) => {
    const messages = await load(id);
    if (!messages) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(messages, null, 2)], {
        type: "application/json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `conversation-${id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = (id: string) =>
    toast.promise(
      unwrapServerAction(
        deleteDocumentsByFilter(
          serverId,
          historyCollection!,
          `conversation_id:=\`${id}\``,
        ),
      ).then(() => {
        if (id === activeId) onOpen();
        return mutate();
      }),
      {
        loading: "Deleting conversation",
        success: "Conversation deleted",
        error: (e) => (e instanceof Error ? e.message : "Deleting failed"),
      },
    );

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <Button className="font-mono" onClick={() => onOpen()}>
        New chat
      </Button>
      <Input
        aria-label="Filter conversations"
        className="font-mono"
        placeholder="Filter conversations"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />
      {isLoading && <CircularSpinner size={20} />}
      {error && (
        <p className="font-mono text-xs wrap-anywhere text-destructive">
          Couldn&apos;t load past conversations. {error.message}
        </p>
      )}
      <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {shown?.map(({ id, title, modelId, lastMessageAt }) => (
          <li
            key={id}
            className={`rounded-lg border p-2 font-mono ${id === activeId ? "border-primary bg-accent" : "border-transparent hover:bg-accent/50"}`}
          >
            <button
              type="button"
              className="w-full cursor-pointer text-left"
              onClick={() => handleOpen(id)}
            >
              <span className="line-clamp-2 text-sm wrap-anywhere">
                {title}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {new Date(lastMessageAt * 1000).toLocaleString()} · {modelId}
              </span>
            </button>
            {id === activeId && (
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="font-mono"
                  onClick={() => handleExport(id)}
                >
                  Export
                </Button>
                <ConfirmButton
                  label="Delete"
                  variant="outline"
                  title="Delete this conversation?"
                  description={`Its messages are deleted from the "${historyCollection}" collection. This can't be undone.`}
                  onConfirm={() => handleDelete(id)}
                />
              </div>
            )}
          </li>
        ))}
        {shown?.length === 0 && (
          <li className="p-2 font-mono text-sm text-muted-foreground">
            {filter ? "No conversation matches." : "No past conversations."}
          </li>
        )}
        {data?.nextPage && (
          <li>
            <Button
              variant="ghost"
              className="w-full font-mono"
              onClick={() => {
                setPages(data.nextPage!);
              }}
            >
              Load older
            </Button>
          </li>
        )}
      </ul>
      {model && (
        <p className="font-mono text-xs text-muted-foreground">
          Typesense deletes messages after {describeTtl(model.ttl ?? 86_400)}.
          Edit the model&apos;s TTL to keep them longer.
        </p>
      )}
    </div>
  );
};

export default ConversationList;
