import { Schema, model, Document, Types } from 'mongoose';

export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING' | 'INACTIVE';

export interface IRestaurantTable extends Document {
  tableNumber: number;
  tableName: string;
  capacity?: number;
  section?: string;
  status: TableStatus;
  activeOrderId?: Types.ObjectId;
  occupiedSince?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TableSchema = new Schema<IRestaurantTable>(
  {
    tableNumber:   { type: Number, required: true, unique: true },
    tableName:     { type: String, required: true, trim: true },
    capacity:      { type: Number, min: 1 },
    section:       { type: String, trim: true },
    status:        { type: String, enum: ['AVAILABLE','OCCUPIED','RESERVED','CLEANING','INACTIVE'], default: 'AVAILABLE' },
    activeOrderId: { type: Schema.Types.ObjectId, ref: 'Order' },
    occupiedSince: { type: Date },
    isActive:      { type: Boolean, default: true },
  },
  { timestamps: true }
);

TableSchema.index({ status: 1, isActive: 1 });

export const RestaurantTable = model<IRestaurantTable>('RestaurantTable', TableSchema);
