export interface HistoryMessage {
  id: string;
  conversation_id: string;
  model_id: string;
  role: "user" | "assistant";
  message: string;
  timestamp: number;
}

export interface ConversationSummary {
  id: string;
  modelId: string;
  title: string;
  lastMessageAt: number;
  text: string;
}

/** Timestamps are in whole seconds, so the ids Typesense counts up break ties. */
export const byAge = (a: HistoryMessage, b: HistoryMessage) =>
  a.timestamp - b.timestamp || Number(a.id) - Number(b.id) || 0;

export const summarizeConversations = (
  messages: HistoryMessage[],
): ConversationSummary[] => {
  const conversations = Map.groupBy(messages, (m) => m.conversation_id);
  return [...conversations]
    .map(([id, unsorted]) => {
      const sorted = [...unsorted].sort(byAge);
      const last = sorted[sorted.length - 1];
      return {
        id,
        modelId: last.model_id,
        title: (sorted.find((m) => m.role === "user") ?? last).message,
        lastMessageAt: last.timestamp,
        text: sorted.map((m) => m.message.toLowerCase()).join("\n"),
      };
    })
    .sort((a, b) => b.lastMessageAt - a.lastMessageAt);
};

/** Pairs every question with the answer that follows it. */
export const pairMessages = (messages: HistoryMessage[]) => {
  const pairs: { question: string; answer: string }[] = [];
  for (const { role, message } of [...messages].sort(byAge)) {
    const last = pairs[pairs.length - 1];
    if (role === "user") pairs.push({ question: message, answer: "" });
    else if (last) last.answer = message;
  }
  return pairs;
};
