'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { apiDelete, apiGet, apiPost, apiPut } from '@/lib/api';

interface Category {
  _id: string;
  name: string;
  displayOrder: number;
  isActive: boolean;
}

interface Variant {
  name: string;
  pricePaise: number;
}

interface Item {
  _id: string;
  name: string;
  itemCode: string;
  description?: string;
  pricePaise: number;
  halfPricePaise?: number;
  variants?: Variant[];
  isAvailable: boolean;
  isActive: boolean;
  category: { _id: string; name: string } | string;
}

interface VariantInput {
  name: string;
  priceRupees: string;
}

interface ItemForm {
  name: string;
  itemCode: string;
  category: string;
  description: string;
  priceRupees: string;
  isAvailable: boolean;
  variants: VariantInput[];
}

const emptyItemForm = (): ItemForm => ({
  name: '',
  itemCode: '',
  category: '',
  description: '',
  priceRupees: '',
  isAvailable: true,
  variants: [],
});

const money = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const categoryId = (item: Item) => typeof item.category === 'string' ? item.category : item.category._id;
const categoryName = (item: Item) => typeof item.category === 'string' ? '—' : item.category.name;

export default function FoodMenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [itemForm, setItemForm] = useState<ItemForm>(emptyItemForm);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryNameInput, setCategoryNameInput] = useState('');

  async function load() {
    setError('');
    try {
      const [categoryData, itemData] = await Promise.all([
        apiGet<Category[]>('/api/menu/categories?includeInactive=true'),
        apiGet<Item[]>('/api/menu/items?includeInactive=true&limit=500'),
      ]);
      setCategories(categoryData);
      setItems(itemData);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load food menu.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return items.filter(item => {
      const matchesCategory = !filterCategory || categoryId(item) === filterCategory;
      const matchesSearch = !query || [item.name, item.itemCode, categoryName(item)]
        .some(value => value.toLocaleLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [items, search, filterCategory]);

  const activeItems = items.filter(item => item.isActive);
  const availableCount = activeItems.filter(item => item.isAvailable).length;
  const unavailableCount = activeItems.length - availableCount;

  function openAddItem() {
    setEditingItem(null);
    setItemForm({ ...emptyItemForm(), category: categories.find(category => category.isActive)?._id ?? '' });
    setItemDialogOpen(true);
  }

  function openEditItem(item: Item) {
    setEditingItem(item);
    const variants = item.variants?.length
      ? item.variants
      : item.halfPricePaise != null
        ? [{ name: 'Half', pricePaise: item.halfPricePaise }, { name: 'Full', pricePaise: item.pricePaise }]
        : [];
    setItemForm({
      name: item.name,
      itemCode: item.itemCode,
      category: categoryId(item),
      description: item.description ?? '',
      priceRupees: (item.pricePaise / 100).toFixed(2),
      isAvailable: item.isAvailable,
      variants: variants.map(variant => ({ name: variant.name, priceRupees: (variant.pricePaise / 100).toFixed(2) })),
    });
    setItemDialogOpen(true);
  }

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const price = Number(itemForm.priceRupees);
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(price * 100)) {
      setError('Enter a valid price greater than zero with no more than two decimal places.');
      return;
    }
    if (itemForm.variants.some(variant => {
      const variantPrice = Number(variant.priceRupees);
      return !variant.name.trim() || !Number.isFinite(variantPrice) || variantPrice <= 0 || !Number.isInteger(variantPrice * 100);
    })) {
      setError('Each variant needs a name and a valid price greater than zero.');
      return;
    }

    const payload = {
      name: itemForm.name.trim(),
      itemCode: itemForm.itemCode.trim() || undefined,
      category: itemForm.category,
      description: itemForm.description.trim(),
      pricePaise: Math.round(price * 100),
      variants: itemForm.variants.map(variant => ({ name: variant.name.trim(), pricePaise: Math.round(Number(variant.priceRupees) * 100) })),
      isAvailable: itemForm.isAvailable,
    };
    setError('');
    try {
      if (editingItem) {
        await apiPut(`/api/menu/items/${editingItem._id}`, { ...payload, halfPricePaise: null });
      } else {
        await apiPost('/api/menu/items', payload);
      }
      setItemDialogOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save food item.');
    }
  }

  function openAddCategory() {
    setEditingCategory(null);
    setCategoryNameInput('');
    setCategoryDialogOpen(true);
  }

  function openEditCategory(category: Category) {
    setEditingCategory(category);
    setCategoryNameInput(category.name);
    setCategoryDialogOpen(true);
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = categoryNameInput.trim();
    if (!name) return;
    setError('');
    try {
      if (editingCategory) {
        await apiPut(`/api/menu/categories/${editingCategory._id}`, { name });
      } else {
        await apiPost('/api/menu/categories', { name, displayOrder: categories.length });
      }
      setCategoryDialogOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save category.');
    }
  }

  async function toggleAvailability(item: Item) {
    setError('');
    try {
      await apiPut(`/api/menu/items/${item._id}`, { isAvailable: !item.isAvailable });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update availability.');
    }
  }

  async function toggleActive(item: Item) {
    if (item.isActive && !window.confirm(`Deactivate ${item.name}? The item will be hidden from new orders but retained in records.`)) return;
    setError('');
    try {
      if (item.isActive) await apiDelete(`/api/menu/items/${item._id}`);
      else await apiPut(`/api/menu/items/${item._id}`, { isActive: true });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to update food item.');
    }
  }

  if (loading) return <p className="py-8 text-center text-sm text-brand-muted">Loading food menu…</p>;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink">Food Menu</h1>
          <p className="mt-1 text-sm text-brand-muted">Manage items, prices, categories and availability.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={openAddCategory} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-brand-gold px-3 py-2 text-sm font-semibold text-brand-gold hover:bg-brand-cream">
            <Plus className="h-4 w-4" /> Add Category
          </button>
          <button type="button" onClick={openAddItem} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-gold px-3 py-2 text-sm font-semibold text-white hover:bg-[#805A19]">
            <Plus className="h-4 w-4" /> Add Food Item
          </button>
        </div>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          ['Total menu items', items.length],
          ['Total categories', categories.length],
          ['Available items', availableCount],
          ['Unavailable items', unavailableCount],
        ].map(([label, count]) => (
          <article key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-brand-muted">{label}</p>
            <p className="mt-1 text-2xl font-bold text-brand-ink">{count}</p>
          </article>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-wrap gap-3">
          <label className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search code, food or category" className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-gold" />
          </label>
          <select value={filterCategory} onChange={event => setFilterCategory(event.target.value)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm">
            <option value="">All categories</option>
            {categories.map(category => <option key={category._id} value={category._id}>{category.name}{category.isActive ? '' : ' (inactive)'}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-brand-muted">
                <th className="px-3 py-3">Item code</th>
                <th className="px-3 py-3">Food name</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Price</th>
                <th className="px-3 py-3">Availability</th>
                <th className="px-3 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(item => (
                <tr key={item._id} className={`border-b border-slate-100 last:border-0 ${item.isActive ? '' : 'bg-slate-50 text-slate-500'}`}>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-xs">{item.itemCode}</td>
                  <td className="px-3 py-3 font-medium">{item.name}{!item.isActive && <span className="ml-2 text-xs">(inactive)</span>}</td>
                  <td className="px-3 py-3">{categoryName(item)}</td>
                  <td className="px-3 py-3">
                    {item.variants?.length
                      ? <span className="block">{item.variants.map(variant => `${variant.name}: ${money(variant.pricePaise)}`).join(' · ')}</span>
                      : item.halfPricePaise != null
                        ? <span>Half: {money(item.halfPricePaise)} · Full: {money(item.pricePaise)}</span>
                        : money(item.pricePaise)}
                  </td>
                  <td className="px-3 py-3">
                    <button type="button" disabled={!item.isActive} onClick={() => void toggleAvailability(item)} className={`rounded-full px-2.5 py-1 text-xs font-semibold disabled:cursor-not-allowed ${item.isAvailable && item.isActive ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                      {item.isAvailable && item.isActive ? 'Available' : 'Unavailable'}
                    </button>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <button type="button" aria-label={`Edit ${item.name}`} onClick={() => openEditItem(item)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                      <button type="button" onClick={() => void toggleActive(item)} className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold ${item.isActive ? 'border-red-200 text-red-700 hover:bg-red-50' : 'border-green-200 text-green-700 hover:bg-green-50'}`}>
                        {item.isActive ? <><Trash2 className="h-3.5 w-3.5" /> Deactivate</> : 'Restore'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!filteredItems.length && <tr><td colSpan={6} className="px-3 py-10 text-center text-brand-muted">No food items match this filter.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold text-brand-ink">Categories</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map(category => (
            <button key={category._id} type="button" onClick={() => openEditCategory(category)} className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 text-sm hover:border-brand-gold">
              {category.name}{!category.isActive && <span className="text-xs text-slate-500">(inactive)</span>} <Pencil className="h-3 w-3" />
            </button>
          ))}
          {!categories.length && <p className="text-sm text-brand-muted">No categories have been created.</p>}
        </div>
      </section>

      {itemDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3" role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="item-dialog-title" className="max-h-[95vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <header className="mb-4 flex items-center justify-between">
              <h2 id="item-dialog-title" className="text-lg font-bold text-brand-ink">{editingItem ? 'Edit Food Item' : 'Add Food Item'}</h2>
              <button type="button" aria-label="Close dialog" onClick={() => setItemDialogOpen(false)} className="rounded p-1 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </header>
            <form onSubmit={event => void saveItem(event)} className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">Food name
                <input required maxLength={160} value={itemForm.name} onChange={event => setItemForm({ ...itemForm, name: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="text-sm font-medium">Item code (auto-generated if blank)
                <input maxLength={40} value={itemForm.itemCode} onChange={event => setItemForm({ ...itemForm, itemCode: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="text-sm font-medium">Category
                <select required value={itemForm.category} onChange={event => setItemForm({ ...itemForm, category: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                  <option value="">Select category</option>
                  {categories.filter(category => category.isActive).map(category => <option key={category._id} value={category._id}>{category.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium">Base price (₹)
                <input required type="number" min="0.01" step="0.01" value={itemForm.priceRupees} onChange={event => setItemForm({ ...itemForm, priceRupees: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <label className="text-sm font-medium sm:col-span-2">Description
                <textarea maxLength={1000} rows={2} value={itemForm.description} onChange={event => setItemForm({ ...itemForm, description: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <div className="sm:col-span-2">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Price variants (optional)</h3>
                  <button type="button" onClick={() => setItemForm({ ...itemForm, variants: [...itemForm.variants, { name: '', priceRupees: '' }] })} className="text-sm font-semibold text-brand-gold">+ Add variant</button>
                </div>
                <div className="space-y-2">
                  {itemForm.variants.map((variant, index) => (
                    <div key={index} className="flex gap-2">
                      <input aria-label="Variant name" required value={variant.name} onChange={event => setItemForm({ ...itemForm, variants: itemForm.variants.map((row, i) => i === index ? { ...row, name: event.target.value } : row) })} placeholder="Name (e.g. Small)" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                      <input aria-label="Variant price in rupees" required type="number" min="0.01" step="0.01" value={variant.priceRupees} onChange={event => setItemForm({ ...itemForm, variants: itemForm.variants.map((row, i) => i === index ? { ...row, priceRupees: event.target.value } : row) })} placeholder="₹ price" className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                      <button type="button" aria-label={`Remove ${variant.name || 'variant'}`} onClick={() => setItemForm({ ...itemForm, variants: itemForm.variants.filter((_, i) => i !== index) })} className="rounded-lg border border-slate-200 px-3 text-slate-600 hover:bg-slate-50"><X className="h-4 w-4" /></button>
                    </div>
                  ))}
                  {!itemForm.variants.length && <p className="text-xs text-brand-muted">No size or portion variants.</p>}
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" checked={itemForm.isAvailable} onChange={event => setItemForm({ ...itemForm, isAvailable: event.target.checked })} />
                Available for new orders
              </label>
              <footer className="flex justify-end gap-2 border-t border-slate-100 pt-4 sm:col-span-2">
                <button type="button" onClick={() => setItemDialogOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button>
                <button type="submit" className="rounded-lg bg-brand-gold px-4 py-2 text-sm font-semibold text-white">Save Changes</button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {categoryDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3">
          <section role="dialog" aria-modal="true" aria-labelledby="category-dialog-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <header className="mb-4 flex items-center justify-between">
              <h2 id="category-dialog-title" className="font-bold text-brand-ink">{editingCategory ? 'Rename Category' : 'Add Category'}</h2>
              <button type="button" aria-label="Close dialog" onClick={() => setCategoryDialogOpen(false)} className="rounded p-1 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </header>
            <form onSubmit={event => void saveCategory(event)} className="space-y-4">
              <label className="block text-sm font-medium">Category name
                <input required maxLength={100} value={categoryNameInput} onChange={event => setCategoryNameInput(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setCategoryDialogOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Cancel</button>
                <button type="submit" className="rounded-lg bg-brand-gold px-4 py-2 text-sm font-semibold text-white">{editingCategory ? 'Save Changes' : 'Add Category'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
