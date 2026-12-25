'use client';

import Image from 'next/image';
import { useEffect, useState, useCallback } from 'react';
import {
  ShoppingCart, Plus, Minus, Trash2, MapPin, CheckCircle2,
  Loader2, ChevronDown, LogOut, User, Mail, Lock, Phone,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────
interface Variant  { name: string; pricePaise: number; }
interface Category { _id: string; name: string; }
interface FoodItem {
  _id: string; name: string; description?: string;
  pricePaise: number; halfPricePaise?: number;
  variants: Variant[]; hasVariants: boolean;
  category: { _id: string; name: string };
}
interface CartItem { foodItemId: string; name: string; variant: string; pricePaise: number; quantity: number; }
interface Member   { _id: string; name: string; email: string; phone: string; }

function fmt(p: number) { return `₹${(p / 100).toFixed(2)}`; }

// ── Root page ─────────────────────────────────────────────────────────────────
export default function OrderPage() {
  const [member, setMember]   = useState<Member | null | undefined>(undefined); // undefined = loading
  const [view, setView]       = useState<'login' | 'register'>('login');

  // Check existing session on mount
  useEffect(() => {
    fetch('/api/public/auth/me')
      .then(r => r.ok ? r.json() : null)
      .then((j: { data: Member } | null) => setMember(j?.data ?? null))
      .catch(() => setMember(null));
  }, []);

  if (member === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFF8EB]">
        <Loader2 className="h-8 w-8 animate-spin text-[#D6AE64]" />
      </div>
    );
  }

  if (!member) {
    return <AuthPage view={view} setView={setView} onAuth={setMember} />;
  }

  return <MenuPage member={member} onLogout={() => setMember(null)} />;
}

