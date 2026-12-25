import { seedDatabase } from "../seed/index.ts";
import { readConfig } from "./config.ts";
import { startServer } from "./server.ts";
import { openDatabase } from "./shared/database/open.ts";

const config = readConfig();
const db = openDatabase(config.databasePath);
if (config.seedWhenEmpty && !db.query("SELECT 1 FROM users LIMIT 1").get()) seedDatabase(db);
const server = startServer(db, config);
console.log(`Rukun API is running at ${server.url}`);
