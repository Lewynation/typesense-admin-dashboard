import z from "zod";

const BaseNLSearchModel = z.object({
  id: z.string().nonempty(),
  max_bytes: z.number(),
  system_prompt: z.string().optional(),
});

const OpenAiNLSearchModelSchema = BaseNLSearchModel.extend({
  type: z.literal("openai"),
  model_name: z.string().startsWith("openai"),
  api_key: z.string().nonempty(),
  temperature: z.number().optional(),
});

const AzureNLSearchModelSchema = BaseNLSearchModel.extend({
  type: z.literal("azure"),
  model_name: z.string().startsWith("azure"),
  api_key: z.string().nonempty(),
  url: z.string().nonempty(),
  temperature: z.number().optional(),
});

const CloudflareWorkersNLSearchModelSchema = BaseNLSearchModel.extend({
  type: z.literal("cloudflare"),
  model_name: z.string().startsWith("cloudflare"),
  api_key: z.string().nonempty(),
  account_id: z.string().nonempty(),
});

const VLLMNLSearchModelSchema = BaseNLSearchModel.extend({
  type: z.literal("vllm"),
  model_name: z.string().startsWith("vllm"),
  api_url: z.string().nonempty(),
  temperature: z.number().optional(),
});

const GoogleGeminiNLSearchModelSchema = BaseNLSearchModel.extend({
  type: z.literal("google"),
  api_key: z.string(),
  model_name: z.string().startsWith("google"),
  temperature: z.number().optional(),
  top_p: z.number().optional(),
  top_k: z.number().optional(),
  stop_sequences: z.array(z.string()).optional(),
  api_version: z.string().optional(),
});

const GCPVertexNLSearchModelSchema = BaseNLSearchModel.extend({
  type: z.literal("gcp"),
  model_name: z.string().startsWith("gcp"),
  temperature: z.number().optional(),
  project_id: z.string().nonempty(),
  // Either all four OAuth values or a service account. Checked below.
  access_token: z.string().optional(),
  refresh_token: z.string().optional(),
  client_id: z.string().optional(),
  client_secret: z.string().optional(),
  service_account: z
    .object({ client_email: z.string(), private_key: z.string() })
    .optional(),
  region: z.string().optional(),
  top_p: z.number().optional(),
  top_k: z.number().optional(),
  max_output_tokens: z.number().optional(),
});

const OAUTH_FIELDS = [
  "access_token",
  "refresh_token",
  "client_id",
  "client_secret",
] as const;

export const LocalNLSearchModelSchema = z
  .discriminatedUnion("type", [
    AzureNLSearchModelSchema,
    OpenAiNLSearchModelSchema,
    CloudflareWorkersNLSearchModelSchema,
    VLLMNLSearchModelSchema,
    GoogleGeminiNLSearchModelSchema,
    GCPVertexNLSearchModelSchema,
  ])
  .superRefine((model, ctx) => {
    if (model.type !== "gcp") return;
    const required = model.service_account
      ? (["client_email", "private_key"] as const).map((key) => ({
          path: ["service_account", key],
          value: model.service_account?.[key],
        }))
      : OAUTH_FIELDS.map((key) => ({ path: [key], value: model[key] }));
    for (const { path, value } of required) {
      if (!value) {
        ctx.addIssue({ code: "custom", path, message: "Required" });
      }
    }
  });

export const NLSearchModelTypeSchema = z.enum([
  "vllm",
  "openai",
  "azure",
  "cloudflare",
  "google",
  "gcp",
]);
export type NLSearchModelType = z.infer<typeof NLSearchModelTypeSchema>;

export type LocalNLSearchModel = z.infer<typeof LocalNLSearchModelSchema>;
