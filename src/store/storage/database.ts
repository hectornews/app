import { openDatabaseSync } from "expo-sqlite";

const DATABASE_VERSION = 2;
const DATABASE_NAME = "hector.db";

const $database = openDatabaseSync(DATABASE_NAME);

(async () => {
  const result = await $database.getFirstAsync<{ user_version: number }>(`PRAGMA user_version`);
  const version = result?.user_version ?? 0;

  if (version >= DATABASE_VERSION)
    return console.debug(`[database] migration skipped: ${version} ≥ ${DATABASE_VERSION}`);

  console.debug(`[database] migration required: ${version} → ${DATABASE_VERSION}`);

  await $database.execAsync(`PRAGMA journal_mode = WAL;`);
  await $database.withExclusiveTransactionAsync(async (tx) => {
    if (version < 1) {
      await tx.execAsync(`
        CREATE TABLE bookmarks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          item INTEGER NOT NULL,
          UNIQUE (item)
        );
        CREATE TABLE reads (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          item INTEGER NOT NULL,
          UNIQUE (item)
        );
        CREATE TABLE favorites (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          item INTEGER NOT NULL,
          owner TEXT NOT NULL,
          UNIQUE (item, owner)
        );
        CREATE TABLE upvotes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          item INTEGER NOT NULL,
          timestamp INTEGER,
          owner TEXT NOT NULL,
          UNIQUE (item, owner)
        );
      `);
    }
    if (version < 2) {
      await tx.execAsync(`
        CREATE TABLE snapshots (
          item INTEGER PRIMARY KEY,
          story TEXT NOT NULL,
          comments TEXT NOT NULL,
          story_created_at INTEGER NOT NULL,
          timestamp INTEGER NOT NULL
        );
      `);
    }
    await tx.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  });
})().catch((error) => console.error("[database] migration failed:", error));

export default $database;
