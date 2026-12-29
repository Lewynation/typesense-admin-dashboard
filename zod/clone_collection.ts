import z from "zod";

export const CloneCollectionSchema = z.object({
  newCollectionName: z.string().nonempty(),
  copyDocuments: z.boolean().optional(),
});

export type CloneCollectionSchemaFormFields = z.infer<
  typeof CloneCollectionSchema
>;
