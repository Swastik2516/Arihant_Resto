'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  RefreshCw, ChefHat, Package, Users, PartyPopper,
  CheckCircle2, Clock, Flame, Bell, Receipt, Loader2, Globe, MapPin,
} from 'lucide-react';
import { apiGet, apiPatch, apiPost } from '@/lib/api';

interface KotSummary {
  kotNumber: string;
  status: string;   // PENDING | PREPARING | READY | SERVED
}

interface Order {
  _id: string;
  orderNumber: string;
  orderType: 'DINE_IN' | 'PARCEL' | 'PARTY';
  status: string;
  paymentStatus: string;
  grandTotalPaise: number;
  tableNumber?: number;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  source?: 'POS' | 'ONLINE';
  createdAt: string;
  kots?: KotSummary[];
}

const ORDER_TYPE_LABEL: Record<string, string> = {
  DINE_IN: 'Dine-in',
  PARCEL:  'Parcel',
  PARTY:   'Party',
};

const ORDER_TYPE_ICON: Record<string, React.ElementType> = {
  DINE_IN: Users,
  PARCEL:  Package,
  PARTY:   PartyPopper,
};

const KOT_STATUS_COLOR: Record<string, string> = {
  PENDING:   'bg-orange-100 text-orange-700',
  PREPARING: 'bg-yellow-100 text-yellow-700',
  READY:     'bg-green-100 text-green-700',
  SERVED:    'bg-gray-100 text-gray-500',
};

const KOT_STATUS_ICON: Record<string, React.ElementType> = {
  PENDING:   Clock,
  PREPARING: Flame,
  READY:     Bell,
  SERVED:    CheckCircle2,
};

function overallKitchenStatus(kots: KotSummary[]): string {
  if (!kots || kots.length === 0) return 'NO_KOT';
  if (kots.every(k => k.status === 'SERVED'))    return 'SERVED';
  if (kots.some(k  => k.status === 'READY'))     return 'READY';
  if (kots.some(k  => k.status === 'PREPARING')) return 'PREPARING';
  return 'PENDING';
}

