'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Plus, Minus, ShoppingCart, X, MapPin, Navigation, Loader2, Truck } from 'lucide-react';
import {
  getPublicMenu, getRestaurantInfo, placeOrder, getAddresses, getDeliveryQuote,
  MenuItem, Category, RestaurantInfo, DeliveryAddress, PlaceOrderPayload, DeliveryQuote,
} from '@/lib/customerApi';
import { useRouter } from 'next/navigation';

interface CartItem { item: MenuItem; variant: string; price: number; qty: number }

const money = (p: number) => `₹${(p / 100).toFixed(0)}`;

export default function CustomerMenuPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [info, setInfo] = useState<RestaurantInfo | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<DeliveryAddress[]>([]);
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [orderType, setOrderType] = useState<'HOME_DELIVERY' | 'TAKEAWAY' | 'DINE_IN'>('HOME_DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState<'CASH_ON_DELIVERY' | 'PAY_AT_RESTAURANT' | 'UPI_ON_DELIVERY'>('CASH_ON_DELIVERY');
  const [useExistingAddr, setUseExistingAddr] = useState('');
  const [addrForm, setAddrForm] = useState({
    recipientName: '', contactNumber: '', flatHouseNo: '', streetArea: '',
    landmark: '', villageCity: '', district: '', state: '', pinCode: '',
    additionalInstructions: '', latitude: '', longitude: '', googleMapsLink: '',
  });
  const [quote, setQuote] = useState<DeliveryQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState('');

  useEffect(() => {
    Promise.all([getPublicMenu(), getRestaurantInfo(), getAddresses()]).then(([menu, ri, addrs]) => {
      setCategories(menu.categories);
      setItems(menu.items);
      setInfo(ri);
      setSavedAddresses(addrs);
      const def = addrs.find(a => a.isDefault);
      if (def) {
        setUseExistingAddr(def._id);
        if (def.latitude && def.longitude) fetchQuote(def.latitude, def.longitude, 0);
      }
    }).catch(() => {});
  }, []);

  async function fetchQuote(lat: number, lng: number, subtotal: number) {
    setQuoteLoading(true);
    try {
      const q = await getDeliveryQuote(lat, lng, subtotal);
      setQuote(q);
    } catch { setQuote(null); }
    finally { setQuoteLoading(false); }
  }

  // Re-fetch quote when saved address selection changes
  useEffect(() => {
    if (orderType !== 'HOME_DELIVERY') { setQuote(null); return; }
    if (useExistingAddr) {
      const saved = savedAddresses.find(a => a._id === useExistingAddr);
      if (saved?.latitude && saved?.longitude) {
        fetchQuote(saved.latitude, saved.longitude, subtotal);
      } else {
        setQuote(null);
      }
    } else if (addrForm.latitude && addrForm.longitude) {
      fetchQuote(parseFloat(addrForm.latitude), parseFloat(addrForm.longitude), subtotal);
    } else {
      setQuote(null);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useExistingAddr, orderType]);

  const filtered = items.filter(i => {
    const matchCat = !activeCat || i.category._id === activeCat;
    const matchSearch = !search || i.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  function addToCart(item: MenuItem, variant = 'FULL', price = item.pricePaise) {
    setCart(c => {
      const idx = c.findIndex(ci => ci.item._id === item._id && ci.variant === variant);
      if (idx >= 0) return c.map((ci, i) => i === idx ? { ...ci, qty: ci.qty + 1 } : ci);
      return [...c, { item, variant, price, qty: 1 }];
    });
  }

  function changeQty(item: MenuItem, variant: string, delta: number) {
    setCart(c => c.map(ci => ci.item._id === item._id && ci.variant === variant
      ? { ...ci, qty: ci.qty + delta } : ci).filter(ci => ci.qty > 0));
  }

  function cartQty(item: MenuItem, variant = 'FULL') {
    return cart.find(ci => ci.item._id === item._id && ci.variant === variant)?.qty ?? 0;
  }

  const subtotal = cart.reduce((s, ci) => s + ci.price * ci.qty, 0);

  // Delivery charge: use live quote if available, else fallback to flat
  const deliveryCharge = orderType !== 'HOME_DELIVERY' ? 0
    : quote
      ? (quote.isOutOfRange ? 0 : quote.deliveryChargePaise)
      : (info && info.deliveryChargePaise > 0 && (info.freeDeliveryAbovePaise === 0 || subtotal < info.freeDeliveryAbovePaise)
          ? info.deliveryChargePaise : 0);

  const total = subtotal + deliveryCharge;

  function useCurrentLocation() {
    if (!navigator.geolocation) { alert('Geolocation not supported'); return; }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setAddrForm(f => ({
          ...f, latitude: lat, longitude: lng,
          googleMapsLink: `https://www.google.com/maps?q=${lat},${lng}`,
        }));
        setLocLoading(false);
        fetchQuote(parseFloat(lat), parseFloat(lng), subtotal);
      },
      () => { alert('Location permission denied. Please enter address manually.'); setLocLoading(false); }
    );
  }

  const handlePlaceOrder = useCallback(async () => {
    setOrderError(''); setOrderSuccess('');
    if (cart.length === 0) { setOrderError('Cart is empty'); return; }
    if (quote?.isOutOfRange) { setOrderError(`Sorry, delivery is not available to your location (${quote.distanceKm} km away).`); return; }

    let deliveryAddress: PlaceOrderPayload['deliveryAddress'] | undefined;
    if (orderType === 'HOME_DELIVERY') {
      if (useExistingAddr) {
        const saved = savedAddresses.find(a => a._id === useExistingAddr);
        if (!saved) { setOrderError('Please select a delivery address'); return; }
        deliveryAddress = {
          recipientName: saved.recipientName, contactNumber: saved.contactNumber,
          flatHouseNo: saved.flatHouseNo, streetArea: saved.streetArea,
          landmark: saved.landmark, villageCity: saved.villageCity,
          district: saved.district, state: saved.state, pinCode: saved.pinCode,
          additionalInstructions: saved.additionalInstructions,
          latitude: saved.latitude, longitude: saved.longitude,
          googleMapsLink: saved.googleMapsLink,
        };
      } else {
        const f = addrForm;
        if (!f.recipientName || !f.contactNumber || !f.flatHouseNo || !f.streetArea || !f.villageCity || !f.district || !f.state || !f.pinCode) {
          setOrderError('Please fill all required address fields'); return;
        }
        deliveryAddress = {
          recipientName: f.recipientName, contactNumber: f.contactNumber,
          flatHouseNo: f.flatHouseNo, streetArea: f.streetArea,
          landmark: f.landmark || undefined, villageCity: f.villageCity,
          district: f.district, state: f.state, pinCode: f.pinCode,
          additionalInstructions: f.additionalInstructions || undefined,
          latitude: f.latitude ? parseFloat(f.latitude) : undefined,
          longitude: f.longitude ? parseFloat(f.longitude) : undefined,
          googleMapsLink: f.googleMapsLink || undefined,
        };
      }
    }

    setPlacing(true);
    try {
      const result = await placeOrder({ orderType, paymentMethod,
        items: cart.map(ci => ({ foodItemId: ci.item._id, variant: ci.variant, quantity: ci.qty })),
        deliveryAddress,
      });
      setCart([]); setShowCart(false);
      setOrderSuccess(`Order ${result.orderNumber} placed! Total: ${money(result.grandTotalPaise)}`);
      router.push('/customer/dashboard/orders');
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Order failed');
    } finally { setPlacing(false); }
  }, [cart, orderType, paymentMethod, useExistingAddr, savedAddresses, addrForm, quote, router]);

  const totalItems = cart.reduce((s, ci) => s + ci.qty, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search food items…"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20" />
        </div>
        <button onClick={() => setShowCart(true)}
          className="relative flex items-center gap-2 rounded-xl bg-[#C49A45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a07a2e] transition-colors">
          <ShoppingCart className="h-4 w-4" />
          Cart
          {totalItems > 0 && <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">{totalItems}</span>}
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        <button onClick={() => setActiveCat('')}
          className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${!activeCat ? 'bg-[#C49A45] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-[#C49A45]'}`}>
          All
        </button>
        {categories.map(c => (
          <button key={c._id} onClick={() => setActiveCat(c._id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${activeCat === c._id ? 'bg-[#C49A45] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-[#C49A45]'}`}>
            {c.name}
          </button>
        ))}
      </div>

      {orderSuccess && <p className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">{orderSuccess}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(item => {
          const qty = cartQty(item);
          return (
            <div key={item._id} className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
              {item.imageUrl && (
                <div className="relative h-36 w-full bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                </div>
              )}
              <div className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#101418]">{item.name}</p>
                    <p className="text-xs text-slate-500">{item.category.name}</p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-[#C49A45]">{money(item.pricePaise)}</span>
                </div>
                <div className="mt-3 flex items-center justify-end">
                  {qty === 0 ? (
                    <button onClick={() => addToCart(item)}
                      className="flex items-center gap-1 rounded-lg bg-[#C49A45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#a07a2e] transition-colors">
                      <Plus className="h-3 w-3" /> Add
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button onClick={() => changeQty(item, 'FULL', -1)} className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C49A45] text-[#C49A45] hover:bg-[#C49A45]/10">
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center text-sm font-bold">{qty}</span>
                      <button onClick={() => changeQty(item, 'FULL', 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C49A45] text-white hover:bg-[#a07a2e]">
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <p className="col-span-full text-center text-sm text-slate-400 py-12">No items found</p>}
      </div>

      {/* Cart drawer */}
      {showCart && (
        <div className="fixed inset-0 z-50 flex">
          <button className="flex-1 bg-black/50" onClick={() => setShowCart(false)} />
          <div className="w-full max-w-md bg-white h-full overflow-y-auto flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-4 border-b">
              <h2 className="text-lg font-bold text-[#101418]">Your Cart</h2>
              <button onClick={() => setShowCart(false)} className="p-1 text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {cart.length === 0 && <p className="text-center text-sm text-slate-400 py-8">Cart is empty</p>}
              {cart.map(ci => (
                <div key={`${ci.item._id}-${ci.variant}`} className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#101418] truncate">{ci.item.name}</p>
                    <p className="text-xs text-slate-500">{money(ci.price)} × {ci.qty} = {money(ci.price * ci.qty)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => changeQty(ci.item, ci.variant, -1)} className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 hover:border-[#C49A45]"><Minus className="h-3 w-3" /></button>
                    <span className="w-5 text-center text-sm font-bold">{ci.qty}</span>
                    <button onClick={() => changeQty(ci.item, ci.variant, 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C49A45] text-white"><Plus className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}

              {cart.length > 0 && (
                <div className="border-t pt-3 space-y-4">
                  {/* Order type */}
                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-2">Order Type</p>
                    <div className="flex gap-2 flex-wrap">
                      {(['HOME_DELIVERY', 'TAKEAWAY', ...(info?.dineInOnlineEnabled ? ['DINE_IN'] : [])] as ('HOME_DELIVERY' | 'TAKEAWAY' | 'DINE_IN')[]).map(t => (
                        <button key={t} onClick={() => setOrderType(t)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${orderType === t ? 'bg-[#C49A45] text-white border-[#C49A45]' : 'border-slate-200 text-slate-600 hover:border-[#C49A45]'}`}>
                          {t.replace(/_/g, ' ')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Payment method */}
                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-2">Payment</p>
                    <div className="flex gap-2 flex-wrap">
                      {[
                        { key: 'CASH_ON_DELIVERY' as const, label: 'Cash on Delivery', enabled: info?.paymentMethodCOD },
                        { key: 'PAY_AT_RESTAURANT' as const, label: 'Pay at Restaurant', enabled: info?.paymentMethodPayAtRestaurant },
                        { key: 'UPI_ON_DELIVERY' as const, label: 'UPI on Delivery', enabled: info?.paymentMethodUPIOnDelivery },
                      ].filter(p => p.enabled).map(p => (
                        <button key={p.key} onClick={() => setPaymentMethod(p.key)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${paymentMethod === p.key ? 'bg-[#C49A45] text-white border-[#C49A45]' : 'border-slate-200 text-slate-600 hover:border-[#C49A45]'}`}>
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Delivery address */}
                  {orderType === 'HOME_DELIVERY' && (
                    <div>
                      <p className="text-xs font-semibold text-slate-600 mb-2">Delivery Address</p>
                      {savedAddresses.length > 0 && (
                        <div className="space-y-2 mb-3">
                          {savedAddresses.map(a => (
                            <label key={a._id} className={`flex items-start gap-2 rounded-lg border p-2 cursor-pointer transition-colors ${useExistingAddr === a._id ? 'border-[#C49A45] bg-[#C49A45]/5' : 'border-slate-200'}`}>
                              <input type="radio" name="addr" value={a._id} checked={useExistingAddr === a._id}
                                onChange={() => setUseExistingAddr(a._id)} className="mt-0.5" />
                              <div className="text-xs text-slate-600">
                                <p className="font-medium">{a.recipientName} · {a.contactNumber}</p>
                                <p>{a.flatHouseNo}, {a.streetArea}, {a.villageCity} – {a.pinCode}</p>
                                {a.googleMapsLink && (
                                  <a href={a.googleMapsLink} target="_blank" rel="noopener noreferrer"
                                    className="flex items-center gap-1 text-[#C49A45] mt-1">
                                    <MapPin className="h-3 w-3" /> View on Maps
                                  </a>
                                )}
                              </div>
                            </label>
                          ))}
                          <label className={`flex items-center gap-2 rounded-lg border p-2 cursor-pointer transition-colors ${useExistingAddr === '' ? 'border-[#C49A45] bg-[#C49A45]/5' : 'border-slate-200'}`}>
                            <input type="radio" name="addr" value="" checked={useExistingAddr === ''}
                              onChange={() => setUseExistingAddr('')} />
                            <span className="text-xs font-medium text-slate-600">Enter new address</span>
                          </label>
                        </div>
                      )}

                      {(savedAddresses.length === 0 || useExistingAddr === '') && (
                        <div className="space-y-2">
                          {[
                            { k: 'recipientName', label: 'Recipient Name *' },
                            { k: 'contactNumber', label: 'Contact Number *' },
                            { k: 'flatHouseNo', label: 'Flat / House No *' },
                            { k: 'streetArea', label: 'Street / Area *' },
                            { k: 'landmark', label: 'Landmark' },
                            { k: 'villageCity', label: 'Village / City *' },
                            { k: 'district', label: 'District *' },
                            { k: 'state', label: 'State *' },
                            { k: 'pinCode', label: 'PIN Code *' },
                            { k: 'additionalInstructions', label: 'Delivery Instructions' },
                          ].map(({ k, label }) => (
                            <input key={k} placeholder={label} value={addrForm[k as keyof typeof addrForm]}
                              onChange={e => setAddrForm(f => ({ ...f, [k]: e.target.value }))}
                              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#C49A45]" />
                          ))}

                          <button onClick={useCurrentLocation} disabled={locLoading}
                            className="flex items-center gap-2 rounded-lg border border-[#C49A45] px-3 py-2 text-xs font-medium text-[#C49A45] hover:bg-[#C49A45]/5 disabled:opacity-60 w-full justify-center">
                            {locLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
                            Use My Current Location
                          </button>

                          {addrForm.googleMapsLink && (
                            <a href={addrForm.googleMapsLink} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-1 text-xs text-[#C49A45] hover:underline">
                              <MapPin className="h-3 w-3" /> Preview location on Maps
                            </a>
                          )}

                          <input placeholder="Paste Google Maps link (optional)" value={addrForm.googleMapsLink}
                            onChange={e => setAddrForm(f => ({ ...f, googleMapsLink: e.target.value }))}
                            className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-[#C49A45]" />
                        </div>
                      )}

                      {/* Live delivery quote */}
                      {orderType === 'HOME_DELIVERY' && (
                        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
                          {quoteLoading ? (
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <Loader2 className="h-3 w-3 animate-spin" /> Calculating delivery charge…
                            </div>
                          ) : quote ? (
                            <div className="space-y-1 text-xs">
                              <div className="flex items-center gap-1.5 font-medium text-slate-700">
                                <Truck className="h-3.5 w-3.5 text-[#C49A45]" /> Delivery Details
                              </div>
                              {quote.isOutOfRange ? (
                                <p className="text-red-600 font-medium">
                                  ❌ Outside delivery range ({quote.distanceKm} km). Max {info?.deliveryChargePaise ? '10' : '—'} km.
                                </p>
                              ) : (
                                <>
                                  <div className="flex justify-between text-slate-600">
                                    <span>Distance from Hotel Arihant</span>
                                    <span className="font-semibold">{quote.distanceKm} km</span>
                                  </div>
                                  {quote.durationMinutes > 0 && (
                                    <div className="flex justify-between text-slate-600">
                                      <span>Estimated delivery time</span>
                                      <span className="font-semibold">{quote.durationMinutes} min</span>
                                    </div>
                                  )}
                                  <div className="flex justify-between">
                                    <span className="text-slate-600">Delivery charge</span>
                                    <span className={`font-bold ${quote.isFree ? 'text-green-600' : 'text-[#C49A45]'}`}>
                                      {quote.isFree ? 'FREE' : money(quote.deliveryChargePaise)}
                                    </span>
                                  </div>
                                  {quote.error && (
                                    <p className="text-amber-600 text-[10px]">⚠ {quote.error}</p>
                                  )}
                                </>
                              )}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400 flex items-center gap-1.5">
                              <Navigation className="h-3 w-3" /> Share your location to see delivery charge
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Bill summary */}
                  <div className="rounded-xl bg-slate-50 p-3 space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{money(subtotal)}</span></div>
                    {orderType === 'HOME_DELIVERY' && (
                      quote?.isFree ? (
                        <div className="flex justify-between text-green-600"><span>Delivery</span><span>FREE 🎉</span></div>
                      ) : quote && !quote.isOutOfRange ? (
                        <div className="flex justify-between">
                          <span className="text-slate-500">Delivery ({quote.distanceKm} km)</span>
                          <span>{money(quote.deliveryChargePaise)}</span>
                        </div>
                      ) : !quote && deliveryCharge > 0 ? (
                        <div className="flex justify-between"><span className="text-slate-500">Delivery</span><span>{money(deliveryCharge)}</span></div>
                      ) : null
                    )}
                    <div className="flex justify-between font-bold text-sm border-t pt-1 mt-1">
                      <span>Total</span>
                      <span className="text-[#C49A45]">{money(total)}</span>
                    </div>
                  </div>

                  {orderError && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">{orderError}</p>}

                  <button onClick={handlePlaceOrder} disabled={placing || quote?.isOutOfRange === true}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#C49A45] text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 transition-colors">
                    {placing ? <><Loader2 className="h-4 w-4 animate-spin" />Placing order…</> : `Place Order · ${money(total)}`}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
