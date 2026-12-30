import {
  buildChatRequest,
  ChatRequest,
  ChatSettings,
} from "@/lib/chat_request";
import { ChatAnswer, readChatAnswer } from "@/lib/chat_response";
import { useRef, useState } from "react";

export interface ChatTurn {
  key: string;
  question: string;
  status: "running" | "done" | "stopped" | "failed";
  /** What has arrived so far, or the whole answer once done. */
  text: string;
  error?: string;
  elapsedMs?: number;
  request?: ChatRequest;
  /** Missing for turns loaded from the history, which only stores the text. */
  answer?: ChatAnswer;
}

export interface ActiveConversation {
  id: string;
  /** Typesense only finds a conversation in the collection that stores it. */
  historyCollection: string;
}

const describeError = (error: unknown) => {
  if (!(error instanceof Error)) return "The question failed";
  // Typesense's own message doesn't say why.
  if (error.message.includes("`conversation_id` is invalid")) {
    return "Typesense can't continue this conversation. Either its messages have expired, or it was started with a different API key (v31 and newer only accept the original key). If you only just got an answer, try again in a moment. Otherwise, start a new chat.";
  }
  return error.message;
};

export const useChat = (serverId: string, onAnswered: () => void) => {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [conversation, setConversation] = useState<ActiveConversation>();
  const abortController = useRef<AbortController>(undefined);
  const isRunning = turns.some(({ status }) => status === "running");

  const updateTurn = (key: string, change: Partial<ChatTurn>) =>
    setTurns((all) =>
      all.map((turn) => (turn.key === key ? { ...turn, ...change } : turn)),
    );

  const ask = async (
    question: string,
    settings: ChatSettings,
    model: { history_collection?: string },
    previousTurns = turns,
  ) => {
    const historyCollection = model.history_collection ?? "";
    const continues = conversation?.historyCollection === historyCollection;
    const request = buildChatRequest(
      settings,
      question,
      continues ? conversation.id : undefined,
    );
    const key = crypto.randomUUID();
    const controller = new AbortController();
    abortController.current = controller;
    setTurns([
      ...(continues || !conversation ? previousTurns : []),
      {
        key,
        question,
        status: "running",
        text: "",
        request,
      },
    ]);
    const startedAt = performance.now();
    const elapsed = () => Math.round(performance.now() - startedAt);
    try {
      const response = await fetch(`/api/typesense/server/${serverId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal: controller.signal,
      });
      const answer = await readChatAnswer(response, (text) => {
        if (!controller.signal.aborted) updateTurn(key, { text });
      });
      if (controller.signal.aborted) return;
      updateTurn(key, {
        status: "done",
        text: answer.answer,
        answer,
        elapsedMs: elapsed(),
      });
      if (answer.conversationId) {
        setConversation({ id: answer.conversationId, historyCollection });
      }
      onAnswered();
    } catch (error) {
      if (controller.signal.aborted) return;
      updateTurn(key, {
        status: "failed",
        error: describeError(error),
        elapsedMs: elapsed(),
      });
    }
  };

  const stop = () => {
    abortController.current?.abort();
    setTurns((all) =>
      all.map((turn) =>
        turn.status === "running" ? { ...turn, status: "stopped" } : turn,
      ),
    );
  };

  /** Shows a stored conversation, or an empty chat. */
  const open = (
    opened?: ActiveConversation,
    messages: { question: string; answer: string }[] = [],
  ) => {
    abortController.current?.abort();
    setConversation(opened);
    setTurns(
      messages.map(({ question, answer }, index) => ({
        key: `${opened?.id}-${index}`,
        question,
        status: "done",
        text: answer,
      })),
    );
  };

  return { turns, conversation, isRunning, ask, stop, open };
};
