import { fetchServerById } from "@/actions";
import Typesense from "typesense";
import { TypesenseClientActions } from "./typesense_actions";
import { CreateTypesenseServer } from "@/better_auth_plugins/typesense_plugin/typings";
import { LRUCache } from "lru-cache";
import { auth } from "@/auth/server";
import { headers } from "next/headers";

type ServerConnection = Pick<
  CreateTypesenseServer,
  "host" | "port" | "protocol" | "path" | "apiKey"
>;

/** Snapshots, compactions and schema changes can run for minutes. */
const LONG_OPERATION_TIMEOUT_SECONDS = 600;

const createClient = (
  { host, port, protocol, path, apiKey }: ServerConnection,
  options: { connectionTimeoutSeconds: number; numRetries: number },
) =>
  new Typesense.Client({
    nodes: [
      { host, port: port!, protocol: protocol!, path: path ?? undefined },
    ],
    apiKey,
    retryIntervalSeconds: 1,
    ...options,
  });

const createActions = (server: ServerConnection) =>
  new TypesenseClientActions(
    createClient(server, { connectionTimeoutSeconds: 20, numRetries: 3 }),
    // Never retried: repeating a half-finished write or snapshot is not safe.
    createClient(server, {
      connectionTimeoutSeconds: LONG_OPERATION_TIMEOUT_SECONDS,
      numRetries: 0,
    }),
  );

export class TypesenseClient {
  private instanceClients: LRUCache<
    string,
    { actions: TypesenseClientActions; revision: number }
  >;

  constructor() {
    this.instanceClients = new LRUCache({
      max: 100,
      ttl: 1000 * 60 * 60, // 60 minutes
      updateAgeOnGet: true,
    });
  }

  async getInstance(serverId: string): Promise<TypesenseClientActions | null> {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session) {
      throw new Error("UNAUTHORIZED");
    }
    // Looked up on every call, even when a client is cached: this is what
    // verifies that the server belongs to the signed in user.
    const response = await fetchServerById(serverId);
    if (!response?.server) {
      return null;
    }
    const { server } = response;
    const revision = new Date(server.updatedAt ?? server.createdAt).getTime();
    const cached = this.instanceClients.get(serverId);
    if (cached && cached.revision === revision) return cached.actions;
    try {
      const actions = createActions(server);
      this.instanceClients.set(serverId, { actions, revision });
      return actions;
    } catch {
      return null;
    }
  }

  deleteInstane(serverId: string) {
    this.instanceClients.delete(serverId);
  }

  async createSingleInstance(
    config: CreateTypesenseServer,
  ): Promise<TypesenseClientActions | null> {
    try {
      return createActions(config);
    } catch {
      return null;
    }
  }
}
