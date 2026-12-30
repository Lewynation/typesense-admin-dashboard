import { CollectionSchema } from "typesense/lib/Typesense/Collection";

export type SchemaField = NonNullable<CollectionSchema["fields"]>[number] & {
  embed?: object;
};

const isVector = (field: SchemaField) =>
  field.type === "float[]" && (!!field.embed || !!field.num_dim);

/** Names of the fields that hold embeddings. */
export const vectorFields = (collection: CollectionSchema) =>
  ((collection.fields ?? []) as SchemaField[])
    .filter(isVector)
    .map((field) => field.name);
