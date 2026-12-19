import { Prisma } from '@prisma/client';
import prisma from './prisma';

export interface AuditLogEntry {
  userId?: string;
  action: string;
  entityName?: string;
  entityId?: string;
  newValues?: Prisma.InputJsonValue;
  ipAddress?: string;
}

export async function createAuditLog(entry: AuditLogEntry): Promise<void> {
  await prisma.auditLog.create({
    data: {
      userId: entry.userId,
      action: entry.action,
      entityName: entry.entityName,
      entityId: entry.entityId,
      newValues: entry.newValues,
      ipAddress: entry.ipAddress,
    },
  });
}
