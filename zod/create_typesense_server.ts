import { z } from "zod";

export const CreateTypesenseServerSchema = z.object({
  name: z.string().nonempty("Name is required"),
  protocol: z.enum(["http", "https"]).nullish(),
  host: z.string().nonempty("A host is required"),
  port: z.number().positive().nullish(),
  path: z.string().nullish(),
  apiKey: z.string().nonempty("An API Key is required"),
});

export type CreateTypesenseServerFormFields = z.infer<
  typeof CreateTypesenseServerSchema
>;

export const EditTypesenseServerSchema = CreateTypesenseServerSchema.extend({
  protocol: z.enum(["http", "https"]),
  apiKey: z.string(),
});

export type EditTypesenseServerFormFields = z.infer<
  typeof EditTypesenseServerSchema
>;

export interface ITypesenseAuthData {
  apiKey: string;
  protocol: string;
  port: number;
  host: string;
  path: string;
}
