'use client';

import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Search, Trash2 } from 'lucide-react';
import { apiGet, apiMe, apiPost } from '@/lib/api';
import { useThermalPrint } from '@/hooks/useThermalPrint';
import { type KotData } from '@/components/printing/PrintableKOT';
import { type BillData } from '@/components/printing/PrintableBill';

interface Category { _id: string; name: string }
interface FoodItem {
  _id: string;
  name: string;
  itemCode: string;
  pricePaise: number;
  halfPricePaise?: number;
  variants?: { name: string; pricePaise: number }[];
  category?: { _id: string; name: string } | string;
}
interface OrderItem {
  _id: string;
  name: string;
  itemCode: string;
  variant: string;
  unitPricePaise: number;
  quantity: number;
  totalPaise: number;
  kotSent: boolean;
  kotSentQty: number;
}
interface ExistingOrder {
  _id: string;
  orderNumber: string;
  orderType: 'DINE_IN' | 'PARCEL' | 'PARTY';
  tableId?: string;
  tableNumber?: number;
  items: OrderItem[];
  subtotalPaise: number;
  discountPaise: number;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  parcelChargePaise: number;
  taxPaise: number;
  grandTotalPaise: number;
  status: string;
}
interface Table { _id: string; tableNumber: number; tableName: string; status: string }
interface CartItem extends FoodItem { variant: string; quantity: number }

