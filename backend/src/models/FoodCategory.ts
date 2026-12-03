import { Schema, model, Document } from 'mongoose';

export interface IFoodCategory extends Document {
  name: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const FoodCategorySchema = new Schema<IFoodCategory>(
  {
    name:         { type: String, required: true, trim: true, unique: true },
    description:  { type: String, trim: true },
    displayOrder: { type: Number, default: 0 },
    isActive:     { type: Boolean, default: true },
  },
  { timestamps: true }
);

FoodCategorySchema.index({ displayOrder: 1 });

export const FoodCategory = model<IFoodCategory>('FoodCategory', FoodCategorySchema);
