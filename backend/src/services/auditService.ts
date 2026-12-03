import { Types } from 'mongoose';
import { AuditLog } from '../models/AuditLog';

export interface AuditParams {
  actorId?: string | Types.ObjectId;
  actorUsername: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ip?: string;
  throwOnError?: boolean;
}

export async function logAudit(params: AuditParams): Promise<void> {
  try {
    await AuditLog.create({
      actorId: params.actorId,
      actorUsername: params.actorUsername,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      details: params.details,
      ip: params.ip,
    });
  } catch (err) {
    console.error('[AUDIT ERROR]', err instanceof Error ? err.message : 'unknown');
    if (params.throwOnError) throw err;
  }
}

