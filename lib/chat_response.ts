export interface ChatSource {
  collection?: string;
  document: Record<string, unknown>;
  /** Lower is closer. Only set for vector searches. */
  vectorDistance?: number;
  textMatch?: number;
}

export interface ChatAnswer {
  answer: string;
  conversationId?: string;
  sources: ChatSource[];
  /** What Typesense searched for, when it rewrote a follow-up question. */
  rewrittenQuestion?: string;
  /** Searches that failed. The LLM still answers, but without their results. */
  searchErrors: string[];
  searchTimeMs?: number;
  /** The stream ended before Typesense sent the complete answer. */
  isCutShort: boolean;
  raw: unknown;
}

interface SearchResult {
  hits?: {
    collection?: string;
    document: Record<string, unknown>;
    vector_distance?: number;
    text_match?: number;
  }[];
  request_params?: { collection_name?: string; q?: string; first_q?: string };
  search_time_ms?: number;
  error?: string;
}

interface ResponseBody extends SearchResult {
  conversation?: { answer?: string; conversation_id?: string };
  results?: SearchResult[];
  message?: string;
}

const parseAnswer = (
  body: ResponseBody,
  streamed?: { text: string; conversationId?: string },
): ChatAnswer => {
  // Merged (union) searches have their hits at the top level.
  const results = body.results ?? [body];
  const params = results.find((r) => r.request_params)?.request_params;
  return {
    answer: body.conversation?.answer ?? streamed?.text ?? "",
    conversationId:
      body.conversation?.conversation_id ?? streamed?.conversationId,
    sources: results.flatMap((result) =>
      (result.hits ?? []).map((hit) => ({
        collection: hit.collection ?? result.request_params?.collection_name,
        document: hit.document,
        vectorDistance: hit.vector_distance,
        textMatch: hit.text_match,
      })),
    ),
    rewrittenQuestion:
      params?.first_q && params.first_q !== params.q
        ? params.first_q
        : undefined,
    searchErrors: results.flatMap((result) => result.error ?? []),
    searchTimeMs: results.find((r) => r.search_time_ms !== undefined)
      ?.search_time_ms,
    isCutShort: !!streamed && !body.conversation,
    raw: body,
  };
};

const parseJson = (text: string): ResponseBody | undefined => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

const readStream = async (
  body: ReadableStream<Uint8Array>,
  onText: (text: string) => void,
): Promise<ChatAnswer> => {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let conversationId: string | undefined;
  let final: ResponseBody | undefined;

  const handleEvent = (event: string) => {
    const data = event.replace(/^data: ?/, "").trim();
    if (!data || data === "[DONE]") return;
    const parsed = parseJson(data) as
      (ResponseBody & { conversation_id?: string }) | undefined;
    if (!parsed) return;
    if (parsed.message !== undefined) {
      conversationId = parsed.conversation_id ?? conversationId;
      text += parsed.message;
      onText(text);
    } else {
      final = parsed;
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    // An event can be split over several chunks.
    const events = (buffer + decoder.decode(value, { stream: true })).split(
      "\n\n",
    );
    buffer = events.pop() ?? "";
    events.forEach(handleEvent);
  }
  handleEvent(buffer);
  return parseAnswer(final ?? {}, { text, conversationId });
};

/** Reads a complete or a streamed answer. Throws Typesense's error message. */
export const readChatAnswer = async (
  response: Response,
  onText: (text: string) => void,
): Promise<ChatAnswer> => {
  const isStream = response.headers
    .get("content-type")
    ?.includes("text/event-stream");
  if (response.ok && isStream && response.body) {
    return readStream(response.body, onText);
  }
  const text = await response.text();
  const body = parseJson(text);
  if (!response.ok || !body) {
    throw new Error(
      body?.message || text || `Request failed with HTTP ${response.status}`,
    );
  }
  if (!body.conversation) {
    const searchError = (body.results ?? [body]).find((r) => r.error)?.error;
    throw new Error(
      searchError ??
        'Typesense returned no answer. Check that "conversation" is not turned off.',
    );
  }
  return parseAnswer(body);
};
