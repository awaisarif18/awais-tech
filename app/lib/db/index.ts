import "server-only";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as schema from "./schema";

export type Db = BetterSQLite3Database<typeof schema>;

export const dataPaths = {
  db: process.env.BLOG_DB_PATH ?? path.join(process.cwd(), ".data", "blog.db"),
  media: process.env.BLOG_MEDIA_DIR ?? path.join(process.cwd(), ".data", "media"),
  migrations: process.env.BLOG_MIGRATIONS_DIR ?? path.join(process.cwd(), "drizzle"),
};

const globalForDb = globalThis as unknown as { blogDb?: Db };

function open(): Db {
  // Pages must read the request (headers, connection) before touching the database.
  if (process.env.NEXT_PHASE === "phase-production-build") throw new Error("The blog database was opened during the build.");
  mkdirSync(path.dirname(dataPaths.db), { recursive: true });
  const sqlite = new Database(dataPaths.db);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("synchronous = NORMAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: dataPaths.migrations });
  return db;
}

/** Opens the database on first use and applies any pending migrations. */
export function getDb(): Db {
  globalForDb.blogDb ??= open();
  return globalForDb.blogDb;
}
