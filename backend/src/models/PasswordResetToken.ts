import { Schema, model, Document, Types } from 'mongoose';

export interface IPasswordResetToken extends Document {
  customerId: Types.ObjectId;
  tokenHash: string;
  expiresAt: Date;
  usedAt?: Date;
  createdAt: Date;
}

const PasswordResetTokenSchema = new Schema<IPasswordResetToken>(
  {
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    tokenHash:  { type: String, required: true },
    expiresAt:  { type: Date, required: true },
    usedAt:     { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

PasswordResetTokenSchema.index({ tokenHash: 1 });
PasswordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordResetToken = model<IPasswordResetToken>('PasswordResetToken', PasswordResetTokenSchema);
