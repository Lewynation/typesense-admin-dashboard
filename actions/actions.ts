"use server";
import { revalidatePath } from "next/cache";
import typesense from "../typesense/instance";
import { CollectionCreateSchema } from "typesense/lib/Typesense/Collections";
import { KeyCreateSchema } from "typesense/lib/Typesense/Key";
import { auth } from "@/auth/server";
import { headers } from "next/headers";
import { GetTypesenseServerResponse } from "@/better_auth_plugins/typesense_plugin/typings";
import { CreateTypesenseServerFormFields } from "@/zod/create_typesense_server";
import { SynonymCreateSchema } from "typesense/lib/Typesense/Synonyms";
import { OverrideCreateSchema } from "typesense/lib/Typesense/Overrides";
import {
  AnalyticsRuleCreateSchema,
  AnalyticsRuleUpsertSchema,
} from "typesense/lib/Typesense/AnalyticsRule";
import { AnalyticsEventCreateSchema } from "typesense/lib/Typesense/AnalyticsEvent";
import { AnalyticsRuleCreateSchemaV1 } from "typesense/lib/Typesense/AnalyticsRuleV1";
import { PresetCreateSchema } from "typesense/lib/Typesense/Presets";
import {
  DocumentImportParameters,
  DocumentSchema,
} from "typesense/lib/Typesense/Documents";
import { StopwordCreateSchema } from "typesense/lib/Typesense/Stopwords";
import { ConversationModelCreateSchema } from "typesense/lib/Typesense/ConversationModel";
import { NLSearchModelCreateSchema } from "typesense/lib/Typesense/NLSearchModels";
import { StemmingDictionaryCreateSchema } from "typesense/lib/Typesense/StemmingDictionary";
import { CollectionUpdateSchema } from "typesense/lib/Typesense/Collection";
import { createServerAction } from "./create_server_action";
import { SynonymItemUpsertSchema } from "typesense/lib/Typesense/SynonymSetItem";
import { EditTypesenseServerFormFields } from "@/zod/create_typesense_server";
import { LEGACY_CAPABILITIES } from "@/typesense/server_capabilities";
import { SetKind } from "@/lib/resource_sets";
import { HistoryMessage } from "@/lib/chat_history";
import { generateCollectionCreateSchemaFromZodModel } from "@/lib/collection_create_utils";
import { ragConversationHistoryCollectionFields } from "@/config/template_conllection_fields";
import { CreateCollectionField } from "@/zod/create_collection";

export const createServer = createServerAction(
  async (data: CreateTypesenseServerFormFields) => {
    const server = await typesense.createSingleInstance({
      apiKey: data.apiKey,
      host: data.host,
      name: data.name,
      path: data.path ?? undefined,
      port: data.port != null ? Number(data.port) : 8108,
      protocol: data.protocol ?? "http",
      userId: "",
    });
    await server?.getHealth();
    const createRes = await auth.api.createTypesenseServer({
      headers: await headers(),
      body: {
        apiKey: data.apiKey,
        host: data.host,
        name: data.name,
        path: data.path ?? undefined,
        port: data.port != null ? data.port : undefined,
        protocol: data.protocol ?? undefined,
      },
    });
    revalidatePath("/");
    return createRes;
  },
);

export const updateServer = createServerAction(
  async (serverId: string, data: EditTypesenseServerFormFields) => {
    const { server: current } = await fetchServerById(serverId);
    const updated = {
      name: data.name,
      host: data.host,
      port: data.port ?? undefined,
      path: data.path ?? "",
      protocol: data.protocol,
      // The stored key is never sent to the form. Blank means "keep it".
      apiKey: data.apiKey || current.apiKey,
    };
    const candidate = await typesense.createSingleInstance({
      ...updated,
      port: updated.port ?? current.port ?? 8108,
      userId: "",
    });
    await candidate?.getHealth();
    await auth.api.updateTypesenseServer({
      headers: await headers(),
      params: { id: serverId },
      body: updated,
    });
    typesense.deleteInstane(serverId);
    revalidatePath("/");
  },
);

