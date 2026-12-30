import z from "zod";

const DatabaseAdapterSchema = z.enum(["memory", "sqlite"]);

export const SQLITE_DB_PATH =
  process.env.SQLITE_DB_PATH || "/app/data/database.sqlite";
export const DATABASE_ADAPTER = DatabaseAdapterSchema.catch("sqlite").parse(
  process.env.DATABASE_ADAPTER,
);
// Env vars are strings, so Boolean("false") would be true.
export const DISABLE_REGISTRATION = ["true", "1", "yes"].includes(
  process.env.DISABLE_REGISTRATION?.trim().toLowerCase() ?? "",
);
