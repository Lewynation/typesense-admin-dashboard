import { CreateCollectionField } from "@/zod/create_collection";

/** API properties that the collection form manages itself. */
const MANAGED_PROPERTIES = new Set([
  "name",
  "type",
  "optional",
  "facet",
  "index",
  "sort",
  "infix",
  "locale",
  "stem",
  "stem_dictionary",
  "num_dim",
  "vec_dist",
  "range_index",
  "store",
  "reference",
  "truncate_len",
  "track_missing_values",
  "embed",
]);

type AdvancedFormSettings = Pick<
  CreateCollectionField,
  | "stemDictionary"
  | "vectorDistance"
  | "reference"
  | "truncateLength"
  | "trackMissingValues"
  | "otherSettings"
>;

export const advancedSettingsFromApi = (
  field: object,
): AdvancedFormSettings => {
  const api = field as Record<string, unknown>;
  const other = Object.fromEntries(
    Object.entries(api).filter(([key]) => !MANAGED_PROPERTIES.has(key)),
  );
  return {
    // The API reports unset strings as "".
    stemDictionary: (api.stem_dictionary as string) || undefined,
    vectorDistance: (api.vec_dist as string) || undefined,
    reference: (api.reference as string) || undefined,
    truncateLength: api.truncate_len as number | undefined,
    trackMissingValues: api.track_missing_values as boolean | undefined,
    otherSettings: Object.keys(other).length ? other : undefined,
  };
};

/** Only includes what is set, so older servers never see newer options. */
export const advancedSettingsToApi = (field: AdvancedFormSettings) => ({
  ...field.otherSettings,
  ...(field.stemDictionary && { stem_dictionary: field.stemDictionary }),
  ...(field.vectorDistance && { vec_dist: field.vectorDistance }),
  ...(field.reference && { reference: field.reference }),
  ...(field.truncateLength !== undefined && {
    truncate_len: field.truncateLength,
  }),
  ...(field.trackMissingValues !== undefined && {
    track_missing_values: field.trackMissingValues,
  }),
});