export const deleteServerById = createServerAction(async (serverId: string) => {
  const response = await auth.api.deleteTypesenseServer({
    headers: await headers(),
    params: {
      id: serverId,
    },
  });
  revalidatePath("/");
  return response;
});

export const getAllServers = async () => {
  const servers = await auth.api.getAllTypesenseServers({
    headers: await headers(),
  });
  return servers;
};

export async function fetchServerById(
  serverId: string,
): Promise<GetTypesenseServerResponse> {
  const server = await auth.api.getTypesenseServer({
    headers: await headers(),
    params: {
      id: serverId,
    },
  });
  return server;
}

const requireInstance = async (serverId: string) => {
  const client = await typesense.getInstance(serverId);
  if (!client) throw new Error("Server not found");
  return client;
};

const requireFilter = (filterBy: string) => {
  // An empty filter must never turn into "every document".
  if (!filterBy.trim()) throw new Error("A filter is required");
  return filterBy.trim();
};

/**
 * Never throws: a server that can't be reached is reported by the page itself,
 * and shouldn't take the surrounding layout down with it.
 */
export async function getServerCapabilities(serverId: string) {
  try {
    const client = await requireInstance(serverId);
    return await client.getCapabilities();
  } catch {
    return LEGACY_CAPABILITIES;
  }
}

export async function getSchemaChanges(serverId: string) {
  const client = await requireInstance(serverId);
  return client.getSchemaChanges();
}

export const createSnapshot = createServerAction(
  async (serverId: string, snapshotPath: string) => {
    if (!snapshotPath.trim()) throw new Error("A snapshot path is required");
    const client = await requireInstance(serverId);
    return assertSucceeded(await client.createSnapshot(snapshotPath.trim()));
  },
);

export const compactDatabase = createServerAction(async (serverId: string) => {
  const client = await requireInstance(serverId);
  return assertSucceeded(await client.compactDatabase());
});

export const clearCache = createServerAction(async (serverId: string) => {
  const client = await requireInstance(serverId);
  return assertSucceeded(await client.clearCache());
});

export const setSlowRequestThreshold = createServerAction(
  async (serverId: string, milliseconds: number) => {
    if (!Number.isInteger(milliseconds) || milliseconds < -1) {
      throw new Error("Enter a whole number of milliseconds, or -1");
    }
    const client = await requireInstance(serverId);
    return assertSucceeded(await client.setSlowRequestThreshold(milliseconds));
  },
);

/** Typesense can answer 200 with `success: false`. */
const assertSucceeded = (response: { success?: boolean }) => {
  if (response?.success === false) {
    throw new Error("Typesense reported that the operation did not succeed");
  }
  return { success: true };
};

export const countDocuments = createServerAction(
  async (serverId: string, collectionName: string, filterBy: string) => {
    const client = await requireInstance(serverId);
    return client.countDocuments(collectionName, requireFilter(filterBy));
  },
);

export const updateDocumentsByFilter = createServerAction(
  async (
    serverId: string,
    collectionName: string,
    filterBy: string,
    document: object,
  ) => {
    const client = await requireInstance(serverId);
    const { num_updated } = await client.updateDocumentsByFilter(
      collectionName,
      requireFilter(filterBy),
      document,
    );
    revalidatePath(`/server/${serverId}/collections`);
    return num_updated;
  },
);

export const deleteDocumentsByFilter = createServerAction(
  async (serverId: string, collectionName: string, filterBy: string) => {
    const client = await requireInstance(serverId);
    const { num_deleted } = await client.deleteDocumentsByFilter(
      collectionName,
      requireFilter(filterBy),
    );
    revalidatePath(`/server/${serverId}/collections`);
    return num_deleted;
  },
);

// Synonym and curation sets (v30+)

