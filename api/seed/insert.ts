import type { Database } from "bun:sqlite";

type Value = string | number | null;
/** One prepared statement per table. Rows give their values in the order of the columns. */
export const inserter = <const Columns extends readonly string[]>(db: Database, table: string, columns: Columns) => {
  const statement = db.prepare(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`);
  return (...values: { [K in keyof Columns]: Value }): void => void statement.run(...(values as unknown as Value[]));
};
