import { db } from "@/db";
import { auditLogs } from "@/db/schema";

/** 记录后台操作日志（失败不影响主流程） */
export async function logAudit(
  actor: string,
  action: string,
  targetType: string,
  targetId: number | null,
  detail = "",
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actor,
      action,
      targetType,
      targetId,
      detail: detail.slice(0, 500),
    });
  } catch {
    // ignore
  }
}
