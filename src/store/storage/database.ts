import { type SQLiteDatabase } from "expo-sqlite";

const DATABASE_VERSION = 1;

export const DATABASE_NAME = "hector.db";

export const migrateDatabase = async (db: SQLiteDatabase) => {
  const result = await db.getFirstAsync<{ user_version: number }>(`PRAGMA user_version`);
  const version = result?.user_version ?? 0;

  if (version >= DATABASE_VERSION)
    return console.log(`[database] already migrated: ${version} ≥ ${DATABASE_VERSION}`);

  if (version === 0) {
    console.warn(`[database] migrating: ${version} ≤ ${DATABASE_VERSION}`);
    await db.execAsync(`
      PRAGMA journal_mode = WAL;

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
  await db.runAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
};
