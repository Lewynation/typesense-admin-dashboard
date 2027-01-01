import { Client } from "typesense";
import {
  CollectionSchema,
  CollectionUpdateSchema,
} from "typesense/lib/Typesense/Collection";
import { HealthResponse } from "typesense/lib/Typesense/Health";
import {
  KeyCreateSchema,
  KeyDeleteSchema,
  KeySchema,
} from "typesense/lib/Typesense/Key";
import { KeysRetrieveSchema } from "typesense/lib/Typesense/Keys";
// import { MetricsResponse } from "typesense/lib/Typesense/Metrics";
import {
  OverrideCreateSchema,
  OverridesRetrieveSchema,
} from "typesense/lib/Typesense/Overrides";
import {
  SynonymCreateSchema,
  SynonymsRetrieveSchema,
} from "typesense/lib/Typesense/Synonyms";
import {
  CollectionAliasSchema,
  CollectionAliasesResponseSchema,
} from "typesense/lib/Typesense/Aliases";
import { CollectionCreateSchema } from "typesense/lib/Typesense/Collections";
import { ITypesenseActions } from "./typesense_actions.interface";
import {
  SynonymDeleteSchema,
  SynonymSchema,
} from "typesense/lib/Typesense/Synonym";
import {
  OverrideDeleteSchema,
  OverrideSchema,
} from "typesense/lib/Typesense/Override";
import {
  AnalyticsRuleCreateSchema,
  AnalyticsRuleUpsertSchema,
} from "typesense/lib/Typesense/AnalyticsRule";
import { AnalyticsEventCreateSchema } from "typesense/lib/Typesense/AnalyticsEvent";
import { AnalyticsRuleCreateSchemaV1 } from "typesense/lib/Typesense/AnalyticsRuleV1";
import { SynonymSetCreateSchema } from "typesense/lib/Typesense/SynonymSets";
import { SynonymItemUpsertSchema } from "typesense/lib/Typesense/SynonymSetItem";
import { CurationSetUpsertSchema } from "typesense/lib/Typesense/CurationSets";
import { CurationItemUpsertSchema } from "typesense/lib/Typesense/CurationSetItem";
import { SearchParams } from "typesense/lib/Typesense/Documents";
import { PresetCreateSchema } from "typesense/lib/Typesense/Presets";
import {
  DocumentImportParameters,
  DocumentSchema,
  ImportResponse,
} from "typesense/lib/Typesense/Documents";
import { StopwordCreateSchema } from "typesense/lib/Typesense/Stopwords";
import { ChatRequest } from "@/lib/chat_request";
import { HistoryMessage } from "@/lib/chat_history";
import { ConversationModelCreateSchema } from "typesense/lib/Typesense/ConversationModel";
import { NLSearchModelCreateSchema } from "typesense/lib/Typesense/NLSearchModels";
import { StemmingDictionaryCreateSchema } from "typesense/lib/Typesense/StemmingDictionary";
import { getTypesenseUrl } from "./get_typesense_url";
import { tryParse } from "@/lib/try_parse";
import {
  capabilitiesFromVersion,
  ServerCapabilities,
} from "./server_capabilities";
import { AnalyticsRule, AnalyticsRules, ServerOverview } from "./types";

class TypesenseRequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "TypesenseRequestError";
  }
}

const CAPABILITIES_TTL_MS = 60 * 1000;

/** The most Typesense returns per page. */
const HISTORY_PAGE_SIZE = 250;

export class TypesenseClientActions implements ITypesenseActions {
  private client: Client;
  private capabilities?: { value: ServerCapabilities; expiresAt: number };

  constructor(
    public typesenseClientInstance: Client,
    /** Same server, with a long timeout and no retries. */
    private longRunningClient: Client = typesenseClientInstance,
  ) {
    this.client = typesenseClientInstance;
  }

