import z from "zod";

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

/** Rule format of Typesense v30+. The older one is in create_analytics_rule. */
export const AnalyticsRuleV30Schema = z
  .object({
    name: z.string().trim().nonempty("Name is required"),
    type: z.enum(["popular_queries", "nohits_queries", "counter", "log"]),
    collection: z.string().nonempty("Collection is required"),
    event_type: z.enum(["search", "click", "conversion", "visit"]),
    rule_tag: optionalText,
    params: z.object({
      destination_collection: optionalText,
      limit: z.number().int().positive().optional(),
      capture_search_requests: z.boolean().optional(),
      expand_query: z.boolean().optional(),
      meta_fields: z.array(z.string()).optional(),
      counter_field: optionalText,
      weight: z.number().optional(),
    }),
  })
  .superRefine(({ type, params }, ctx) => {
    if (type !== "log" && !params.destination_collection) {
      ctx.addIssue({
        code: "custom",
        path: ["params", "destination_collection"],
        message: "Destination collection is required",
      });
    }
    const isQueryRule = type === "popular_queries" || type === "nohits_queries";
    if (isQueryRule && !params.limit) {
      ctx.addIssue({
        code: "custom",
        path: ["params", "limit"],
        message: "Limit is required and must be greater than 0",
      });
    }
    if (type === "counter" && !params.counter_field) {
      ctx.addIssue({
        code: "custom",
        path: ["params", "counter_field"],
        message: "Counter field is required for counter rules",
      });
    }
  });

export type AnalyticsRuleV30Input = z.input<typeof AnalyticsRuleV30Schema>;
export type AnalyticsRuleV30 = z.output<typeof AnalyticsRuleV30Schema>;

/** Drops options that don't apply to the rule type, which Typesense rejects. */
export const toAnalyticsRulePayload = ({
  params,
  ...rule
}: AnalyticsRuleV30) => {
  const isQueryRule =
    rule.type === "popular_queries" || rule.type === "nohits_queries";
  if (isQueryRule) {
    return {
      ...rule,
      event_type: "search",
      params: {
        destination_collection: params.destination_collection,
        limit: params.limit,
        capture_search_requests: params.capture_search_requests,
        // An empty list, because leaving it out keeps the old ones on edit.
        meta_fields: params.meta_fields ?? [],
        ...(rule.type === "popular_queries" && {
          expand_query: params.expand_query,
        }),
      },
    };
  }
  if (rule.type === "counter") {
    return {
      ...rule,
      params: {
        destination_collection: params.destination_collection,
        counter_field: params.counter_field,
        weight: params.weight,
      },
    };
  }
  if (rule.event_type === "search") {
    return {
      ...rule,
      params: {
        capture_search_requests: params.capture_search_requests,
        meta_fields: params.meta_fields ?? [],
      },
    };
  }
  return { ...rule, params: {} };
};
