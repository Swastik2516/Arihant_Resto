import { Schema, model, Document, Types } from 'mongoose';

export interface IFoodVariant {
  name: string;
  pricePaise: number;
}

export interface IFoodItem extends Document {
  name: string;
  itemCode: string;
  category: Types.ObjectId;
  description?: string;
  pricePaise: number;          // full / single price in paise
  halfPricePaise?: number;     // optional half portion
  variants: IFoodVariant[];
  hasVariants: boolean;
  isVegetarian: boolean;
  imageUrl?: string;
  isAvailable: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const FoodItemSchema = new Schema<IFoodItem>(
  {
    name:           { type: String, required: true, trim: true },
    itemCode:       { type: String, required: true, unique: true, trim: true, uppercase: true },
    category:       { type: Schema.Types.ObjectId, ref: 'FoodCategory', required: true },
    description:    { type: String, trim: true },
    pricePaise:     { type: Number, required: true, min: 0 },
    halfPricePaise: { type: Number, min: 0 },
    variants:       { type: [{ name: { type: String, required: true, trim: true }, pricePaise: { type: Number, required: true, min: 0 } }], default: [] },
    hasVariants:    { type: Boolean, default: false },
    isVegetarian:   { type: Boolean, default: true },
    imageUrl:       { type: String },
    isAvailable:    { type: Boolean, default: true },
    isActive:       { type: Boolean, default: true },
  },
  { timestamps: true }
);

FoodItemSchema.index({ name: 'text', itemCode: 'text' });
FoodItemSchema.index({ category: 1, isActive: 1 });

export const FoodItem = model<IFoodItem>('FoodItem', FoodItemSchema);
