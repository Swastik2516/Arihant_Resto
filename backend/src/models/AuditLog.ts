import { Schema, model, Document, Types } from 'mongoose';

export interface IAuditLog extends Document {
  actorId?: Types.ObjectId;
  actorUsername: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ip?: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<IAuditLog>(
  {
    actorId:       { type: Schema.Types.ObjectId, ref: 'Manager' },
    actorUsername: { type: String, required: true },
    action:        { type: String, required: true },
    entityType:    { type: String, required: true },
    entityId:      { type: String },
    details:       { type: Schema.Types.Mixed },
    ip:            { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AuditLogSchema.index({ createdAt: -1 });
AuditLogSchema.index({ entityType: 1, entityId: 1 });
AuditLogSchema.index({ action: 1 });

export const AuditLog = model<IAuditLog>('AuditLog', AuditLogSchema);

