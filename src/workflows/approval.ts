import type { ApprovalRequest } from "../domain/types.js";
import { newId, nowIso } from "../domain/ids.js";

export function createApprovalRequest(input: {
  taskId: string;
  action: ApprovalRequest["action"];
  requestedBy: string;
  preview: string;
  approvedBy?: string;
}): ApprovalRequest {
  const createdAt = nowIso();

  if (input.approvedBy) {
    return {
      id: newId("approval"),
      taskId: input.taskId,
      action: input.action,
      status: "approved",
      requestedBy: input.requestedBy,
      approvedBy: input.approvedBy,
      createdAt,
      resolvedAt: createdAt,
      preview: input.preview
    };
  }

  return {
    id: newId("approval"),
    taskId: input.taskId,
    action: input.action,
    status: "pending",
    requestedBy: input.requestedBy,
    createdAt,
    preview: input.preview
  };
}

export function markCompleted(approval: ApprovalRequest): ApprovalRequest {
  return {
    ...approval,
    status: "completed",
    resolvedAt: nowIso()
  };
}
