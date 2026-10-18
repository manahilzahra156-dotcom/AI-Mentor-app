import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(
  process.cwd(),
  "backend",
  "database",
  "ai_mentor.db"
);

const db = new Database(dbPath);

// Enable foreign-key protection
db.pragma("foreign_keys = ON");

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

export default db;