const revalidateSets = (serverId: string) => {
  // Sets are shown on their own pages and on every collection they link to.
  revalidatePath(`/server/${serverId}`, "layout");
};

export async function getSynonymSets(serverId: string) {
  const client = await requireInstance(serverId);
  return client.getSynonymSets();
}

export async function getSynonymSet(serverId: string, setName: string) {
  const client = await requireInstance(serverId);
  return client.getSynonymSet(setName);
}

export async function getSynonymSetItem(
  serverId: string,
  setName: string,
  itemId: string,
) {
  const client = await requireInstance(serverId);
  return client.getSynonymSetItem(setName, itemId);
}

export async function getCurationSets(serverId: string) {
  const client = await requireInstance(serverId);
  return client.getCurationSets();
}

export async function getCurationSet(serverId: string, setName: string) {
  const client = await requireInstance(serverId);
  return client.getCurationSet(setName);
}

export const createResourceSet = createServerAction(
  async (
    serverId: string,
    kind: SetKind,
    setName: string,
    linkToCollection?: string,
  ) => {
    const client = await requireInstance(serverId);
    const existing =
      kind === "synonym"
        ? await client.getSynonymSets()
        : await client.getCurationSets();
    // The API upserts, which would empty a set that already has this name.
    if (existing.some(({ name }) => name === setName)) {
      throw new Error(`A ${kind} set named "${setName}" already exists`);
    }
    if (kind === "synonym") {
      await client.upsertSynonymSet(setName, { items: [] });
    } else {
      await client.upsertCurationSet(setName, { items: [] });
    }
    if (linkToCollection) {
      const property = kind === "synonym" ? "synonym_sets" : "curation_sets";
      const collection = await client.getCollection(linkToCollection);
      await client.updateCollection(linkToCollection, {
        [property]: [...(collection[property] ?? []), setName],
      });
    }
    revalidateSets(serverId);
  },
);

export const deleteResourceSet = createServerAction(
  async (serverId: string, kind: SetKind, setName: string) => {
    const client = await requireInstance(serverId);
    const property = kind === "synonym" ? "synonym_sets" : "curation_sets";
    // Typesense leaves dangling names behind on collections, so unlink first.
    for (const collection of await client.getCollections()) {
      const linked = collection[property] ?? [];
      if (linked.includes(setName)) {
        await client.updateCollection(collection.name, {
          [property]: linked.filter((name) => name !== setName),
        });
      }
    }
    if (kind === "synonym") await client.deleteSynonymSet(setName);
    else await client.deleteCurationSet(setName);
    revalidateSets(serverId);
  },
);

export const linkResourceSets = createServerAction(
  async (
    serverId: string,
    kind: SetKind,
    collectionName: string,
    setNames: string[],
  ) => {
    const client = await requireInstance(serverId);
    await client.updateCollection(
      collectionName,
      kind === "synonym"
        ? { synonym_sets: setNames }
        : { curation_sets: setNames },
    );
    revalidateSets(serverId);
  },
);

export const upsertSynonymSetItem = createServerAction(
  async (
    serverId: string,
    setName: string,
    itemId: string,
    schema: SynonymItemUpsertSchema,
  ) => {
    const client = await requireInstance(serverId);
    await client.upsertSynonymSetItem(setName, itemId, schema);
    revalidateSets(serverId);
  },
);

export const upsertCurationSetItem = createServerAction(
  async (
    serverId: string,
    setName: string,
    itemId: string,
    schema: OverrideCreateSchema,
  ) => {
    const client = await requireInstance(serverId);
    await client.upsertCurationSetItem(setName, itemId, schema);
    revalidateSets(serverId);
  },
);

export const deleteResourceSetItem = createServerAction(
  async (serverId: string, kind: SetKind, setName: string, itemId: string) => {
    const client = await requireInstance(serverId);
    if (kind === "synonym") await client.deleteSynonymSetItem(setName, itemId);
    else await client.deleteCurationSetItem(setName, itemId);
    revalidateSets(serverId);
  },
);

