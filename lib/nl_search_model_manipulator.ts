import { LocalNLSearchModel } from "@/zod/create_nl_search_model";
import {
  NLSearchModelCreateSchema,
  NLSearchModelSchema,
} from "typesense/lib/Typesense/NLSearchModels";

export const apiToLocalNLSearchModel = (
  nlSearchModelSchema: NLSearchModelSchema,
): LocalNLSearchModel | NLSearchModelSchema => {
  const modelName = nlSearchModelSchema.model_name;
  const provider = modelName.split("/")[0];
  // Supported by v30+ but missing from the client's types.
  const { url: azureUrl, service_account } = nlSearchModelSchema as {
    url?: string;
    service_account?: { client_email: string; private_key: string };
  };

  if (provider === "openai") {
    return {
      type: "openai",
      model_name: nlSearchModelSchema.model_name,
      id: nlSearchModelSchema.id,
      api_key: nlSearchModelSchema.api_key,
      system_prompt: nlSearchModelSchema.system_prompt,
      max_bytes: nlSearchModelSchema.max_bytes,
      temperature: nlSearchModelSchema.temperature,
    };
  } else if (provider === "azure") {
    return {
      type: "azure",
      model_name: nlSearchModelSchema.model_name,
      id: nlSearchModelSchema.id,
      api_key: nlSearchModelSchema.api_key,
      url: azureUrl ?? "",
      system_prompt: nlSearchModelSchema.system_prompt,
      max_bytes: nlSearchModelSchema.max_bytes,
      temperature: nlSearchModelSchema.temperature,
    };
  } else if (provider === "cloudflare") {
    return {
      type: "cloudflare",
      model_name: nlSearchModelSchema.model_name,
      id: nlSearchModelSchema.id,
      api_key: nlSearchModelSchema.api_key,
      system_prompt: nlSearchModelSchema.system_prompt,
      max_bytes: nlSearchModelSchema.max_bytes,
      account_id: nlSearchModelSchema.account_id,
    };
  } else if (provider === "google") {
    return {
      type: "google",
      model_name: nlSearchModelSchema.model_name,
      id: nlSearchModelSchema.id,
      api_key: nlSearchModelSchema.api_key,
      system_prompt: nlSearchModelSchema.system_prompt,
      max_bytes: nlSearchModelSchema.max_bytes,
      top_k: nlSearchModelSchema.top_k,
      top_p: nlSearchModelSchema.top_p,
      stop_sequences: nlSearchModelSchema.stop_sequences,
      api_version: nlSearchModelSchema.api_version,
      temperature: nlSearchModelSchema.temperature,
    };
  } else if (provider === "gcp") {
    return {
      type: "gcp",
      model_name: nlSearchModelSchema.model_name,
      id: nlSearchModelSchema.id,
      api_key: nlSearchModelSchema.api_key,
      system_prompt: nlSearchModelSchema.system_prompt,
      max_bytes: nlSearchModelSchema.max_bytes,
      project_id: nlSearchModelSchema.project_id,
      service_account,
      client_id: nlSearchModelSchema.client_id,
      client_secret: nlSearchModelSchema.client_secret,
      access_token: nlSearchModelSchema.access_token,
      refresh_token: nlSearchModelSchema.refresh_token,
      region: nlSearchModelSchema.region,
      top_k: nlSearchModelSchema.top_k,
      top_p: nlSearchModelSchema.top_p,
      temperature: nlSearchModelSchema.temperature,
      max_output_tokens: nlSearchModelSchema.max_output_tokens,
    };
  } else if (provider === "vllm") {
    return {
      type: "vllm",
      model_name: nlSearchModelSchema.model_name,
      id: nlSearchModelSchema.id,
      system_prompt: nlSearchModelSchema.system_prompt,
      max_bytes: nlSearchModelSchema.max_bytes,
      temperature: nlSearchModelSchema.temperature,
      api_url: nlSearchModelSchema.api_url,
    };
  } else {
    return nlSearchModelSchema;
  }
};

export const localToApiNLSearchModelCreate = (
  payload: LocalNLSearchModel,
): NLSearchModelCreateSchema => {
  const { type: _type, ...model } = payload;
  if ("service_account" in model && model.service_account) {
    // Pasted keys often contain "\\n" instead of real line breaks.
    const private_key = model.service_account.private_key.replace(/\\n/g, "\n");
    return {
      ...model,
      service_account: { ...model.service_account, private_key },
      access_token: undefined,
      refresh_token: undefined,
      client_id: undefined,
      client_secret: undefined,
    } as NLSearchModelCreateSchema;
  }
  return model;
};