export default function ActiveOrdersPage() {
  const router = useRouter();
  const [orders, setOrders]     = useState<Order[]>([]);
  const [loading, setLoading]   = useState(true);
  const [acting, setActing]     = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGet<Order[]>('/api/orders?active=true&limit=100&withKots=true');
      setOrders(data);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleGenerateBill(order: Order) {
    setActing(order._id);
    try {
      const bill = await apiPost<{ invoiceNumber: string }>('/api/bills', { orderId: order._id });
      router.push(`/dashboard/billing?invoice=${encodeURIComponent(bill.invoiceNumber)}`);
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to generate bill');
    } finally { setActing(null); }
  }

  async function handleMarkCompleted(order: Order) {
    if (order.paymentStatus !== 'PAID') {
      alert('Payment must be recorded before marking the order as completed.');
      return;
    }
    setActing(order._id);
    try {
      await apiPatch(`/api/orders/${order._id}/status`, { status: 'COMPLETED' });
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to update order');
    } finally { setActing(null); }
  }

  const active = orders.filter(o => !['COMPLETED','CANCELLED'].includes(o.status));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: '#53351E' }}>Active Orders</h1>
          <p className="text-xs opacity-50 mt-0.5" style={{ color: '#53351E' }}>
            {active.length} order{active.length !== 1 ? 's' : ''} in progress
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border transition-colors"
          style={{ borderColor: '#D6AE64', color: '#53351E', backgroundColor: '#FFF8EB' }}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Empty state */}
      {!loading && active.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <CheckCircle2 className="w-10 h-10 opacity-20" style={{ color: '#53351E' }} />
          <p className="text-sm opacity-40" style={{ color: '#53351E' }}>No active orders right now</p>
        </div>
      )}

      {/* Order cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {active.map(order => {
          const TypeIcon    = ORDER_TYPE_ICON[order.orderType] ?? Users;
          const kitchenSt   = overallKitchenStatus(order.kots ?? []);
          const KotIcon     = KOT_STATUS_ICON[kitchenSt] ?? Clock;
          const kotColor    = KOT_STATUS_COLOR[kitchenSt] ?? 'bg-gray-100 text-gray-500';
          const isPaid      = order.paymentStatus === 'PAID';
          const isActing    = acting === order._id;
          const elapsed     = Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000);

          return (
            <div
              key={order._id}
              className="rounded-xl border bg-white shadow-sm overflow-hidden"
              style={{ borderColor: '#E8D9B8' }}
            >
              {/* Card header */}
              <div
                className="flex items-center justify-between px-4 py-3 border-b"
                style={{ backgroundColor: '#FFF8EB', borderColor: '#E8D9B8' }}
              >
                <div className="flex items-center gap-2">
                  <TypeIcon className="w-4 h-4" style={{ color: '#956B20' }} />
                  <span className="font-bold text-sm" style={{ color: '#53351E' }}>
                    {order.orderNumber}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {/* Order type badge */}
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{ backgroundColor: '#D6AE6420', color: '#956B20', border: '1px solid #D6AE64' }}
                  >
                    {ORDER_TYPE_LABEL[order.orderType]}
                    {order.orderType === 'DINE_IN' && order.tableNumber ? ` · T${order.tableNumber}` : ''}
                  </span>
                  {/* Elapsed time */}
                  <span className="text-xs opacity-40" style={{ color: '#53351E' }}>
                    {elapsed}m
                  </span>
                </div>
              </div>

              {/* Card body */}
              <div className="px-4 py-3 space-y-3">
                {/* Customer name / phone if present */}
                {(order.customerName || order.customerPhone) && (
                  <p className="text-xs opacity-60" style={{ color: '#53351E' }}>
                    {order.customerName}{order.customerPhone ? ` · ${order.customerPhone}` : ''}
                  </p>
                )}

                {/* Online order badge + delivery address */}
                {order.source === 'ONLINE' && (
                  <div className="flex items-start gap-1.5 rounded-lg px-2 py-1.5" style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                    <Globe className="w-3.5 h-3.5 mt-0.5 shrink-0 text-blue-500" />
                    <div>
                      <span className="text-xs font-semibold text-blue-600">Online Order</span>
                      {order.deliveryAddress && (
                        <p className="text-xs text-blue-500 mt-0.5 flex items-start gap-1">
                          <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                          {order.deliveryAddress}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Kitchen status row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <ChefHat className="w-3.5 h-3.5 opacity-50" style={{ color: '#53351E' }} />
                    <span className="text-xs opacity-50" style={{ color: '#53351E' }}>Kitchen</span>
                  </div>
                  {kitchenSt === 'NO_KOT' ? (
                    <span className="text-xs opacity-40" style={{ color: '#53351E' }}>Not sent yet</span>
                  ) : (
                    <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${kotColor}`}>
                      <KotIcon className="w-3 h-3" />
                      {kitchenSt === 'SERVED' ? 'Served' :
                       kitchenSt === 'READY'  ? 'Ready to serve' :
                       kitchenSt === 'PREPARING' ? 'Preparing' : 'Pending'}
                    </span>
                  )}
                </div>

                {/* Payment status row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 opacity-50" style={{ color: '#53351E' }} />
                    <span className="text-xs opacity-50" style={{ color: '#53351E' }}>Payment</span>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      isPaid ? 'bg-green-100 text-green-700' :
                      order.paymentStatus === 'PARTIAL' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-600'
                    }`}
                  >
                    {isPaid ? 'Paid' : order.paymentStatus === 'PARTIAL' ? 'Partial' : 'Unpaid'}
                  </span>
                </div>

                {/* Grand total */}
                <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: '#E8D9B8' }}>
                  <span className="text-xs opacity-50" style={{ color: '#53351E' }}>Total</span>
                  <span className="font-bold text-sm" style={{ color: '#53351E' }}>
                    ₹{(order.grandTotalPaise / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Card actions */}
              <div className="flex gap-2 px-4 pb-4">
                {/* Generate Bill — only if not yet paid */}
                {!isPaid && (
                  <button
                    onClick={() => handleGenerateBill(order)}
                    disabled={!!isActing}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-50"
                    style={{ borderColor: '#D6AE64', color: '#956B20', backgroundColor: '#FFF8EB' }}
                  >
                    {isActing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Receipt className="w-3.5 h-3.5" />}
                    Generate Bill
                  </button>
                )}

                {/* Mark Completed — only after payment */}
                <button
                  onClick={() => handleMarkCompleted(order)}
                  disabled={!!isActing || !isPaid}
                  title={!isPaid ? 'Record payment first to complete this order' : 'Mark order as completed'}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: isPaid ? '#15803D' : '#e5e7eb',
                    color: isPaid ? '#fff' : '#9ca3af',
                  }}
                >
                  {isActing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {isPaid ? 'Mark Completed' : 'Pay First'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