export const flushAnalytics = createServerAction(async (serverId: string) => {
  const client = await requireInstance(serverId);
  await client.flushAnalytics();
  revalidatePath(`/server/${serverId}/analytics-rules`);
});

export const getAnalyticsStatus = createServerAction(
  async (serverId: string) => {
    const client = await requireInstance(serverId);
    return client.getAnalyticsStatus();
  },
);

export const sendAnalyticsEvent = createServerAction(
  async (serverId: string, event: AnalyticsEventCreateSchema) => {
    const client = await requireInstance(serverId);
    await client.sendAnalyticsEvent(event);
    // Refreshes the count of events waiting to be saved.
    revalidatePath(`/server/${serverId}/analytics-rules`);
  },
);

export const getAnalyticsEvents = createServerAction(
  async (serverId: string, ruleName: string, userId: string, limit: number) => {
    const client = await requireInstance(serverId);
    const { events } = await client.getAnalyticsEvents(ruleName, userId, limit);
    return events;
  },
);

export async function getCollections(serverId: string) {
  const client = await typesense.getInstance(serverId);
  return client?.getCollections();
}

export const importDocuments = createServerAction(
  async (
    serverId: string,
    collectionName: string,
    documents: object[],
    options: DocumentImportParameters | undefined,
  ) => {
    const client = await typesense.getInstance(serverId);
    return client?.importDocuments(collectionName, documents, options);
  },
);

export const deleteDocument = createServerAction(
  async (serverId: string, collectionName: string, documentId: string) => {
    const client = await typesense.getInstance(serverId);
    return client?.deleteDocument(collectionName, documentId);
  },
);

export async function getCollection(serverId: string, collectionName: string) {
  const client = await typesense.getInstance(serverId);
  return client?.getCollection(collectionName);
}

export const updateCollection = createServerAction(
  async (
    serverId: string,
    collectionName: string,
    schema: CollectionUpdateSchema,
  ) => {
    const client = await typesense.getInstance(serverId);
    // revalidatePath(`/server/${serverId}/collections`);
    revalidatePath(`/server/${serverId}/collections/${collectionName}/schema`);
    return client?.updateCollection(collectionName, schema);
  },
);

export async function getApiKeys(serverId: string) {
  const client = await typesense.getInstance(serverId);
  return client?.getAPIKeys();
}

export const createCollection = createServerAction(
  async (serverId: string, schema: CollectionCreateSchema) => {
    const client = await typesense.getInstance(serverId);
    const collection = await client?.createCollection(schema);
    revalidatePath(`/server/${serverId}/collections`);
    return collection;
  },
);

export const deleteCollection = createServerAction(
  async (serverId: string, collectionName: string, compactStore?: boolean) => {
    const client = await typesense.getInstance(serverId);
    const collection = await client?.deleteCollection(
      collectionName,
      compactStore,
    );
    revalidatePath(`/server/${serverId}/collections`);
    return collection;
  },
);

export const truncateCollection = createServerAction(
  async (serverId: string, collectionName: string) => {
    const client = await typesense.getInstance(serverId);
    const collection = await client?.truncateCollection(collectionName);
    revalidatePath(`/server/${serverId}/collections`);
    return collection;
  },
);

export const createAPIKey = createServerAction(
  async (serverId: string, schema: KeyCreateSchema) => {
    const client = await typesense.getInstance(serverId);
    const key = await client?.createAPIKey(schema);
    revalidatePath(`/server/${serverId}/api-keys`);
    return key;
  },
);

export const createSynonym = createServerAction(
  async (
    serverId: string,
    synonymId: string,
    collectionName: string,
    synonymCreateSchema: SynonymCreateSchema,
  ) => {
    const client = await typesense.getInstance(serverId);
    const synonym = await client?.createSynonym(
      synonymId,
      collectionName,
      synonymCreateSchema,
    );
    revalidatePath(
      `/server/${serverId}/collections/${collectionName}/synonyms`,
    );
    return synonym;
  },
);

