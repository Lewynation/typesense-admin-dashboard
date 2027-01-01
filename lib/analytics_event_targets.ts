import { AnalyticsRuleSchema } from "typesense/lib/Typesense/AnalyticsRule";
import { AnalyticsRuleSchemaV1 } from "typesense/lib/Typesense/AnalyticsRuleV1";

/** An event name that a rule listens to, and what Typesense needs with it. */
export interface AnalyticsEventTarget {
  name: string;
  eventType: string;
  ruleType: string;
  isLegacy: boolean;
  /** With more than one, the event has to say which collection it is for. */
  collections: string[];
  /** Collection whose documents the event refers to. */
  documentCollection?: string;
  /** Typesense drops other meta fields. Undefined when it doesn't tell. */
  metaFields?: string[];
  isUserRequired: boolean;
}

/** Since v30 a rule takes events under its own name. */
export const getEventTargets = ({
  name,
  type,
  event_type,
  collection,
  params,
}: AnalyticsRuleSchema): AnalyticsEventTarget[] => {
  const isQueryRule = type === "popular_queries" || type === "nohits_queries";
  // These already count the searches themselves.
  if (isQueryRule && params?.capture_search_requests !== false) return [];
  return [
    {
      name,
      eventType: event_type,
      ruleType: type,
      isLegacy: false,
      collections: [collection],
      documentCollection: params?.destination_collection ?? collection,
      metaFields: params?.meta_fields ?? [],
      isUserRequired: type !== "counter",
    },
  ];
};

/** Before v30 a rule listed the events it takes, each with its own name. */
export const getLegacyEventTargets = ({
  type,
  params,
}: AnalyticsRuleSchemaV1): AnalyticsEventTarget[] => {
  const { meta_fields } = params as { meta_fields?: string[] };
  return (params.source.events ?? []).map((event) => ({
    name: event.name,
    eventType: event.type,
    ruleType: type,
    isLegacy: true,
    collections: params.source.collections,
    documentCollection: params.destination?.collection || undefined,
    metaFields: meta_fields,
    isUserRequired: true,
  }));
};
