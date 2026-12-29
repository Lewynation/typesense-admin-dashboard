import { AnalyticsRuleSchema } from "typesense/lib/Typesense/AnalyticsRule";
import { AnalyticsRuleSchemaV1 } from "typesense/lib/Typesense/AnalyticsRuleV1";
import { DebugResponseSchema } from "typesense/lib/Typesense/Debug";
import { StatsResponse } from "typesense/lib/Typesense/Stats";

/** v30 changed the shape of analytics rules, so results carry their format. */
export type AnalyticsRules =
  | { format: "legacy"; rules: AnalyticsRuleSchemaV1[] }
  | { format: "v30"; rules: AnalyticsRuleSchema[] };

export type AnalyticsRule =
  | { format: "legacy"; rule: AnalyticsRuleSchemaV1 }
  | { format: "v30"; rule: AnalyticsRuleSchema };

/** A section is null when the API key can't read it. See `errors`. */
export interface ServerOverview {
  health: { ok: boolean; resource_error?: string } | null;
  debug: DebugResponseSchema | null;
  metrics: Record<string, string> | null;
  // The ratio is returned by the API but missing from the client's types.
  stats: (StatsResponse & { cache_hit_ratio?: number }) | null;
  errors: string[];
}
