import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "@shared/schema";
import { sql } from "drizzle-orm";

const sqlite = new Database("./data/app.db");
sqlite.pragma("journal_mode = WAL");

export const db = drizzle(sqlite, { schema });

// Initialize schema if needed
try {
  db.run(
    sql`
    CREATE TABLE IF NOT EXISTS selected_teams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER NOT NULL UNIQUE,
      name TEXT NOT NULL,
      logo TEXT NOT NULL,
      color TEXT NOT NULL
    )
  `
  );
} catch (e) {
  // Table might already exist
}