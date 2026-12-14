'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Minus, ShoppingCart, ArrowRight } from 'lucide-react';

interface Category { _id: string; name: string }
interface MenuItem {
  _id: string; name: string; pricePaise: number; imageUrl?: string;
  category: { _id: string; name: string };
}

const money = (p: number) => `₹${(p / 100).toFixed(0)}`;

// Vegetarian symbol (green square with dot — FSSAI standard)
function VegSymbol() {
  return (
    <div
      className="flex h-5 w-5 items-center justify-center rounded border-2 border-green-600 bg-white shadow-sm"
      title="Pure Vegetarian"
      aria-label="Vegetarian"
    >
      <div className="h-2.5 w-2.5 rounded-full bg-green-600" />
    </div>
  );
}

export default function MenuSection({
  categories,
  items,
}: {
  categories: Category[];
  items: MenuItem[];
}) {
  const [activeCat, setActiveCat] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});

  const filtered = activeCat ? items.filter(i => i.category._id === activeCat) : items;
  const totalItems = Object.values(cart).reduce((s, q) => s + q, 0);

  function changeQty(id: string, delta: number) {
    setCart(c => {
      const next = (c[id] ?? 0) + delta;
      if (next <= 0) {
        const { [id]: _r, ...rest } = c;
        return rest;
      }
      return { ...c, [id]: next };
    });
  }

  return (
    <section id="menu" className="py-20 bg-[#FAF7F0]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Section header */}
        <div className="text-center mb-12">
          <span className="inline-block text-[11px] font-bold tracking-[0.22em] text-[#C49A45] uppercase mb-3">
            Our Menu
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#101418]">
            Freshly Prepared, Every Day
          </h2>
          <p className="mt-3 text-slate-500 max-w-xl mx-auto text-sm sm:text-base">
            100% pure vegetarian dishes crafted with fresh ingredients and authentic flavours.
          </p>
          <div className="mt-5 mx-auto flex items-center justify-center gap-2">
            <div className="h-px w-10 bg-[#C49A45]/40" />
            <div className="h-1.5 w-1.5 rounded-full bg-[#C49A45]" />
            <div className="h-px w-10 bg-[#C49A45]/40" />
          </div>
        </div>

        {/* Category filter pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-8 scrollbar-hide">
          <button
            onClick={() => setActiveCat('')}
            className={`shrink-0 rounded-full px-5 py-2 text-sm font-medium transition-all border ${
              !activeCat
                ? 'bg-[#C49A45] text-white border-[#C49A45] shadow-md shadow-[#C49A45]/20'
                : 'bg-white border-slate-200 text-slate-600 hover:border-[#C49A45] hover:text-[#C49A45]'
            }`}
          >
            All Items
          </button>
          {categories.map(c => (
            <button
              key={c._id}
              onClick={() => setActiveCat(c._id)}
              className={`shrink-0 rounded-full px-5 py-2 text-sm font-medium transition-all border ${
                activeCat === c._id
                  ? 'bg-[#C49A45] text-white border-[#C49A45] shadow-md shadow-[#C49A45]/20'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-[#C49A45] hover:text-[#C49A45]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Menu grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map(item => {
            const qty = cart[item._id] ?? 0;
            return (
              <article
                key={item._id}
                className="group rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-xl hover:shadow-slate-200/80 hover:border-[#C49A45]/30 transition-all duration-300"
              >
                {/* Image */}
                <div className="relative h-44 bg-gradient-to-br from-[#F4EBDD] to-[#EAE6DC] overflow-hidden">
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={`${item.name} — pure vegetarian dish at Arihant Resto Raibag`}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <span className="text-5xl select-none opacity-60">🍽️</span>
                    </div>
                  )}
                  {/* Veg symbol */}
                  <div className="absolute top-2.5 left-2.5">
                    <VegSymbol />
                  </div>
                  {/* Category label */}
                  <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-black/40 to-transparent" />
                </div>

                <div className="p-4">
                  <p className="text-[10px] font-bold text-[#C49A45] uppercase tracking-widest mb-1">
                    {item.category.name}
                  </p>
                  <h3 className="text-sm font-semibold text-[#101418] leading-snug mb-3 min-h-[2.5rem]">
                    {item.name}
                  </h3>
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-[#101418]">
                      {money(item.pricePaise)}
                    </span>
                    {qty === 0 ? (
                      <button
                        onClick={() => changeQty(item._id, 1)}
                        className="flex items-center gap-1.5 rounded-lg bg-[#C49A45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#a07a2e] transition-colors shadow-sm shadow-[#C49A45]/20"
                      >
                        <Plus className="h-3 w-3" /> Add
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => changeQty(item._id, -1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C49A45] text-[#C49A45] hover:bg-[#C49A45]/10 transition-colors"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-sm font-bold text-[#101418]">{qty}</span>
                        <button
                          onClick={() => changeQty(item._id, 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C49A45] text-white hover:bg-[#a07a2e] transition-colors"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {filtered.length === 0 && (
            <p className="col-span-full text-center text-slate-400 py-16 text-sm">
              No items in this category yet.
            </p>
          )}
        </div>

        {/* CTA row */}
        <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-3">
          {totalItems > 0 && (
            <Link
              href="/customer/dashboard/menu"
              className="flex items-center gap-3 rounded-2xl bg-[#101418] px-8 py-4 text-sm font-semibold text-white hover:bg-[#1e2a38] transition-colors shadow-xl"
            >
              <ShoppingCart className="h-5 w-5 text-[#C49A45]" />
              {totalItems} item{totalItems > 1 ? 's' : ''} in cart — Place Order
            </Link>
          )}
          <Link
            href="/customer/register"
            className="flex items-center gap-2 rounded-2xl bg-[#C49A45] px-8 py-4 text-sm font-semibold text-white hover:bg-[#a07a2e] transition-colors shadow-lg shadow-[#C49A45]/20"
          >
            Order Food Online <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
