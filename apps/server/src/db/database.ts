import fs from "node:fs";
import path from "node:path";
import initSqlJs, { type Database, type SqlJsStatic } from "sql.js";

export type AppDatabase = {
  db: Database;
  persist: () => void;
};

export async function openDatabase(filePath: string): Promise<AppDatabase> {
  const SQL: SqlJsStatic = await initSqlJs();
  const inMemory = filePath === ":memory:";
  if (!inMemory) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }
  const existing = !inMemory && fs.existsSync(filePath) ? fs.readFileSync(filePath) : undefined;
  const db = existing ? new SQL.Database(existing) : new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS missions (
      id TEXT PRIMARY KEY,
      field_columns INTEGER NOT NULL,
      field_rows INTEGER NOT NULL,
      status TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      started_at INTEGER,
      completed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS telemetry_events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      source TEXT NOT NULL,
      target TEXT,
      priority TEXT NOT NULL,
      payload TEXT NOT NULL,
      topic TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      source TEXT NOT NULL,
      target TEXT,
      priority TEXT NOT NULL,
      payload TEXT NOT NULL,
      topic TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_batches (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      source TEXT NOT NULL,
      target TEXT,
      priority TEXT NOT NULL,
      payload TEXT NOT NULL,
      topic TEXT NOT NULL
    );
  `);

  const persist = () => {
    if (inMemory) return;
    const data = db.export();
    fs.writeFileSync(filePath, Buffer.from(data));
  };

  persist();
  return { db, persist };
}
