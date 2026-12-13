'use client';

import { useEffect, useState, useCallback } from 'react';
import { apiGet, apiPatch } from '@/lib/api';
import { Loader2, RefreshCw, MapPin, ChevronDown } from 'lucide-react';

interface OrderItem { name: string; variant: string; quantity: number; totalPaise: number }
interface DeliveryAddress {
  recipientName: string; contactNumber: string; flatHouseNo: string;
  streetArea: string; landmark?: string; villageCity: string;
  district: string; state: string; pinCode: string;
  additionalInstructions?: string; googleMapsLink?: string;
}
interface OnlineOrder {
  _id: string; orderNumber: string; customerName: string; customerPhone: string;
  customerEmail?: string; orderType: string; paymentMethod: string; paymentStatus: string;
  status: string; items: OrderItem[]; deliveryAddress?: DeliveryAddress;
  subtotalPaise: number; deliveryChargePaise: number; grandTotalPaise: number;
  rejectionReason?: string; cancellationReason?: string; placedAt: string; createdAt: string;
}

const money = (p: number) => `₹${(p / 100).toFixed(0)}`;

const STATUS_OPTIONS = ['ACCEPTED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED', 'REJECTED', 'CANCELLED'] as const;
const TERMINAL = new Set(['DELIVERED', 'COMPLETED', 'REJECTED', 'CANCELLED']);

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  ACCEPTED: 'bg-blue-100 text-blue-700 border-blue-200',
  PREPARING: 'bg-orange-100 text-orange-700 border-orange-200',
  READY: 'bg-purple-100 text-purple-700 border-purple-200',
  OUT_FOR_DELIVERY: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  DELIVERED: 'bg-green-100 text-green-700 border-green-200',
  COMPLETED: 'bg-green-100 text-green-700 border-green-200',
  REJECTED: 'bg-red-100 text-red-700 border-red-200',
  CANCELLED: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function OnlineOrdersPage() {
  const [orders, setOrders] = useState<OnlineOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [updating, setUpdating] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const [reasonInput, setReasonInput] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (filterStatus) params.set('status', filterStatus);
      if (search.trim()) params.set('search', search.trim());
      const data = await apiGet<OnlineOrder[]>(`/api/online-orders?${params}`);
      setOrders(Array.isArray(data) ? data : []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [filterStatus, search]);

  useEffect(() => { load(); }, [load]);

  async function updateStatus(id: string, status: string, reason?: string) {
    setUpdating(id);
    try {
      await apiPatch(`/api/online-orders/${id}/status`, { status, reason });
      await load();
      setExpandedId('');
      setReasonInput('');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setUpdating('');
    }
  }

  const needsReason = (s: string) => s === 'REJECTED' || s === 'CANCELLED';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[#53351E]">Online Orders</h1>
        <button onClick={load} disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm hover:border-[#C49A45] disabled:opacity-50 transition-colors">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && load()}
          placeholder="Search order / customer…"
          className="h-9 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45] w-56" />
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45] bg-white">
          <option value="">All statuses</option>
          {['PENDING', ...STATUS_OPTIONS].map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      {loading && <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-[#C49A45]" /></div>}

      {!loading && orders.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-400">
          No online orders found
        </div>
      )}

      <div className="space-y-3">
        {orders.map(order => {
          const isExpanded = expandedId === order._id;
          const isTerminal = TERMINAL.has(order.status);
          return (
            <div key={order._id} className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              {/* Header row */}
              <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-[#101418]">{order.orderNumber}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOR[order.status] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                      {order.status.replace(/_/g, ' ')}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                      {order.orderType.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#101418]">{order.customerName} · {order.customerPhone}</p>
                  {order.customerEmail && <p className="text-xs text-slate-400">{order.customerEmail}</p>}
                  <p className="text-xs text-slate-400 mt-0.5">{new Date(order.createdAt).toLocaleString('en-IN')}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-lg font-bold text-[#C49A45]">{money(order.grandTotalPaise)}</p>
                    <p className="text-xs text-slate-500">{order.paymentMethod.replace(/_/g, ' ')}</p>
                  </div>
                  <button onClick={() => setExpandedId(isExpanded ? '' : order._id)}
                    className="p-2 rounded-lg border border-slate-200 hover:border-[#C49A45] transition-colors">
                    <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Expanded detail */}
              {isExpanded && (
                <div className="border-t border-slate-100 px-4 pb-4 pt-3 space-y-4">
                  {/* Items */}
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-2">ORDER ITEMS</p>
                    <div className="space-y-1">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="text-[#101418]">{item.name} <span className="text-xs text-slate-400">({item.variant})</span> × {item.quantity}</span>
                          <span className="font-medium">{money(item.totalPaise)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-slate-500 border-t pt-2">
                      <span>Subtotal</span><span>{money(order.subtotalPaise)}</span>
                    </div>
                    {order.deliveryChargePaise > 0 && (
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>Delivery charge</span><span>{money(order.deliveryChargePaise)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm font-bold text-[#C49A45]">
                      <span>Total</span><span>{money(order.grandTotalPaise)}</span>
                    </div>
                  </div>

                  {/* Delivery address */}
                  {order.deliveryAddress && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-1">DELIVERY ADDRESS</p>
                      <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 space-y-0.5">
                        <p className="font-medium">{order.deliveryAddress.recipientName} · {order.deliveryAddress.contactNumber}</p>
                        <p>{order.deliveryAddress.flatHouseNo}, {order.deliveryAddress.streetArea}{order.deliveryAddress.landmark ? `, ${order.deliveryAddress.landmark}` : ''}</p>
                        <p>{order.deliveryAddress.villageCity}, {order.deliveryAddress.district}, {order.deliveryAddress.state} – {order.deliveryAddress.pinCode}</p>
                        {order.deliveryAddress.additionalInstructions && <p className="text-slate-400 italic">{order.deliveryAddress.additionalInstructions}</p>}
                        {order.deliveryAddress.googleMapsLink && (
                          <a href={order.deliveryAddress.googleMapsLink} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[#C49A45] hover:underline mt-1">
                            <MapPin className="h-3 w-3" /> Open in Google Maps
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Rejection / cancellation reason */}
                  {(order.rejectionReason || order.cancellationReason) && (
                    <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">
                      {order.rejectionReason ? `Rejected: ${order.rejectionReason}` : `Cancelled: ${order.cancellationReason}`}
                    </p>
                  )}

                  {/* Status update */}
                  {!isTerminal && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-2">UPDATE STATUS</p>
                      <div className="flex flex-wrap gap-2">
                        {STATUS_OPTIONS.map(s => (
                          <button key={s} disabled={updating === order._id}
                            onClick={() => {
                              if (needsReason(s)) {
                                const r = prompt(`Reason for ${s.toLowerCase()}?`);
                                if (r === null) return;
                                updateStatus(order._id, s, r || undefined);
                              } else {
                                updateStatus(order._id, s);
                              }
                            }}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50
                              ${TERMINAL.has(s) ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-slate-200 text-slate-600 hover:border-[#C49A45] hover:text-[#C49A45]'}`}>
                            {updating === order._id ? <Loader2 className="h-3 w-3 animate-spin inline" /> : s.replace(/_/g, ' ')}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
