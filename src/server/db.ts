import type { DatabaseSync } from "node:sqlite";

/** The little that the boards need from a database. Written so that Cloudflare D1 fits it as well as the SQLite file used here. */
export interface Db {
  all<T>(sql: string, ...args: (string | number | null)[]): Promise<T[]>;
  /** How many rows changed. */
  run(sql: string, ...args: (string | number | null)[]): Promise<number>;
}

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS plays (day TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL, face TEXT NOT NULL, started INTEGER NOT NULL, solved INTEGER, ms INTEGER, PRIMARY KEY (day, player)) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS supporters (id TEXT PRIMARY KEY, name TEXT NOT NULL, message TEXT NOT NULL, coffee TEXT NOT NULL, at INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0, shown INTEGER NOT NULL DEFAULT 1) WITHOUT ROWID`,
  `CREATE TABLE IF NOT EXISTS visits (day TEXT PRIMARY KEY, n INTEGER NOT NULL, minute INTEGER NOT NULL, burst INTEGER NOT NULL) WITHOUT ROWID`,
];

let open: Promise<Db | null> | undefined;
/** The file named by BOARD_DB, or null: then the site works as before and the boards say that they are closed. */
export function openDb(): Promise<Db | null> {
  return (open ??= (async () => {
    const file = process.env.BOARD_DB;
    if (!file) return null;
    const { DatabaseSync } = await import("node:sqlite");
    const db: DatabaseSync = new DatabaseSync(file);
    db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000;");
    for (const s of SCHEMA) db.exec(s);
    return {
      all: async <T,>(sql: string, ...args: (string | number | null)[]) => db.prepare(sql).all(...args) as T[],
      run: async (sql: string, ...args: (string | number | null)[]) => Number(db.prepare(sql).run(...args).changes),
    };
  })().catch((e) => {
    console.error("The board database could not be opened:", e);
    open = undefined;
    return null;
  }));
}