// ── Auth page (login / register) ──────────────────────────────────────────────
function AuthPage({ view, setView, onAuth }: {
  view: 'login' | 'register';
  setView: (v: 'login' | 'register') => void;
  onAuth: (m: Member) => void;
}) {
  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [phone, setPhone]     = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const body = view === 'register'
        ? { name, email, phone, password }
        : { email, password };
      const res  = await fetch(`/api/public/auth/${view}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json() as { data?: Member; error?: string };
      if (!res.ok) { setError(json.error ?? 'Something went wrong'); return; }
      onAuth(json.data!);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FFF8EB] px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        {/* Logo */}
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="relative h-14 w-14 overflow-hidden rounded-full bg-[#EAE6DC]">
            <Image src="/arihant-logo.png" alt="Hotel Arihant" fill sizes="56px" className="object-cover" />
          </div>
          <p className="text-lg font-bold uppercase tracking-widest text-[#C49A45]">HOTEL ARIHANT</p>
          <p className="text-sm text-[#53351E]/60">Online Ordering</p>
        </div>

        {/* Tab toggle */}
        <div className="mb-6 flex rounded-xl border border-[#E8D9B8] p-1">
          {(['login', 'register'] as const).map(v => (
            <button
              key={v}
              type="button"
              onClick={() => { setView(v); setError(''); }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${view === v ? 'bg-[#D6AE64] text-white' : 'text-[#53351E]/60 hover:text-[#53351E]'}`}
            >
              {v === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {view === 'register' && (
            <>
              <Field icon={<User className="h-4 w-4" />} type="text" placeholder="Full name" value={name} onChange={setName} required />
              <Field icon={<Phone className="h-4 w-4" />} type="tel" placeholder="Phone number" value={phone} onChange={setPhone} required />
            </>
          )}
          <Field icon={<Mail className="h-4 w-4" />} type="email" placeholder="Email address" value={email} onChange={setEmail} required />
          <Field icon={<Lock className="h-4 w-4" />} type="password" placeholder="Password" value={password} onChange={setPassword} required />

          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#D6AE64] font-semibold text-white transition-colors hover:bg-[#956B20] disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {view === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-[#53351E]/50">
          {view === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button onClick={() => { setView(view === 'login' ? 'register' : 'login'); setError(''); }}
            className="font-semibold text-[#956B20] hover:underline">
            {view === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </p>
      </div>
    </main>
  );
}

function Field({ icon, value, onChange, ...rest }: {
  icon: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#53351E]/40">{icon}</span>
      <input
        {...rest}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="h-11 w-full rounded-xl border border-[#E8D9B8] bg-white pl-10 pr-4 text-sm text-[#53351E] outline-none focus:border-[#D6AE64] focus:ring-2 focus:ring-[#D6AE64]/20"
      />
    </div>
  );
}

// ── Menu page (shown after login) ─────────────────────────────────────────────
function MenuPage({ member, onLogout }: { member: Member; onLogout: () => void }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems]           = useState<FoodItem[]>([]);
  const [cart, setCart]             = useState<CartItem[]>([]);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [cartOpen, setCartOpen]     = useState(false);
  const [address, setAddress]       = useState('');
  const [loading, setLoading]       = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced]         = useState<{ orderNumber: string; total: number } | null>(null);
  const [error, setError]           = useState('');

  const load = useCallback(async () => {
    try {
      const res  = await fetch('/api/public/menu');
      const json = await res.json() as { data: { categories: Category[]; items: FoodItem[] } };
      setCategories(json.data.categories);
      setItems(json.data.items);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  function addToCart(item: FoodItem, variant: string, pricePaise: number) {
    setCart(prev => {
      const ex = prev.find(c => c.foodItemId === item._id && c.variant === variant);
      if (ex) return prev.map(c => c.foodItemId === item._id && c.variant === variant ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { foodItemId: item._id, name: item.name, variant, pricePaise, quantity: 1 }];
    });
  }

  function changeQty(foodItemId: string, variant: string, delta: number) {
    setCart(prev => prev.map(c => c.foodItemId === foodItemId && c.variant === variant ? { ...c, quantity: c.quantity + delta } : c).filter(c => c.quantity > 0));
  }

  const cartTotal = cart.reduce((s, c) => s + c.pricePaise * c.quantity, 0);
  const cartCount = cart.reduce((s, c) => s + c.quantity, 0);
  const filtered  = activeCategory === 'ALL' ? items : items.filter(i => i.category._id === activeCategory);

  async function handleLogout() {
    await fetch('/api/public/auth/logout', { method: 'POST' });
    onLogout();
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!cart.length)    { setError('Add at least one item.'); return; }
    if (!address.trim()) { setError('Enter your delivery address.'); return; }
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deliveryAddress: address.trim(),
          items: cart.map(c => ({ foodItemId: c.foodItemId, variant: c.variant, quantity: c.quantity })),
        }),
      });
      const json = await res.json() as { data?: { orderNumber: string; grandTotalPaise: number }; error?: string };
      if (!res.ok) { setError(json.error ?? 'Failed to place order.'); return; }
      setPlaced({ orderNumber: json.data!.orderNumber, total: json.data!.grandTotalPaise });
      setCart([]);
      setAddress('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (placed) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFF8EB] px-4">
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-lg space-y-4">
          <CheckCircle2 className="mx-auto h-14 w-14 text-green-500" />
          <h1 className="text-2xl font-bold text-[#53351E]">Order Placed!</h1>
          <p className="text-sm text-[#53351E]/60">Hi {member.name}, your order is being prepared.</p>
          <div className="rounded-xl bg-[#FFF8EB] p-4 space-y-1">
            <p className="text-xs text-[#53351E]/50">Order Number</p>
            <p className="text-xl font-bold text-[#956B20]">{placed.orderNumber}</p>
            <p className="text-xs text-[#53351E]/50 mt-2">Total</p>
            <p className="text-lg font-semibold text-[#53351E]">{fmt(placed.total)}</p>
          </div>
          <button onClick={() => setPlaced(null)} className="w-full rounded-xl bg-[#D6AE64] py-3 font-semibold text-white hover:bg-[#956B20] transition-colors">
            Order Again
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF8EB]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#101418] shadow-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="relative h-9 w-9 overflow-hidden rounded-full bg-white">
              <Image src="/arihant-logo.png" alt="Hotel Arihant" fill sizes="36px" className="object-cover" />
            </div>
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-[#C49A45]">HOTEL ARIHANT</p>
              <p className="text-[10px] text-white/50">Hi, {member.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCartOpen(o => !o)}
              className="relative flex items-center gap-2 rounded-xl bg-[#D6AE64] px-3 py-2 text-sm font-semibold text-white lg:hidden"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>
            <button onClick={handleLogout} className="flex items-center gap-1.5 rounded-xl border border-white/20 px-3 py-2 text-xs text-white/70 hover:bg-white/10 transition-colors">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6 lg:flex lg:gap-8">
        {/* Menu */}
        <div className="flex-1">
          {/* Category tabs */}
          <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
            {[{ _id: 'ALL', name: 'All' }, ...categories].map(cat => (
              <button
                key={cat._id}
                onClick={() => setActiveCategory(cat._id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${activeCategory === cat._id ? 'bg-[#D6AE64] text-white' : 'bg-white text-[#53351E] border border-[#E8D9B8]'}`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {loading && <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-[#D6AE64]" /></div>}

          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map(item => {
              const cartQty = cart.filter(c => c.foodItemId === item._id).reduce((s, c) => s + c.quantity, 0);
              return (
                <div key={item._id} className="rounded-xl border border-[#E8D9B8] bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[#53351E]">{item.name}</p>
                      {item.description && <p className="mt-0.5 text-xs text-[#53351E]/50 line-clamp-2">{item.description}</p>}
                      <p className="mt-1 text-sm font-bold text-[#956B20]">{fmt(item.pricePaise)}</p>
                    </div>
                    {!item.hasVariants && (
                      cartQty === 0
                        ? <button onClick={() => addToCart(item, 'FULL', item.pricePaise)} className="shrink-0 flex items-center gap-1 rounded-lg bg-[#D6AE64] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#956B20] transition-colors"><Plus className="h-3.5 w-3.5" />Add</button>
                        : <div className="shrink-0 flex items-center gap-1">
                            <button onClick={() => changeQty(item._id, 'FULL', -1)} className="rounded-lg border border-[#E8D9B8] p-1.5 hover:bg-[#E8D9B8] transition-colors"><Minus className="h-3 w-3 text-[#53351E]" /></button>
                            <span className="w-5 text-center text-sm font-bold text-[#53351E]">{cartQty}</span>
                            <button onClick={() => changeQty(item._id, 'FULL', 1)} className="rounded-lg bg-[#D6AE64] p-1.5 hover:bg-[#956B20] transition-colors"><Plus className="h-3 w-3 text-white" /></button>
                          </div>
                    )}
                  </div>
                  {item.hasVariants && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {item.halfPricePaise != null && <VBtn item={item} variant="HALF" price={item.halfPricePaise} cart={cart} onAdd={addToCart} onQty={changeQty} />}
                      <VBtn item={item} variant="FULL" price={item.pricePaise} cart={cart} onAdd={addToCart} onQty={changeQty} />
                      {item.variants.map(v => <VBtn key={v.name} item={item} variant={v.name} price={v.pricePaise} cart={cart} onAdd={addToCart} onQty={changeQty} />)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop checkout sidebar */}
        <div className="hidden lg:block w-80 shrink-0">
          <CheckoutPanel cart={cart} cartTotal={cartTotal} address={address} setAddress={setAddress} error={error} submitting={submitting} onSubmit={handlePlaceOrder} onQty={changeQty} />
        </div>
      </div>

      {/* Mobile cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end lg:hidden">
          <button className="flex-1 bg-black/40" onClick={() => setCartOpen(false)} />
          <div className="max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#53351E]">Your Order</h2>
              <button onClick={() => setCartOpen(false)}><ChevronDown className="h-5 w-5 text-[#53351E]/50" /></button>
            </div>
            <CheckoutPanel cart={cart} cartTotal={cartTotal} address={address} setAddress={setAddress} error={error} submitting={submitting} onSubmit={handlePlaceOrder} onQty={changeQty} />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Variant button ────────────────────────────────────────────────────────────
function VBtn({ item, variant, price, cart, onAdd, onQty }: {
  item: FoodItem; variant: string; price: number; cart: CartItem[];
  onAdd: (i: FoodItem, v: string, p: number) => void;
  onQty: (id: string, v: string, d: number) => void;
}) {
  const qty = cart.find(c => c.foodItemId === item._id && c.variant === variant)?.quantity ?? 0;
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-[#E8D9B8] bg-[#FFF8EB] px-2 py-1.5">
      <span className="text-xs text-[#53351E]/70">{variant}</span>
      <span className="text-xs font-semibold text-[#956B20]">{fmt(price)}</span>
      {qty === 0
        ? <button onClick={() => onAdd(item, variant, price)} className="ml-1 rounded bg-[#D6AE64] p-0.5 hover:bg-[#956B20] transition-colors"><Plus className="h-3 w-3 text-white" /></button>
        : <div className="ml-1 flex items-center gap-1">
            <button onClick={() => onQty(item._id, variant, -1)} className="rounded bg-[#E8D9B8] p-0.5"><Minus className="h-3 w-3 text-[#53351E]" /></button>
            <span className="w-4 text-center text-xs font-bold text-[#53351E]">{qty}</span>
            <button onClick={() => onQty(item._id, variant, 1)} className="rounded bg-[#D6AE64] p-0.5"><Plus className="h-3 w-3 text-white" /></button>
          </div>
      }
    </div>
  );
}

// ── Checkout panel ────────────────────────────────────────────────────────────
function CheckoutPanel({ cart, cartTotal, address, setAddress, error, submitting, onSubmit, onQty }: {
  cart: CartItem[]; cartTotal: number; address: string;
  setAddress: (v: string) => void; error: string; submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onQty: (id: string, v: string, d: number) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {cart.length === 0
        ? <p className="py-8 text-center text-sm text-[#53351E]/40">No items added yet</p>
        : <div className="space-y-2">
            {cart.map(c => (
              <div key={`${c.foodItemId}-${c.variant}`} className="flex items-center justify-between gap-2 rounded-lg bg-[#FFF8EB] px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium text-[#53351E]">{c.name}</p>
                  <p className="text-xs text-[#53351E]/50">{c.variant} · {fmt(c.pricePaise)}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => onQty(c.foodItemId, c.variant, -1)} className="rounded p-1 hover:bg-[#E8D9B8] transition-colors">
                    {c.quantity === 1 ? <Trash2 className="h-3.5 w-3.5 text-red-400" /> : <Minus className="h-3.5 w-3.5 text-[#53351E]" />}
                  </button>
                  <span className="w-5 text-center text-sm font-bold text-[#53351E]">{c.quantity}</span>
                  <button type="button" onClick={() => onQty(c.foodItemId, c.variant, 1)} className="rounded bg-[#D6AE64] p-1 hover:bg-[#956B20] transition-colors"><Plus className="h-3.5 w-3.5 text-white" /></button>
                </div>
              </div>
            ))}
            <div className="flex justify-between border-t border-[#E8D9B8] pt-2">
              <span className="text-sm font-semibold text-[#53351E]">Total</span>
              <span className="text-sm font-bold text-[#956B20]">{fmt(cartTotal)}</span>
            </div>
          </div>
      }

      <div className="relative">
        <MapPin className="absolute left-3 top-3 h-4 w-4 text-[#53351E]/40" />
        <textarea
          value={address} onChange={e => setAddress(e.target.value)}
          placeholder="Delivery address" rows={3} required
          className="w-full rounded-xl border border-[#E8D9B8] bg-white pl-10 pr-4 pt-2.5 text-sm text-[#53351E] outline-none focus:border-[#D6AE64] focus:ring-2 focus:ring-[#D6AE64]/20 resize-none"
        />
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={submitting || cart.length === 0}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#D6AE64] font-semibold text-white transition-colors hover:bg-[#956B20] disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {submitting ? 'Placing Order…' : `Place Order · ${fmt(cartTotal)}`}
      </button>
    </form>
  );
}
