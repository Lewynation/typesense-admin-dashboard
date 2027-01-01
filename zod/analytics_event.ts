import z from "zod";
import { AnalyticsEventCreateSchema } from "typesense/lib/Typesense/AnalyticsEvent";
import { AnalyticsEventTarget } from "@/lib/analytics_event_targets";

const text = z.string().trim();

const parseDocumentIds = (value: string) =>
  value
    .split("\n")
    .map((id) => id.trim())
    .filter(Boolean);

/** Typesense never answers when one of these values is not a string. */
const ExtraDataSchema = z.record(z.string(), z.string());

const parseExtraData = (value: string) => {
  if (!value) return {};
  try {
    return ExtraDataSchema.safeParse(JSON.parse(value)).data;
  } catch {
    return undefined;
  }
};

/** What is required depends on the rule that receives the event. */
export const createAnalyticsEventSchema = (target: AnalyticsEventTarget) =>
  z
    .object({
      q: text,
      user_id: text,
      document_ids: text,
      collection: text,
      filter_by: text,
      analytics_tag: text,
      extra_data: text,
    })
    .superRefine((event, ctx) => {
      const addIssue = (path: keyof typeof event, message: string) =>
        ctx.addIssue({ code: "custom", path: [path], message });

      if (target.isUserRequired && !event.user_id) {
        addIssue("user_id", "User id is required");
      }
      if (target.collections.length > 1 && !event.collection) {
        addIssue("collection", "Collection is required");
      }
      if (target.eventType === "search") {
        if (!event.q) addIssue("q", "Search query is required");
        return;
      }
      const documentIds = parseDocumentIds(event.document_ids);
      if (documentIds.length === 0) {
        addIssue("document_ids", "Document id is required");
      }
      if (target.eventType === "custom") {
        if (documentIds.length > 1) {
          addIssue("document_ids", "Custom events take a single document id");
        }
        if (!parseExtraData(event.extra_data)) {
          addIssue(
            "extra_data",
            "Extra data must be a JSON object with text values",
          );
        }
      }
    });

export type AnalyticsEventFields = z.infer<
  ReturnType<typeof createAnalyticsEventSchema>
>;

export const toAnalyticsEventPayload = (
  target: AnalyticsEventTarget,
  event: AnalyticsEventFields,
): AnalyticsEventCreateSchema => {
  const isCustom = target.eventType === "custom";
  const data: Record<string, unknown> = isCustom
    ? { ...parseExtraData(event.extra_data) }
    : {};

  if (event.user_id) data.user_id = event.user_id;
  if (target.collections.length > 1) data.collection = event.collection;

  if (target.eventType === "search") {
    data.q = event.q;
    if (event.filter_by) data.filter_by = event.filter_by;
    if (event.analytics_tag) data.analytics_tag = event.analytics_tag;
  } else {
    const documentIds = parseDocumentIds(event.document_ids);
    if (documentIds.length > 1) data.doc_ids = documentIds;
    else data.doc_id = documentIds[0];
    // Before v30 only custom events called this "query".
    if (event.q) data[target.isLegacy && !isCustom ? "q" : "query"] = event.q;
  }

  return {
    name: target.name,
    // v30 reads the event type from the rule.
    ...(target.isLegacy && { type: target.eventType }),
    data,
  };
};
