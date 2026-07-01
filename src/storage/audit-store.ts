import type { AuditStore } from "../domain/ports.js";
import type { AuditLogEntry } from "../domain/types.js";

export class MemoryAuditStore implements AuditStore {
  private entries: AuditLogEntry[] = [];

  async append(entry: AuditLogEntry): Promise<void> {
    this.entries.push(entry);
  }

  async list(): Promise<AuditLogEntry[]> {
    return [...this.entries];
  }

  async clear(): Promise<void> {
    this.entries = [];
  }
}
