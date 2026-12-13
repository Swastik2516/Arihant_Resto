import { Schema, model, Document } from 'mongoose';

export type AccountStatus = 'ACTIVE' | 'DISABLED';
export type ManagerRole = 'MANAGER';

export interface IManager extends Document {
  name: string;
  username: string;
  email?: string;
  passwordHash: string;
  role: ManagerRole;
  accountStatus: AccountStatus;
  tokenVersion: number;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ManagerSchema = new Schema<IManager>(
  {
    name:         { type: String, required: true, trim: true },
    username:     { type: String, required: true, unique: true, trim: true, lowercase: true },
    email:        { type: String, trim: true, lowercase: true, sparse: true },
    passwordHash: { type: String, required: true },
    role:         { type: String, enum: ['MANAGER'], default: 'MANAGER' },
    accountStatus:{ type: String, enum: ['ACTIVE', 'DISABLED'], default: 'ACTIVE' },
    tokenVersion: { type: Number, default: 0 },
    lastLogin:    { type: Date },
  },
  { timestamps: true }
);

// Never include passwordHash in any JSON serialisation
ManagerSchema.set('toJSON', {
  transform: (_doc, ret) => {
    const r = ret as unknown as Record<string, unknown>;
    delete r['passwordHash'];
    delete r['__v'];
    return r;
  },
});

// Enforce single-manager constraint at DB level
ManagerSchema.index(
  { role: 1 },
  {
    unique: true,
    partialFilterExpression: { role: 'MANAGER' },
    name: 'single_manager_constraint',
  }
);

export const Manager = model<IManager>('Manager', ManagerSchema);
