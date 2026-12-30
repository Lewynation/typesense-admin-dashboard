import { CollectionSchema } from "typesense/lib/Typesense/Collection";
import { SchemaField, vectorFields } from "./vector_fields";

export interface ChatSearch {
  collection?: string;
  [parameter: string]: unknown;
}

/**
 * Everything that shapes an answer, except the question. The JSON view shows
 * exactly this.
 *
 * `searches` and `union` go in the body of the request. Every other property is
 * sent in the URL, because Typesense rejects conversation parameters elsewhere.
 */
export interface ChatSettings {
  conversation_model_id?: string;
  conversation_stream?: boolean;
  union?: boolean;
  searches: ChatSearch[];
  [parameter: string]: unknown;
}

export interface ChatRequest {
  params: Record<string, string>;
  body: { searches: ChatSearch[]; union?: boolean };
}

export const EMPTY_SETTINGS: ChatSettings = { searches: [{ per_page: 5 }] };

const toParam = (value: unknown) =>
  typeof value === "object" ? JSON.stringify(value) : String(value);

export const buildChatRequest = (
  settings: ChatSettings,
  question: string,
  conversationId?: string,
): ChatRequest => {
  const { searches, union, ...common } = settings;
  const params = {
    q: question,
    conversation: true,
    conversation_id: conversationId,
    ...common,
  };
  return {
    params: Object.fromEntries(
      Object.entries(params)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) => [key, toParam(value)]),
    ),
    body: { searches, ...(union !== undefined && { union }) },
  };
};

/** Returns what is wrong with the settings, or undefined when they are fine. */
export const validateChatSettings = (value: object): string | undefined => {
  const { searches } = value as Partial<ChatSettings>;
  if (!Array.isArray(searches) || searches.length === 0) {
    return '"searches" must list at least one search';
  }
  if (searches.some((s) => typeof s !== "object" || !s || Array.isArray(s))) {
    return 'Every entry in "searches" must be an object';
  }
};

export const splitList = (value: unknown): string[] =>
  typeof value === "string"
    ? value
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
    : [];

/** Fields a question can be matched against. */
export const queryableFields = (collection: CollectionSchema) => {
  const fields = (collection.fields ?? []) as SchemaField[];
  const named = fields.filter((f) => f.index && !f.name.includes("*"));
  return {
    embedding: named.filter((f) => !!f.embed).map((f) => f.name),
    text: named
      .filter((f) => ["string", "string[]"].includes(f.type))
      .map((f) => f.name),
  };
};

/** Vectors that would be sent to the LLM, wasting most of its context. */
export const exposedVectorFields = (
  search: ChatSearch,
  collection: CollectionSchema,
) => {
  const included = splitList(search.include_fields);
  const excluded = splitList(search.exclude_fields);
  return vectorFields(collection).filter(
    (name) =>
      !excluded.includes(name) &&
      (included.length === 0 || included.includes(name)),
  );
};

/** Sensible starting point for chatting with a collection. */
export const defaultSearchFor = (collection: CollectionSchema): ChatSearch => {
  const { embedding, text } = queryableFields(collection);
  const vectors = vectorFields(collection);
  return {
    collection: collection.name,
    query_by: (embedding.length ? embedding : text).join(","),
    per_page: 5,
    ...(vectors.length && { exclude_fields: vectors.join(",") }),
  };
};

const HISTORY_FIELDS = [
  "conversation_id",
  "model_id",
  "timestamp",
  "role",
  "message",
];

export const isHistoryCollection = (collection: CollectionSchema) =>
  HISTORY_FIELDS.every((name) =>
    collection.fields?.some((field) => field.name === name),
  );

const shellQuote = (text: string) => `'${text.replace(/'/g, `'\\''`)}'`;

export const toCurl = ({ params, body }: ChatRequest) =>
  [
    `curl "$TYPESENSE_URL/multi_search?"${shellQuote(new URLSearchParams(params).toString())}`,
    `-H "X-TYPESENSE-API-KEY: $TYPESENSE_API_KEY"`,
    `-H "Content-Type: application/json"`,
    `-d ${shellQuote(JSON.stringify(body))}`,
  ].join(" \\\n  ");

export const toTypeScript = ({ params, body }: ChatRequest) => {
  const typed = {
    ...params,
    conversation: params.conversation === "true",
    ...(params.conversation_stream && {
      conversation_stream: params.conversation_stream === "true",
    }),
  };
  return `const response = await client.multiSearch.perform(
  ${JSON.stringify(body, null, 2).replace(/\n/g, "\n  ")},
  ${JSON.stringify(typed, null, 2).replace(/\n/g, "\n  ")},
);`;
};