export async function getSynonym(
  serverId: string,
  synonymId: string,
  collectionName: string,
) {
  const client = await typesense.getInstance(serverId);
  const synonym = await client?.getSynonym(synonymId, collectionName);
  return synonym;
}

export async function getSynonyms(serverId: string, collectionName: string) {
  const client = await typesense.getInstance(serverId);
  const synonyms = await client?.getSynonyms(collectionName);
  return synonyms;
}

export const deleteSynonym = createServerAction(
  async (serverId: string, synonymId: string, collectionName: string) => {
    const client = await typesense.getInstance(serverId);
    const synonyms = await client?.deleteSynonym(synonymId, collectionName);
    revalidatePath(
      `/server/${serverId}/collections/${collectionName}/synonyms`,
    );
    return synonyms;
  },
);

export const deleteAPIKey = createServerAction(
  async (serverId: string, keyId: number) => {
    const client = await typesense.getInstance(serverId);
    const key = await client?.deleteAPIKey(keyId);
    revalidatePath(`/server/${serverId}/api-keys`);
    return key;
  },
);

export async function retrieveApiKeyDetails(serverId: string, keyId: number) {
  const client = await typesense.getInstance(serverId);
  return client?.retrieveAPIKeyDetails(keyId);
}

export async function getOverrides(serverId: string, collectionName: string) {
  const client = await typesense.getInstance(serverId);
  const overrides = await client?.getOverrides(collectionName);
  return overrides;
}

export async function getOverride(
  serverId: string,
  collectionName: string,
  overrideName: string,
) {
  const client = await typesense.getInstance(serverId);
  const overrides = await client?.getOverride(collectionName, overrideName);
  return overrides;
}

export const createOverride = createServerAction(
  async (
    serverId: string,
    collectionName: string,
    overrideName: string,
    overrideCreateSchema: OverrideCreateSchema,
  ) => {
    const client = await typesense.getInstance(serverId);
    const overrides = await client?.createOverride(
      collectionName,
      overrideName,
      overrideCreateSchema,
    );
    revalidatePath(
      `/server/${serverId}/collections/${collectionName}/curations`,
    );
    return overrides;
  },
);

export const deleteOverride = createServerAction(
  async (serverId: string, collectionName: string, overrideName: string) => {
    const client = await typesense.getInstance(serverId);
    const overrides = await client?.deleteOverride(
      collectionName,
      overrideName,
    );
    revalidatePath(
      `/server/${serverId}/collections/${collectionName}/curations`,
    );
    return overrides;
  },
);

export const createAlias = createServerAction(
  async (serverId: string, collectionName: string, aliasName: string) => {
    const client = await typesense.getInstance(serverId);
    const alias = await client?.createAlias(aliasName, collectionName);
    revalidatePath(`/server/${serverId}/aliases`);
    return alias;
  },
);

export async function getAliases(serverId: string) {
  const client = await typesense.getInstance(serverId);
  const aliases = await client?.getAliases();
  return aliases;
}

export const deleteAlias = createServerAction(
  async (serverId: string, aliasName: string) => {
    const client = await typesense.getInstance(serverId);
    const aliasDelete = await client?.deleteAlias(aliasName);
    revalidatePath(`/server/${serverId}/aliases`);
    return aliasDelete;
  },
);

export const saveLegacyAnalyticsRule = createServerAction(
  async (
    serverId: string,
    ruleName: string,
    schema: AnalyticsRuleCreateSchemaV1,
  ) => {
    const client = await requireInstance(serverId);
    const analyticsRule = await client.upsertLegacyAnalyticsRule(
      ruleName,
      schema,
    );
    revalidatePath(`/server/${serverId}/analytics-rules`);
    return analyticsRule;
  },
);

