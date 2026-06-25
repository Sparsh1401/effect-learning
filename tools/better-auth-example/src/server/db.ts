import { Database } from "bun:sqlite"
import { SqliteClient } from "@effect/sql-sqlite-bun"

// Shared database filename
export const DATABASE_FILE = "auth.db"

// Direct database connection for BetterAuth
// BetterAuth needs synchronous access at config time and manages its own schema
export const db = new Database(DATABASE_FILE)

// Effect SQL layer for app-specific queries
// Creates its own connection to the same file - SQLite WAL handles concurrent access
export const SqlLive = SqliteClient.layer({ filename: DATABASE_FILE })