  /** For endpoints or options that the typesense client does not cover. */
  private async request<T>(
    method: "GET" | "POST" | "DELETE",
    path: string,
    options: { body?: unknown; timeoutMs?: number } = {},
  ): Promise<T> {
    const res = await fetch(
      `${getTypesenseUrl(this.client.configuration)}${path}`,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-TYPESENSE-API-KEY": this.client.configuration.apiKey,
        },
        body:
          options.body === undefined ? undefined : JSON.stringify(options.body),
        cache: "no-store",
        signal: AbortSignal.timeout(options.timeoutMs ?? 20_000),
      },
    );
    const text = await res.text();
    const payload = tryParse(text) as T & { message?: string };
    if (!res.ok) {
      throw new TypesenseRequestError(
        payload?.message ?? `Request failed with HTTP code ${res.status}`,
        res.status,
      );
    }
    return payload;
  }

  /**
   * Works out which API generation the server speaks. Cached briefly, so an
   * upgraded server is picked up without restarting the dashboard.
   */
  async getCapabilities(): Promise<ServerCapabilities> {
    if (this.capabilities && this.capabilities.expiresAt > Date.now()) {
      return this.capabilities.value;
    }
    const value = await this.detectCapabilities();
    this.capabilities = { value, expiresAt: Date.now() + CAPABILITIES_TTL_MS };
    return value;
  }

  private async detectCapabilities(): Promise<ServerCapabilities> {
    try {
      const { version } = await this.request<{ version: string }>(
        "GET",
        "/debug",
        { timeoutMs: 5000 },
      );
      const parsed = capabilitiesFromVersion(version);
      if (parsed) return parsed;
    } catch (error) {
      // A key without debug access can still be probed below. Anything else
      // means the server can't be reached, which callers need to know.
      if (!(error instanceof TypesenseRequestError)) throw error;
    }
    try {
      await this.request("GET", "/synonym_sets", { timeoutMs: 5000 });
      return { version: null, isV30Plus: true, isV31Plus: false };
    } catch (error) {
      if (!(error instanceof TypesenseRequestError)) throw error;
      // v29 answers 404 to unknown routes, v30+ answers 401 without access.
      return {
        version: null,
        isV30Plus: error.status !== 404,
        isV31Plus: false,
      };
    }
  }

  async getOverview(): Promise<ServerOverview> {
    const [health, debug, metrics, stats] = await Promise.allSettled([
      this.request<ServerOverview["health"]>("GET", "/health", {
        timeoutMs: 5000,
      }),
      this.request<ServerOverview["debug"]>("GET", "/debug", {
        timeoutMs: 5000,
      }),
      this.request<ServerOverview["metrics"]>("GET", "/metrics.json", {
        timeoutMs: 5000,
      }),
      this.request<ServerOverview["stats"]>("GET", "/stats.json", {
        timeoutMs: 5000,
      }),
    ]);
    const valueOf = <T>(result: PromiseSettledResult<T>) =>
      result.status === "fulfilled" ? result.value : null;
    const errorOf = (name: string, result: PromiseSettledResult<unknown>) =>
      result.status === "rejected"
        ? [
            `${name}: ${result.reason instanceof Error ? result.reason.message : "unavailable"}`,
          ]
        : [];
    return {
      health: valueOf(health),
      debug: valueOf(debug),
      metrics: valueOf(metrics),
      stats: valueOf(stats),
      errors: [
        ...errorOf("/health", health),
        ...errorOf("/debug", debug),
        ...errorOf("/metrics.json", metrics),
        ...errorOf("/stats.json", stats),
      ],
    };
  }

  getSchemaChanges() {
    return this.client.operations.getSchemaChanges();
  }

  createSnapshot(snapshotPath: string) {
    return this.longRunningClient.operations.perform("snapshot", {
      snapshot_path: snapshotPath,
    });
  }

  compactDatabase() {
    return this.longRunningClient.operations.perform("db/compact");
  }

  clearCache() {
    return this.client.operations.perform("cache/clear");
  }

  setSlowRequestThreshold(milliseconds: number) {
    return this.request<{ success: boolean }>("POST", "/config", {
      body: { "log-slow-requests-time-ms": milliseconds },
    });
  }

  async countDocuments(collectionName: string, filterBy: string) {
    const params: SearchParams<object, string> = {
      q: "*",
      filter_by: filterBy,
      per_page: 0,
    };
    const { found } = await this.client
      .collections(collectionName)
      .documents()
      .search(params);
    return found;
  }

  updateDocumentsByFilter(
    collectionName: string,
    filterBy: string,
    document: object,
  ) {
    return this.longRunningClient
      .collections(collectionName)
      .documents()
      .update(document, { filter_by: filterBy });
  }

  deleteDocumentsByFilter(collectionName: string, filterBy: string) {
    return this.longRunningClient
      .collections(collectionName)
      .documents()
      .delete({ filter_by: filterBy });
  }

  // Synonym and curation sets (v30+)

  getSynonymSets() {
    return this.client.synonymSets().retrieve();
  }

  getSynonymSet(setName: string) {
    return this.client.synonymSets(setName).retrieve();
  }

  upsertSynonymSet(setName: string, schema: SynonymSetCreateSchema) {
    return this.client.synonymSets(setName).upsert(schema);
  }

  deleteSynonymSet(setName: string) {
    return this.client.synonymSets(setName).delete();
  }

  getSynonymSetItem(setName: string, itemId: string) {
    return this.client.synonymSets(setName).items(itemId).retrieve();
  }

  upsertSynonymSetItem(
    setName: string,
    itemId: string,
    schema: SynonymItemUpsertSchema,
  ) {
    return this.client.synonymSets(setName).items().upsert(itemId, schema);
  }

  deleteSynonymSetItem(setName: string, itemId: string) {
    return this.client.synonymSets(setName).items(itemId).delete();
  }

  getCurationSets() {
    return this.client.curationSets().retrieve();
  }

  getCurationSet(setName: string) {
    return this.client.curationSets(setName).retrieve();
  }

  upsertCurationSet(setName: string, schema: CurationSetUpsertSchema) {
    return this.client.curationSets(setName).upsert(schema);
  }

  deleteCurationSet(setName: string) {
    return this.client.curationSets(setName).delete();
  }

  upsertCurationSetItem(
    setName: string,
    itemId: string,
    schema: OverrideCreateSchema,
  ) {
    return this.client
      .curationSets(setName)
      .items(itemId)
      .upsert(schema as CurationItemUpsertSchema);
  }

  deleteCurationSetItem(setName: string, itemId: string) {
    return this.client.curationSets(setName).items(itemId).delete();
  }

  async getHealth(): Promise<HealthResponse> {
    const healthResponse = await this.client.health.retrieve();
    await this.client.metrics.retrieve();
    return healthResponse;
  }

  createAPIKey(keySchema: KeyCreateSchema): Promise<KeySchema> {
    return this.client.keys().create(keySchema);
  }

  getAPIKeys(): Promise<KeysRetrieveSchema> {
    return this.client.keys().retrieve();
  }

  getCollections(): Promise<CollectionSchema[]> {
    return this.client.collections().retrieve();
  }

  getCollection(collectionName: string): Promise<CollectionSchema> {
    return this.client.collections(collectionName).retrieve();
  }

  importDocuments(
    collectionName: string,
    documents: object[],
    options: DocumentImportParameters | undefined,
  ): Promise<ImportResponse<object>[]> {
    return this.client
      .collections(collectionName)
      .documents()
      .import(documents, {
        return_id: true,
        ...options,
      });
  }

  deleteDocument(collectionName: string, documentId: string): Promise<object> {
    return this.client
      .collections(collectionName)
      .documents(documentId)
      .delete();
  }

  updateCollection(
    collectionName: string,
    schema: CollectionUpdateSchema,
  ): Promise<CollectionUpdateSchema> {
    return this.longRunningClient.collections(collectionName).update(schema);
  }

  deleteCollection(collectionName: string, compactStore?: boolean) {
    return this.client
      .collections(collectionName)
      .delete({ compact_store: compactStore });
  }

  truncateCollection(collectionName: string) {
    return this.client
      .collections(collectionName)
      .documents()
      .delete({ truncate: true });
  }

  getCollectionSchema(collectionName: string): Promise<CollectionSchema> {
    return this.client.collections(collectionName).retrieve();
  }

  getOverrides(collectionName: string): Promise<OverridesRetrieveSchema> {
    return this.client.collections(collectionName).overrides().retrieve();
  }

  async createOverride(
    collectionName: string,
    overrideName: string,
    overrideCreateSchema: OverrideCreateSchema,
  ): Promise<OverrideSchema> {
    return this.client
      .collections(collectionName)
      .overrides()
      .upsert(overrideName, overrideCreateSchema);
  }

  async getOverride(
    collectionName: string,
    overrideName: string,
  ): Promise<OverrideSchema> {
    return this.client
      .collections(collectionName)
      .overrides(overrideName)
      .retrieve();
  }

  async deleteOverride(
    collectionName: string,
    overrideName: string,
  ): Promise<OverrideDeleteSchema> {
    return this.client
      .collections(collectionName)
      .overrides(overrideName)
      .delete();
  }

  async getSynonyms(collectionName: string): Promise<SynonymsRetrieveSchema> {
    return this.client.collections(collectionName).synonyms().retrieve();
  }

  async createSynonym(
    synonymId: string,
    collectionName: string,
    synonymCreateSchema: SynonymCreateSchema,
  ): Promise<SynonymSchema> {
    return this.client
      .collections(collectionName)
      .synonyms()
      .upsert(synonymId, synonymCreateSchema);
  }

  async getSynonym(
    synonymId: string,
    collectionName: string,
  ): Promise<SynonymSchema> {
    return this.client
      .collections(collectionName)
      .synonyms(synonymId)
      .retrieve();
  }

  async deleteSynonym(
    synonymId: string,
    collectionName: string,
  ): Promise<SynonymDeleteSchema> {
    return this.client.collections(collectionName).synonyms(synonymId).delete();
  }

  async getAliases(): Promise<CollectionAliasesResponseSchema> {
    return this.client.aliases().retrieve();
  }

  async createAlias(aliasName: string, collectionName: string) {
    return this.client.aliases().upsert(aliasName, {
      collection_name: collectionName,
    });
  }

  async deleteAlias(aliasName: string): Promise<CollectionAliasSchema> {
    return this.client.aliases(aliasName).delete();
  }

  async deleteAPIKey(keyId: number): Promise<KeyDeleteSchema> {
    return this.client.keys(keyId).delete();
  }

  async retrieveAPIKeyDetails(keyId: number): Promise<KeySchema> {
    return this.client.keys(keyId).retrieve();
  }

  async createCollection(
    schema: CollectionCreateSchema,
  ): Promise<CollectionSchema> {
    // Typesense only answers once it has downloaded the embedding models, and a
    // retry in the meantime would try to create the collection twice.
    const hasEmbedding = schema.fields?.some((field) => "embed" in field);
    const client = hasEmbedding ? this.longRunningClient : this.client;
    return client.collections().create(schema);
  }

  /** Pre v30 rule format. */
  async upsertLegacyAnalyticsRule(
    ruleName: string,
    schema: AnalyticsRuleCreateSchemaV1,
  ) {
    return this.client.analyticsV1.rules().upsert(ruleName, schema);
  }

  async createAnalyticsRule(schema: AnalyticsRuleCreateSchema) {
    return this.client.analytics.rules().create(schema);
  }

  async updateAnalyticsRule(
    ruleName: string,
    schema: AnalyticsRuleUpsertSchema,
  ) {
    return this.client.analytics.rules().upsert(ruleName, schema);
  }

  async getAnalyticsRules(): Promise<AnalyticsRules> {
    const { isV30Plus } = await this.getCapabilities();
    if (isV30Plus) {
      return {
        format: "v30",
        rules: await this.client.analytics.rules().retrieve(),
      };
    }
    const { rules } = await this.client.analyticsV1.rules().retrieve();
    return { format: "legacy", rules };
  }

  async getAnalyticsRule(ruleName: string): Promise<AnalyticsRule> {
    const { isV30Plus } = await this.getCapabilities();
    if (isV30Plus) {
      return {
        format: "v30",
        rule: await this.client.analytics.rules(ruleName).retrieve(),
      };
    }
    return {
      format: "legacy",
      rule: await this.client.analyticsV1.rules(ruleName).retrieve(),
    };
  }

  async deleteAnalyticsRule(ruleName: string) {
    // Same endpoint in both formats.
    return this.client.analytics.rules(ruleName).delete();
  }

  getAnalyticsStatus() {
    return this.request<Record<string, number>>("GET", "/analytics/status");
  }

  flushAnalytics() {
    return this.request<{ ok: boolean }>("POST", "/analytics/flush");
  }

  sendAnalyticsEvent(event: AnalyticsEventCreateSchema) {
    return this.client.analytics.events().create(event);
  }

  getAnalyticsEvents(ruleName: string, userId: string, limit: number) {
    return this.client.analytics
      .events()
      .retrieve({ name: ruleName, user_id: userId, n: limit });
  }

  async createSearchPreset(
    presetId: string,
    schema: PresetCreateSchema<DocumentSchema, string>,
  ) {
    return this.client.presets().upsert(presetId, schema);
  }

  async getSearchPreset(presetId: string) {
    return this.client.presets(presetId).retrieve();
  }

  async getSearchPresets() {
    return this.client.presets().retrieve();
  }

  async deleteSearchPreset(presetId: string) {
    return this.client.presets(presetId).delete();
  }

  async createStopWord(stopWordId: string, schema: StopwordCreateSchema) {
    return this.client.stopwords().upsert(stopWordId, schema);
  }

  async deleteStopWord(stopWordId: string) {
    return this.client.stopwords(stopWordId).delete();
  }

  async getStopWord(stopWordId: string) {
    return this.client.stopwords(stopWordId).retrieve();
  }

  async getStopWords() {
    return this.client.stopwords().retrieve();
  }

  /** The raw response, because the answer may be a stream. */
  chat({ params, body }: ChatRequest, signal: AbortSignal): Promise<Response> {
    const { configuration } = this.client;
    return fetch(
      `${getTypesenseUrl(configuration)}/multi_search?${new URLSearchParams(params)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-TYPESENSE-API-KEY": configuration.apiKey,
        },
        body: JSON.stringify(body),
        cache: "no-store",
        signal,
      },
    );
  }

  /** Newest first, unless a conversation is given. */
  async getHistoryMessages(
    collectionName: string,
    options: { page: number; conversationId?: string },
  ) {
    const { hits = [], found } = await this.client
      .collections<HistoryMessage>(collectionName)
      .documents()
      .search(
        {
          q: "*",
          sort_by: `timestamp:${options.conversationId ? "asc" : "desc"}`,
          per_page: HISTORY_PAGE_SIZE,
          page: options.page,
          ...(options.conversationId && {
            filter_by: `conversation_id:=\`${options.conversationId}\``,
          }),
        },
        {},
      );
    return {
      messages: hits.map(({ document }) => document),
      hasMore: found > options.page * HISTORY_PAGE_SIZE,
    };
  }

  async createConversationalModel(schema: ConversationModelCreateSchema) {
    return this.client.conversations().models().create(schema);
  }

  async updateConversationalModel(
    conversationalModelId: string,
    schema: ConversationModelCreateSchema,
  ) {
    return this.client
      .conversations()
      .models(conversationalModelId)
      .update(schema);
  }

  async deleteConversationalModel(conversationalModelId: string) {
    return this.client.conversations().models(conversationalModelId).delete();
  }

  async getConversationalModel(conversationalModelId: string) {
    return this.client.conversations().models(conversationalModelId).retrieve();
  }

  async getConversationalModels() {
    return this.client.conversations().models().retrieve();
  }

  async createNLSearchModel(schema: NLSearchModelCreateSchema) {
    return this.client.nlSearchModels().create(schema);
  }

  async getNLSearchModels() {
    return this.client.nlSearchModels().retrieve();
  }

  async getNLSearchModel(nlSearchModelId: string) {
    return this.client.nlSearchModels(nlSearchModelId).retrieve();
  }

  async updateNLSearchModel(
    nlSearchModelId: string,
    schema: NLSearchModelCreateSchema,
  ) {
    return this.client.nlSearchModels(nlSearchModelId).update(schema);
  }

  async deleteNLSearchModel(nlSearchModelId: string) {
    return this.client.nlSearchModels(nlSearchModelId).delete();
  }

  async createStemmingDictionary(
    dictionaryId: string,
    schema: string | StemmingDictionaryCreateSchema[],
  ) {
    return this.client.stemming.dictionaries().upsert(dictionaryId, schema);
  }

  async getStemmingDictionaries() {
    return this.client.stemming.dictionaries().retrieve();
  }

  async getStemmingDictionary(stemmingId: string) {
    return this.client.stemming.dictionaries(stemmingId).retrieve();
  }

  async deleteStemmingDictionary(dictionaryId: string) {
    await this.request(
      "DELETE",
      `/stemming/dictionaries/${encodeURIComponent(dictionaryId)}`,
    );
  }

  async cloneCollectionSchema(
    existingCollection: string,
    newCollection: string,
    copyDocuments = false,
  ) {
    const query = new URLSearchParams({ src_name: existingCollection });
    if (copyDocuments) query.set("copy_documents", "true");
    await this.request("POST", `/collections?${query}`, {
      body: { name: newCollection },
      timeoutMs: copyDocuments ? 600_000 : undefined,
    });
  }

  async exportCollectionDocuments(
    collectionName: string,
    filterBy?: string,
    excludeFields?: string,
    includeFields?: string,
  ) {
    return this.client.collections(collectionName).documents().exportStream({
      filter_by: filterBy,
      exclude_fields: excludeFields,
      include_fields: includeFields,
    });
  }
}
