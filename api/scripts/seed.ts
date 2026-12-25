import { existsSync, rmSync } from "node:fs";
import { seedDatabase } from "../seed/index.ts";
import { readConfig } from "../src/config.ts";
import { openDatabase } from "../src/shared/database/open.ts";

// Starts over: everything in the local database is replaced by fresh dummy data.
const { databasePath } = readConfig();
for (const file of [databasePath, `${databasePath}-wal`, `${databasePath}-shm`]) if (existsSync(file)) rmSync(file);
const started = performance.now();
seedDatabase(openDatabase(databasePath));
console.log(`Made the sample data in ${Math.round(performance.now() - started)} ms at ${databasePath}`);