export const createAnalyticsRule = createServerAction(
  async (serverId: string, schema: AnalyticsRuleCreateSchema) => {
    const client = await requireInstance(serverId);
    await client.createAnalyticsRule(schema);
    revalidatePath(`/server/${serverId}/analytics-rules`);
  },
);

export const updateAnalyticsRule = createServerAction(
  async (
    serverId: string,
    ruleName: string,
    schema: AnalyticsRuleUpsertSchema,
  ) => {
    const client = await requireInstance(serverId);
    await client.updateAnalyticsRule(ruleName, schema);
    revalidatePath(`/server/${serverId}/analytics-rules`);
  },
);

export const deleteAnalyticsRule = createServerAction(
  async (serverId: string, ruleName: string) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.deleteAnalyticsRule(ruleName);
    revalidatePath(`/server/${serverId}/analytics-rules`);
    return analyticsRule;
  },
);

export async function getAnalyticsRule(serverId: string, ruleName: string) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getAnalyticsRule(ruleName);
  return analyticsRule;
}

export async function getAnalyticsRules(serverId: string) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getAnalyticsRules();
  return analyticsRule;
}

export const createSearchPreset = createServerAction(
  async (
    serverId: string,
    presetId: string,
    schema: PresetCreateSchema<DocumentSchema, string>,
  ) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.createSearchPreset(presetId, schema);
    revalidatePath(`/server/${serverId}/search-presets`);
    return analyticsRule;
  },
);
export const deleteSearchPreset = createServerAction(
  async (serverId: string, presetId: string) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.deleteSearchPreset(presetId);
    revalidatePath(`/server/${serverId}/search-presets`);
    return analyticsRule;
  },
);

export async function getSearchPreset(serverId: string, presetId: string) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getSearchPreset(presetId);
  return analyticsRule;
}

export async function getSearchPresets(serverId: string) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getSearchPresets();
  return analyticsRule;
}

export const createStopWord = createServerAction(
  async (
    serverId: string,
    stopWordId: string,
    schema: StopwordCreateSchema,
  ) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.createStopWord(stopWordId, schema);
    revalidatePath(`/server/${serverId}/stop-words`);
    return analyticsRule;
  },
);

export const deleteStopWord = createServerAction(
  async (serverId: string, stopWordId: string) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.deleteStopWord(stopWordId);
    revalidatePath(`/server/${serverId}/stop-words`);
    return analyticsRule;
  },
);

export async function getStopWord(serverId: string, stopWordId: string) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getStopWord(stopWordId);
  return analyticsRule;
}

export async function getStopWords(serverId: string) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getStopWords();
  return analyticsRule;
}

const revalidateConversationModels = (serverId: string) => {
  revalidatePath(`/server/${serverId}/conversation-models`);
  revalidatePath(`/server/${serverId}/chat`);
};

export const createConversationalModel = createServerAction(
  async (serverId: string, schema: ConversationModelCreateSchema) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.createConversationalModel(schema);
    revalidateConversationModels(serverId);
    return analyticsRule;
  },
);

export const deleteConversationalModel = createServerAction(
  async (serverId: string, conversationalModelId: string) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.deleteConversationalModel(
      conversationalModelId,
    );
    revalidateConversationModels(serverId);
    return analyticsRule;
  },
);

export const updateConversationalModel = createServerAction(
  async (
    serverId: string,
    conversationalModelId: string,
    schema: ConversationModelCreateSchema,
  ) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.updateConversationalModel(
      conversationalModelId,
      schema,
    );
    revalidateConversationModels(serverId);
    return analyticsRule;
  },
);

export async function getConversationalModel(
  serverId: string,
  conversationalModelId: string,
) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getConversationalModel(
    conversationalModelId,
  );
  return analyticsRule;
}

export async function getConversationalModels(serverId: string) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getConversationalModels();
  return analyticsRule;
}

// Chat (v30+)

