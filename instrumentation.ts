export async function register() {
  // This file is also bundled for the edge runtime, where the native SQLite
  // module can't load. Next.js drops this branch there.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { migrateDatabase } = await import("./instrumentation_node");
    await migrateDatabase();
  }
}
