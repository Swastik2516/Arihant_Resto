import { createHash } from 'node:crypto';

export function createFoodItemCode(category: string, name: string): string {
  const slug = (value: string) =>
    value.normalize('NFKD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase();
  const categoryPrefix = slug(category).slice(0, 6) || 'ITEM';
  const namePrefix = slug(name).slice(0, 18) || 'FOOD';
  const permanentSuffix = createHash('sha1').update(`${category}\0${name}`).digest('hex').slice(0, 8).toUpperCase();
  return `${categoryPrefix}-${namePrefix}-${permanentSuffix}`;
}
