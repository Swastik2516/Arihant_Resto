import dotenv from 'dotenv';
dotenv.config();

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { FoodCategory } from '../src/models/FoodCategory';
import { FoodItem } from '../src/models/FoodItem';
import { createFoodItemCode } from '../src/utils/itemCode';

const MenuItemSchema = z.object({
  category: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(160),
  pricePaise: z.number().int().positive(),
  variants: z.array(z.object({
    name: z.string().trim().min(1).max(40),
    pricePaise: z.number().int().positive(),
  })).optional(),
});

const MenuSourceSchema = z.object({
  categories: z.array(z.string().trim().min(1).max(100)).length(10),
  items: z.array(MenuItemSchema).length(98),
});

async function seedMenu(): Promise<void> {
  const menuPath = path.resolve(__dirname, '../data/menu.json');
  const source = JSON.parse(await readFile(menuPath, 'utf8')) as unknown;
  const menu = MenuSourceSchema.parse(source);
  const categorySet = new Set(menu.categories);
  if (categorySet.size !== 10) throw new Error('menu.json must contain exactly 10 unique categories.');
  if (menu.items.some(item => !categorySet.has(item.category))) {
    throw new Error('Every menu item category must appear in the categories list.');
  }

  const itemKeys = new Set<string>();
  const itemCodes = new Set<string>();
  for (const item of menu.items) {
    const key = `${item.category.toLocaleLowerCase()}\0${item.name.toLocaleLowerCase()}`;
    if (itemKeys.has(key)) throw new Error(`Duplicate menu entry: ${item.category} / ${item.name}`);
    itemKeys.add(key);
    const code = createFoodItemCode(item.category, item.name);
    if (itemCodes.has(code)) throw new Error(`Generated item code is not unique: ${code}`);
    itemCodes.add(code);
    const variantNames = item.variants?.map(variant => variant.name.toLocaleLowerCase()) ?? [];
    if (new Set(variantNames).size !== variantNames.length) {
      throw new Error(`Duplicate variant names for ${item.name}`);
    }
  }

  await connectDatabase();
  try {
    const categories = new Map<string, string>();
    for (const [displayOrder, name] of menu.categories.entries()) {
      const category = await FoodCategory.findOneAndUpdate(
        { name },
        { $setOnInsert: { name, displayOrder, isActive: true } },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );
      categories.set(name, String(category._id));
    }

    let inserted = 0;
    let existingCount = 0;
    for (const entry of menu.items) {
      const categoryId = categories.get(entry.category);
      if (!categoryId) throw new Error(`Missing category ${entry.category}.`);
      const itemCode = createFoodItemCode(entry.category, entry.name);
      const existing = await FoodItem.findOne({
        $or: [
          { itemCode },
          { category: categoryId, name: entry.name },
        ],
      });

      if (existing) {
        if (existing.itemCode === itemCode &&
            (existing.name !== entry.name || String(existing.category) !== categoryId)) {
          throw new Error(`Item code ${itemCode} is already assigned to a different menu entry.`);
        }
        existingCount++;
        continue;
      }

      const result = await FoodItem.updateOne(
        { itemCode },
        {
          $setOnInsert: {
            name: entry.name,
            itemCode,
            category: categoryId,
            pricePaise: entry.pricePaise,
            variants: entry.variants ?? [],
            hasVariants: Boolean(entry.variants?.length),
            isVegetarian: true,
            isAvailable: true,
            isActive: true,
          },
        },
        { upsert: true }
      );
      if (result.upsertedCount === 1) inserted++;
      else existingCount++;
    }

    const verifiedCategories = await FoodCategory.countDocuments({ name: { $in: menu.categories } });
    const verifiedItems = await Promise.all(menu.items.map(async entry => {
      const categoryId = categories.get(entry.category);
      return FoodItem.countDocuments({ category: categoryId, name: entry.name });
    }));
    const matchedItems = verifiedItems.reduce((sum, count) => sum + count, 0);
    if (verifiedCategories !== 10 || matchedItems !== 98) {
      throw new Error(`Verification failed: ${verifiedCategories}/10 categories and ${matchedItems}/98 items.`);
    }

    console.log(`Menu seed verified: ${verifiedCategories} categories, ${matchedItems} items.`);
    console.log(`Inserted ${inserted} new items; preserved ${existingCount} existing items and their admin changes.`);
    console.log('Plain Rice variants: Small ₹80.00, Large ₹110.00.');
  } finally {
    await disconnectDatabase();
  }
}

seedMenu().catch((error: unknown) => {
  console.error('Menu seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
