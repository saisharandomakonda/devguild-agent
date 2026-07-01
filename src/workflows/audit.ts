import type { AuditStore } from "../domain/ports.js";
import type { AuditLogEntry } from "../domain/types.js";
import { newId, nowIso } from "../domain/ids.js";

export async function recordAudit(store: AuditStore, input: Omit<AuditLogEntry, "id" | "createdAt">): Promise<void> {
  await store.append({
    id: newId("audit"),
    createdAt: nowIso(),
    ...input
  });
}