const money = (paise: number) =>
  `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const getUnitPrice = (item: FoodItem, variantName: string) =>
  item.variants?.find(v => v.name.toLocaleLowerCase() === variantName.toLocaleLowerCase())?.pricePaise ??
  (variantName === 'HALF' && item.halfPricePaise != null ? item.halfPricePaise : item.pricePaise);

export default function NewOrderPage() {
  const [items, setItems] = useState<FoodItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [waiterName, setWaiterName] = useState('');
  const [orderType, setOrderType] = useState<'DINE_IN' | 'PARCEL' | 'PARTY'>('DINE_IN');
  const [discountType, setDiscountType] = useState<'PERCENT' | 'FIXED'>('FIXED');
  const [discountValue, setDiscountValue] = useState('0');
  const [tableId, setTableId] = useState('');
  const [currentOrder, setCurrentOrder] = useState<ExistingOrder | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pendingBill, setPendingBill] = useState<BillData | null>(null);
  const { printBill, printKot, portal } = useThermalPrint();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams(window.location.search);
        const requestedType = params.get('type');
        const requestedOrderId = params.get('orderId');
        const requestedTableId = params.get('tableId');
        const [menu, categoryList, tableList, me] = await Promise.all([
          apiGet<FoodItem[]>('/api/menu/items?limit=500'),
          apiGet<Category[]>('/api/menu/categories'),
          apiGet<Table[]>('/api/tables'),
          apiMe().catch(() => null),
        ]);
        if (!active) return;
        setItems(menu);
        setCategories(categoryList);
        setTables(tableList.filter(t => t.status === 'AVAILABLE' || t._id === requestedTableId));
        if (me?.name) setWaiterName(me.name);
        if (requestedType === 'PARCEL' || requestedType === 'PARTY') setOrderType(requestedType);
        if (requestedTableId) setTableId(requestedTableId);
        if (requestedOrderId) {
          const order = await apiGet<ExistingOrder>(`/api/orders/${encodeURIComponent(requestedOrderId)}`);
          if (!active) return;
          setCurrentOrder(order);
          setOrderType(order.orderType);
          setTableId(order.tableId || '');
          setDiscountType(order.discountType ?? 'FIXED');
          setDiscountValue(
            order.discountType === 'PERCENT'
              ? String(order.discountValue ?? 0)
              : ((order.discountValue ?? 0) / 100).toFixed(2)
          );
        }
      } catch (e) {
        if (active) setMessage(e instanceof Error ? e.message : 'Unable to load ordering data');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const visibleItems = useMemo(() => items.filter(item => {
    const catOk = !categoryId || (typeof item.category === 'object' && item.category?._id === categoryId);
    const q = search.trim().toLocaleLowerCase();
    return catOk && (!q || item.name.toLocaleLowerCase().includes(q) || item.itemCode.toLocaleLowerCase().includes(q));
  }), [items, categoryId, search]);

  function addToCart(item: FoodItem, variant = 'FULL') {
    setCart(cur => {
      const ex = cur.find(r => r._id === item._id && r.variant === variant);
      return ex
        ? cur.map(r => r === ex ? { ...r, quantity: r.quantity + 1 } : r)
        : [...cur, { ...item, variant, quantity: 1 }];
    });
  }

  const additionsSubtotal = cart.reduce((s, i) => s + getUnitPrice(i, i.variant) * i.quantity, 0);
  const orderSubtotal = (currentOrder?.subtotalPaise ?? 0) + additionsSubtotal;
  const discountApiValue = discountType === 'FIXED'
    ? Math.round((Number(discountValue) || 0) * 100)
    : Number(discountValue) || 0;
  const estimatedDiscountPaise = Math.min(
    orderSubtotal,
    discountType === 'FIXED'
      ? discountApiValue
      : Math.round(orderSubtotal * Math.min(100, Math.max(0, discountApiValue)) / 100)
  );
  const hasUnsaved = !currentOrder ||
    cart.length > 0 ||
    currentOrder.discountType !== discountType ||
    currentOrder.discountValue !== discountApiValue;

  async function saveOrder(sendToKitchen = false) {
    if (!currentOrder && orderType === 'DINE_IN' && !tableId) {
      setMessage('Select an available table for a dine-in order.');
      return;
    }
    if (!cart.length && !currentOrder) {
      setMessage('Add at least one food item.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      let order = currentOrder;
      const selectedItems = cart.map(i => ({ foodItemId: i._id, variant: i.variant, quantity: i.quantity }));

      if (order) {
        // Only call /items if there are new items or a discount change
        const discountChanged = order.discountType !== discountType || order.discountValue !== discountApiValue;
        if (selectedItems.length || discountChanged) {
          order = await apiPost<ExistingOrder>(`/api/orders/${order._id}/items`, {
            items: selectedItems, discountType, discountValue: discountApiValue,
          });
        }
      } else {
        order = await apiPost<ExistingOrder>('/api/orders', {
          orderType,
          tableId: orderType === 'DINE_IN' ? tableId : undefined,
          discountType, discountValue: discountApiValue,
          items: selectedItems,
        });
      }
      setCurrentOrder(order);

      if (sendToKitchen && order) {
        // Check if there are any unsent items before calling KOT
        const hasUnsent = order.items.some(i => i.kotSentQty < i.quantity);
        if (!hasUnsent && !cart.length) {
          setMessage('No new items to send to kitchen.');
          return;
        }
        let kotRaw: {
          _id: string; kotNumber: string; orderNumber: string;
          tableNumber?: number; orderType: string; isAdditional: boolean;
          items: { name: string; variant: string; quantity: number; instructions?: string }[];
          createdAt?: string;
        };
        try {
          kotRaw = await apiPost(`/api/orders/${order._id}/kot`, {});
        } catch (e) {
          const msg = e instanceof Error ? e.message : '';
          setMessage(msg.includes('No new items') ? 'No new items to send to kitchen.' : (msg || 'Unable to send KOT'));
          setBusy(false);
          return;
        }
        const refreshed = await apiGet<ExistingOrder>(`/api/orders/${order._id}`);
        setCurrentOrder(refreshed);
        setCart([]);
        setMessage(`${kotRaw.kotNumber} sent to kitchen.`);
        const kotData: KotData = {
          kotNumber:   kotRaw.kotNumber,
          orderNumber: kotRaw.orderNumber,
          tableNumber: kotRaw.tableNumber,
          orderType:   kotRaw.orderType,
          items:       kotRaw.items,
          createdAt:   kotRaw.createdAt,
          waiterName:  waiterName || undefined,
        };
        void printKot(kotData, kotRaw.isAdditional);
      } else {
        setCart([]);
        setMessage(currentOrder ? `${order.orderNumber} updated.` : `${order.orderNumber} saved.`);
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to save order');
    } finally {
      setBusy(false);
    }
  }

  // Opens the payment modal; actual bill creation happens in confirmPaymentAndPrint
  function openBillModal() {
    if (!currentOrder || cart.length) {
      setMessage('Save the current order and any additional items before generating the bill.');
      return;
    }
    // Use a sentinel BillData with just the fields the modal needs
    setPendingBill({
      _id: '',
      invoiceNumber: '',
      orderNumber: currentOrder.orderNumber,
      orderType: currentOrder.orderType,
      tableNumber: currentOrder.tableNumber,
      items: currentOrder.items,
      subtotalPaise: currentOrder.subtotalPaise,
      discountPaise: currentOrder.discountPaise,
      parcelChargePaise: currentOrder.parcelChargePaise,
      taxPaise: currentOrder.taxPaise,
      cgstPaise: 0,
      sgstPaise: 0,
      igstPaise: 0,
      gstRatePercent: 0,
      roundOffPaise: 0,
      grandTotalPaise: currentOrder.grandTotalPaise,
      paidPaise: 0,
      balancePaise: currentOrder.grandTotalPaise,
      paymentMethod: 'PENDING',
      paymentStatus: 'UNPAID',
      status: 'FINAL',
      createdAt: new Date().toISOString(),
    });
  }

  async function confirmPaymentAndPrint(method: string) {
    if (!currentOrder) return;
    setBusy(true);
    setMessage('');
    setPendingBill(null);
    try {
      const billRaw = await apiPost<BillData>('/api/bills', {
        orderId: currentOrder._id,
        paymentMethod: method,
        idempotencyKey: `bill-${currentOrder._id}`,
      });
      setMessage(`${billRaw.invoiceNumber} generated.`);
      // Table is now freed by the backend — clear local order state
      setCurrentOrder(null);
      setCart([]);
      void printBill(billRaw, false, method);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to generate bill');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="py-8 text-center text-sm text-brand-muted">Loading menu…</p>;

  return (
    <>
      {portal}

      {/* Payment mode modal */}
      {pendingBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-brand-ink">Select Payment Mode</h3>
            <p className="mt-1 text-sm text-brand-muted">
              {currentOrder?.orderNumber} · Grand Total:{' '}
              <strong>₹{(pendingBill.grandTotalPaise / 100).toFixed(2)}</strong>
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {(['CASH', 'UPI', 'CARD'] as const).map(m => (
                <button
                  key={m}
                  type="button"
                  disabled={busy}
                  onClick={() => void confirmPaymentAndPrint(m)}
                  className="min-h-14 rounded-xl border-2 border-brand-gold bg-brand-cream text-sm font-bold text-brand-ink hover:bg-brand-gold hover:text-white transition disabled:opacity-50"
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => setPendingBill(null)}
              className="mt-4 w-full rounded-xl border border-slate-200 py-2.5 text-sm text-brand-muted hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-5">
        <div>
          <h2 className="text-xl font-bold text-brand-ink">
            {currentOrder ? `Order ${currentOrder.orderNumber}` : 'New Order'}
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            {currentOrder
              ? `Add items to this ${currentOrder.orderType.replace('_', ' ').toLowerCase()} order.`
              : 'Select menu items to start a restaurant order.'}
          </p>
        </div>

        {message && (
          <p role="status" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-brand-ink">
            {message}
          </p>
        )}

        <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* ── Menu panel ─────────────────────────────────────────────── */}
          <section className="min-w-0 space-y-4">
            {!currentOrder && (
              <div className="flex flex-wrap gap-2">
                {(['DINE_IN', 'PARCEL', 'PARTY'] as const).map(type => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setOrderType(type)}
                    className={`min-h-10 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                      orderType === type
                        ? 'border-brand-gold bg-brand-gold text-white'
                        : 'border-slate-200 bg-white text-brand-ink hover:border-brand-gold'
                    }`}
                  >
                    {type === 'DINE_IN' ? 'Dine-in' : type === 'PARCEL' ? 'Parcel / Takeaway' : 'Party / Bulk'}
                  </button>
                ))}
              </div>
            )}

            {orderType === 'DINE_IN' && !currentOrder && (
              <label className="block text-sm font-medium text-slate-700">
                Select table
                <select
                  value={tableId}
                  onChange={e => setTableId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-brand-ink outline-none focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/20"
                >
                  <option value="">Choose an available table</option>
                  {tables.map(t => (
                    <option key={t._id} value={t._id}>
                      T{String(t.tableNumber).padStart(2, '0')} — {t.tableName}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="relative block">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search food by name or code"
                className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-3 text-sm text-brand-ink outline-none focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/20"
              />
            </label>

            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <button
                type="button"
                onClick={() => setCategoryId('')}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${!categoryId ? 'border-brand-gold bg-brand-gold text-white' : 'border-slate-200 bg-white text-brand-ink'}`}
              >
                All categories
              </button>
              {categories.filter(c => c._id).map(c => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => setCategoryId(c._id)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${categoryId === c._id ? 'border-brand-gold bg-brand-gold text-white' : 'border-slate-200 bg-white text-brand-ink'}`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {visibleItems.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {visibleItems.map(item => (
                  <article key={item._id} className="flex min-h-32 flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div>
                      <h3 className="font-semibold text-brand-ink">{item.name}</h3>
                      <p className="mt-1 text-xs text-brand-muted">{item.itemCode}</p>
                      <p className="mt-2 text-sm font-medium text-brand-gold">
                        {item.variants?.length
                          ? item.variants.map(v => `${v.name} ${money(v.pricePaise)}`).join(' · ')
                          : item.halfPricePaise != null
                          ? `Half ${money(item.halfPricePaise)} · Full ${money(item.pricePaise)}`
                          : money(item.pricePaise)}
                      </p>
                    </div>
                    <div className="mt-3 flex gap-2">
                      {item.variants?.length ? (
                        item.variants.map(v => (
                          <button key={v.name} type="button" onClick={() => addToCart(item, v.name)} className="min-h-10 flex-1 rounded-lg bg-brand-gold px-3 py-2 text-sm font-semibold text-white hover:bg-[#805A19]">
                            Add {v.name}
                          </button>
                        ))
                      ) : (
                        <button type="button" onClick={() => addToCart(item)} className="min-h-10 flex-1 rounded-lg bg-brand-gold px-3 py-2 text-sm font-semibold text-white hover:bg-[#805A19]">
                          Add full
                        </button>
                      )}
                      {!item.variants?.length && item.halfPricePaise != null && (
                        <button type="button" onClick={() => addToCart(item, 'HALF')} className="min-h-10 rounded-lg border border-brand-gold px-3 py-2 text-sm font-semibold text-brand-gold hover:bg-brand-cream">
                          Add half
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-brand-muted">
                No food items match this search.
              </p>
            )}
          </section>

          {/* ── Order panel ────────────────────────────────────────────── */}
          <aside className="h-fit rounded-xl border border-slate-200 bg-white p-4 shadow-sm xl:sticky xl:top-4">
            <h3 className="font-semibold text-brand-ink">Current order</h3>

            {currentOrder && (
              <div className="mt-3 rounded-lg bg-brand-cream p-3 text-sm">
                <p className="font-medium">{currentOrder.orderNumber} · {currentOrder.status}</p>
                {currentOrder.tableNumber && (
                  <p className="mt-1 text-brand-muted">Table T{String(currentOrder.tableNumber).padStart(2, '0')}</p>
                )}
                <div className="mt-2 space-y-1">
                  {currentOrder.items.map(item => (
                    <p key={item._id} className="flex justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1">
                        {item.name} × {item.quantity}
                        {item.kotSent
                          ? <span className="rounded bg-green-100 px-1 text-green-700">KOT</span>
                          : item.kotSentQty > 0
                          ? <span className="rounded bg-amber-100 px-1 text-amber-700">+{item.quantity - item.kotSentQty} new</span>
                          : <span className="rounded bg-slate-100 px-1 text-slate-500">unsent</span>}
                      </span>
                      <span>{money(item.totalPaise)}</span>
                    </p>
                  ))}
                </div>
                <p className="mt-2 flex justify-between border-t border-slate-200 pt-2 font-semibold">
                  <span>Current total</span>
                  <span>{money(currentOrder.grandTotalPaise)}</span>
                </p>
              </div>
            )}

            <div className="mt-3 divide-y divide-slate-100">
              {cart.map(item => {
                const unitPrice = getUnitPrice(item, item.variant);
                return (
                  <div key={`${item._id}-${item.variant}`} className="flex items-center gap-2 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-brand-ink">{item.name}</p>
                      <p className="text-xs text-brand-muted">{item.variant} · {money(unitPrice)}</p>
                    </div>
                    <button type="button" aria-label={`Decrease ${item.name}`} onClick={() => setCart(rows => rows.flatMap(r => r === item ? (r.quantity > 1 ? [{ ...r, quantity: r.quantity - 1 }] : []) : [r]))} className="rounded p-1.5 text-slate-600 hover:bg-slate-100"><Minus className="h-4 w-4" /></button>
                    <span className="w-5 text-center text-sm">{item.quantity}</span>
                    <button type="button" aria-label={`Increase ${item.name}`} onClick={() => setCart(rows => rows.map(r => r === item ? { ...r, quantity: r.quantity + 1 } : r))} className="rounded p-1.5 text-slate-600 hover:bg-slate-100"><Plus className="h-4 w-4" /></button>
                    <button type="button" aria-label={`Remove ${item.name}`} onClick={() => setCart(rows => rows.filter(r => r !== item))} className="rounded p-1.5 text-brand-error hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                  </div>
                );
              })}
            </div>

            <div className="mt-3 border-t border-slate-200 pt-3">
              <label className="mb-3 block text-sm font-medium text-brand-ink">
                Discount
                <div className="mt-1 grid grid-cols-[minmax(0,1fr)_120px] gap-2">
                  <select
                    value={discountType}
                    onChange={e => { setDiscountType(e.target.value as 'FIXED' | 'PERCENT'); setDiscountValue('0'); }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="FIXED">Fixed amount (₹)</option>
                    <option value="PERCENT">Percentage (%)</option>
                  </select>
                  <input
                    aria-label="Discount value"
                    type="number" min="0"
                    max={discountType === 'PERCENT' ? 100 : undefined}
                    step={discountType === 'PERCENT' ? '0.1' : '0.01'}
                    value={discountValue}
                    onChange={e => setDiscountValue(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </label>
              <p className="flex justify-between text-sm text-brand-muted"><span>Subtotal</span><span>{money(orderSubtotal)}</span></p>
              <p className="mt-1 flex justify-between text-sm text-brand-muted"><span>Discount</span><span>-{money(hasUnsaved ? estimatedDiscountPaise : currentOrder!.discountPaise)}</span></p>
              <p className="mt-1 flex justify-between text-sm text-brand-muted"><span>Parcel charge</span><span>{hasUnsaved ? 'Calculated by server' : money(currentOrder!.parcelChargePaise)}</span></p>
              <p className="mt-1 flex justify-between text-sm text-brand-muted"><span>Applicable tax</span><span>{hasUnsaved ? 'Calculated by server' : money(currentOrder!.taxPaise)}</span></p>
              <p className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-lg font-bold text-brand-ink"><span>Grand total</span><span>{hasUnsaved ? 'Save to calculate' : money(currentOrder!.grandTotalPaise)}</span></p>
              <p className="mt-1 text-xs text-brand-muted">Taxes and parcel charge are calculated by the server.</p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveOrder(false)}
                className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-brand-ink hover:bg-slate-50 disabled:opacity-50"
              >
                {currentOrder ? (cart.length ? 'Add items' : 'Save order changes') : 'Save order'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveOrder(true)}
                className="min-h-11 rounded-lg bg-brand-gold px-3 py-2 text-sm font-semibold text-white hover:bg-[#805A19] disabled:opacity-50"
              >
                {busy ? 'Saving…' : currentOrder ? 'Add & send KOT' : 'Send to kitchen'}
              </button>
              <button
                type="button"
                disabled={busy || !currentOrder || cart.length > 0}
                onClick={() => openBillModal()}
                className="min-h-11 rounded-lg bg-brand-ink px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2 xl:col-span-1 2xl:col-span-2"
              >
                {busy ? 'Generating…' : 'Generate bill'}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
