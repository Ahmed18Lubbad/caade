import { prisma } from '../database/prisma.js';

export async function logAudit(adminId: string | null, action: string, entity?: string, entityId?: string, ip?: string) {
  try {
    await prisma.auditLog.create({ data: { adminId: adminId ?? undefined, action, entity, entityId, ip } });
  } catch {
    // Do not block operation on audit failure; but log.
    console.error('Audit log failed', action);
  }
}
