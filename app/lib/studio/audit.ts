import "server-only";
import { getDb } from "../db";
import { auditLog } from "../db/schema";

export function logAudit(userId: string | null, action: string, target = "", detail = "") {
  getDb().insert(auditLog).values({ userId, action, target, detail }).run();
}