/** One page of messages, newest first, across every conversation. */
export const getHistoryMessages = createServerAction(
  async (serverId: string, historyCollection: string, page: number) => {
    const client = await requireInstance(serverId);
    return client.getHistoryMessages(historyCollection, { page });
  },
);

/** Every message of one conversation. */
export const getConversation = createServerAction(
  async (
    serverId: string,
    historyCollection: string,
    conversationId: string,
  ) => {
    const client = await requireInstance(serverId);
    const all: HistoryMessage[] = [];
    for (let page = 1; ; page++) {
      const { messages, hasMore } = await client.getHistoryMessages(
        historyCollection,
        { page, conversationId },
      );
      all.push(...messages);
      if (!hasMore) return all;
    }
  },
);

/** Creates a collection that can store conversations, and returns its name. */
export const createHistoryCollection = createServerAction(
  async (serverId: string) => {
    const client = await requireInstance(serverId);
    const taken = new Set(
      (await client.getCollections())?.map(({ name }) => name),
    );
    let name = "conversation_store";
    for (let i = 2; taken.has(name); i++) name = `conversation_store_${i}`;
    await client.createCollection(
      generateCollectionCreateSchemaFromZodModel({
        name,
        fields: ragConversationHistoryCollectionFields as [
          CreateCollectionField,
        ],
      }),
    );
    revalidatePath(`/server/${serverId}/collections`);
    return name;
  },
);

export const createNLSearchModel = createServerAction(
  async (serverId: string, schema: NLSearchModelCreateSchema) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.createNLSearchModel(schema);
    revalidatePath(`/server/${serverId}/nl-search-models`);
    return analyticsRule;
  },
);

export const deleteNLSearchModel = createServerAction(
  async (serverId: string, nlSearchModelId: string) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.deleteNLSearchModel(nlSearchModelId);
    revalidatePath(`/server/${serverId}/nl-search-models`);
    return analyticsRule;
  },
);

export const updateNLSearchModel = createServerAction(
  async (
    serverId: string,
    nlSearchModelId: string,
    schema: NLSearchModelCreateSchema,
  ) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.updateNLSearchModel(
      nlSearchModelId,
      schema,
    );
    revalidatePath(`/server/${serverId}/nl-search-models`);
    return analyticsRule;
  },
);

export async function getNLSearchModel(
  serverId: string,
  nlSearchModelId: string,
) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getNLSearchModel(nlSearchModelId);
  return analyticsRule;
}

export async function getNLSearchModels(serverId: string) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getNLSearchModels();
  return analyticsRule;
}

export const createStemmingDictionary = createServerAction(
  async (
    serverId: string,
    dictionaryId: string,
    schema: string | StemmingDictionaryCreateSchema[],
  ) => {
    const client = await typesense.getInstance(serverId);
    const analyticsRule = await client?.createStemmingDictionary(
      dictionaryId,
      schema,
    );
    revalidatePath(`/server/${serverId}/stemming`);
    return analyticsRule;
  },
);

export async function getStemmingDictionaries(serverId: string) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getStemmingDictionaries();
  return analyticsRule;
}

export async function getStemmingDictionary(
  serverId: string,
  stemmingId: string,
) {
  const client = await typesense.getInstance(serverId);
  const analyticsRule = await client?.getStemmingDictionary(stemmingId);
  return analyticsRule;
}

export const deleteStemmingDictionary = createServerAction(
  async (serverId: string, stemmingDictionaryId: string) => {
    const client = await typesense.getInstance(serverId);
    await client?.deleteStemmingDictionary(stemmingDictionaryId);
    revalidatePath(`/server/${serverId}/stemming`);
  },
);

export const cloneCollectionSchema = createServerAction(
  async (
    serverId: string,
    existingCollection: string,
    newCollection: string,
    copyDocuments?: boolean,
  ) => {
    const client = await requireInstance(serverId);
    await client.cloneCollectionSchema(
      existingCollection,
      newCollection,
      copyDocuments,
    );
    revalidatePath(`/server/${serverId}/collections`);
  },
);
