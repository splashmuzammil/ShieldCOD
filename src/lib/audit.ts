import { randomUUID } from 'node:crypto';
import { db } from '../db/index.ts';
import { auditLogs } from '../db/schema.ts';

export async function recordAuditLog(params: {
  storeId: string;
  actorEmail: string;
  action: string;
  target: string;
  details?: string;
}) {
  try {
    await db.insert(auditLogs).values({
      id: randomUUID(),
      storeId: params.storeId,
      actorEmail: params.actorEmail,
      action: params.action,
      target: params.target,
      details: params.details ?? '',
    });
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}
