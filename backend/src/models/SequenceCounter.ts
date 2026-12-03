import { Schema, model, Document } from 'mongoose';

export interface ISequenceCounter extends Document {
  key: string;
  lastNumber: number;
}

const SequenceCounterSchema = new Schema<ISequenceCounter>({
  key:        { type: String, required: true, unique: true },
  lastNumber: { type: Number, default: 0 },
});

export const SequenceCounter = model<ISequenceCounter>('SequenceCounter', SequenceCounterSchema);

