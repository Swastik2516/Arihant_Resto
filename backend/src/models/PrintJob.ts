import { Schema, model, Document, Types } from 'mongoose';

export type PrintJobType   = 'KOT' | 'BILL' | 'TEST';
export type PrintJobStatus = 'QUEUED' | 'PRINTING' | 'SUBMITTED' | 'FAILED';

export interface IPrintJob extends Document {
  type: PrintJobType;
  referenceId: string;
  referenceNumber: string;
  printerName: string;
  copies: number;
  content: string;
  status: PrintJobStatus;
  retryCount: number;
  errorMessage?: string;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PrintJobSchema = new Schema<IPrintJob>(
  {
    type:            { type: String, enum: ['KOT', 'BILL', 'TEST'], required: true },
    referenceId:     { type: String, required: true },
    referenceNumber: { type: String, required: true },
    printerName:     { type: String, default: '' },
    copies:          { type: Number, default: 1, min: 1, max: 5 },
    content:         { type: String, required: true },
    status:          { type: String, enum: ['QUEUED', 'PRINTING', 'SUBMITTED', 'FAILED'], default: 'QUEUED' },
    retryCount:      { type: Number, default: 0 },
    errorMessage:    { type: String },
    createdBy:       { type: Schema.Types.ObjectId, ref: 'Manager', required: true },
  },
  { timestamps: true }
);

PrintJobSchema.index({ status: 1, createdAt: 1 });
PrintJobSchema.index({ referenceId: 1 });

export const PrintJob = model<IPrintJob>('PrintJob', PrintJobSchema);
