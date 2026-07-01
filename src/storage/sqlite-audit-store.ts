import { DatabaseSync } from "node:sqlite";
import type { AuditStore } from "../domain/ports.js";
import type { AuditLogEntry } from "../domain/types.js";

export class SqliteAuditStore implements AuditStore {
  private db: DatabaseSync;

  constructor(databasePath: string) {
    this.db = new DatabaseSync(databasePath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        action TEXT NOT NULL,
        actor TEXT NOT NULL,
        target TEXT NOT NULL,
        status TEXT NOT NULL,
        metadata TEXT NOT NULL,
        created_at TEXT NOT NULL
      )
    `);
  }

  async append(entry: AuditLogEntry): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO audit_logs (id, action, actor, target, status, metadata, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        entry.id,
        entry.action,
        entry.actor,
        entry.target,
        entry.status,
        JSON.stringify(entry.metadata),
        entry.createdAt
      );
  }

  async list(): Promise<AuditLogEntry[]> {
    const rows = this.db
      .prepare("SELECT id, action, actor, target, status, metadata, created_at FROM audit_logs ORDER BY created_at ASC")
      .all() as Array<{
        id: string;
        action: AuditLogEntry["action"];
        actor: string;
        target: string;
        status: AuditLogEntry["status"];
        metadata: string;
        created_at: string;
      }>;

    return rows.map((row) => ({
      id: row.id,
      action: row.action,
      actor: row.actor,
      target: row.target,
      status: row.status,
      metadata: JSON.parse(row.metadata) as Record<string, unknown>,
      createdAt: row.created_at
    }));
  }

  async clear(): Promise<void> {
    this.db.prepare("DELETE FROM audit_logs").run();
  }
}
