import sqlite3 from "sqlite3";
import { drizzle } from "drizzle-orm/sqlite3";
import * as schema from "@shared/schema";
import { sql } from "drizzle-orm";

sqlite3.verbose();
const sqlite = new sqlite3.Database("./data/app.db");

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