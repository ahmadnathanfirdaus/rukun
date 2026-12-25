import { Database } from "bun:sqlite";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const MIGRATIONS = join(import.meta.dir, "../../../migrations");

/** Expects foreign keys to be off, so that a migration can rebuild a table that others refer to. */
const migrate = (db: Database, until = "~"): void => {
  db.run("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)");
  const applied = new Set(db.query<{ name: string }, []>("SELECT name FROM schema_migrations").all().map((r) => r.name));
  for (const name of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql") && f <= until).sort()) {
    if (applied.has(name)) continue;
    db.transaction(() => {
      db.run(readFileSync(join(MIGRATIONS, name), "utf8"));
      if (db.query("PRAGMA foreign_key_check").get()) throw new Error(`Migration ${name} left broken references behind`);
      db.run("INSERT INTO schema_migrations (name) VALUES (?)", [name]);
    })();
  }
};

/** Opens the database and brings its schema up to date. Use ":memory:" in tests. `until` names the last migration to apply. */
export const openDatabase = (path: string, until?: string): Database => {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new Database(path, { create: true, strict: true });
  db.run("PRAGMA journal_mode = WAL");
  // Has no effect inside a transaction, so it cannot be part of a migration.
  db.run("PRAGMA foreign_keys = OFF");
  migrate(db, until);
  db.run("PRAGMA foreign_keys = ON");
  return db;
};
