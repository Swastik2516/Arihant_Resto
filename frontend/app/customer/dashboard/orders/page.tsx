'use client';

import { useState, useEffect } from 'react';
import { getMyOrders, getNotifications, markNotificationsRead, cancelOrder, OnlineOrder, Notification } from '@/lib/customerApi';
import { MapPin, Bell, RefreshCw, Loader2, X } from 'lucide-react';

const money = (p: number) => `₹${(p / 100).toFixed(0)}`;

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  ACCEPTED: 'bg-blue-100 text-blue-700',
  PREPARING: 'bg-orange-100 text-orange-700',
  READY: 'bg-purple-100 text-purple-700',
  OUT_FOR_DELIVERY: 'bg-indigo-100 text-indigo-700',
  DELIVERED: 'bg-green-100 text-green-700',
  COMPLETED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-slate-100 text-slate-500',
};

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<OnlineOrder[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState('');

  async function load() {
    setLoading(true);
    try {
      const [o, n] = await Promise.all([getMyOrders(), getNotifications()]);
      setOrders(o);
      setNotifications(n);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleMarkRead() {
    await markNotificationsRead();
    setNotifications(n => n.map(x => ({ ...x, isRead: true })));
  }

  async function handleCancel(id: string) {
    setCancelling(id);
    try {
      await cancelOrder(id, 'Cancelled by customer');
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Cancel failed');
    } finally {
      setCancelling('');
    }
  }

  const unread = notifications.filter(n => !n.isRead).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-[#101418]">My Orders</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => { setShowNotifs(true); handleMarkRead(); }}
            className="relative p-2 rounded-lg border border-slate-200 bg-white hover:border-[#C49A45] transition-colors">
            <Bell className="h-4 w-4 text-slate-600" />
            {unread > 0 && <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">{unread}</span>}
          </button>
          <button onClick={load} disabled={loading} className="p-2 rounded-lg border border-slate-200 bg-white hover:border-[#C49A45] transition-colors disabled:opacity-50">
            <RefreshCw className={`h-4 w-4 text-slate-600 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-[#C49A45]" /></div>}

      {!loading && orders.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <p className="text-lg">No orders yet</p>
          <p className="text-sm mt-1">Browse the menu and place your first order!</p>
        </div>
      )}

      <div className="space-y-3">
        {orders.map(order => (
          <div key={order._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-bold text-[#101418]">{order.orderNumber}</p>
                <p className="text-xs text-slate-500 mt-0.5">{new Date(order.createdAt).toLocaleString('en-IN')}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOR[order.status] ?? 'bg-slate-100 text-slate-600'}`}>
                  {order.status.replace(/_/g, ' ')}
                </span>
                {order.status === 'PENDING' && (
                  <button onClick={() => handleCancel(order._id)} disabled={cancelling === order._id}
                    className="flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50">
                    {cancelling === order._id ? <Loader2 className="h-3 w-3 animate-spin" /> : <X className="h-3 w-3" />}
                    Cancel
                  </button>
                )}
              </div>
            </div>

            <div className="mt-3 space-y-1">
              {order.items.map((item, i) => (
                <div key={i} className="flex justify-between text-xs text-slate-600">
                  <span>{item.name} × {item.quantity}</span>
                  <span>{money(item.totalPaise)}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between border-t pt-2">
              <div className="text-xs text-slate-500">
                <span className="font-medium">{order.orderType.replace(/_/g, ' ')}</span>
                {' · '}{order.paymentMethod.replace(/_/g, ' ')}
              </div>
              <span className="text-sm font-bold text-[#C49A45]">{money(order.grandTotalPaise)}</span>
            </div>

            {order.deliveryAddress?.googleMapsLink && (
              <a href={order.deliveryAddress.googleMapsLink} target="_blank" rel="noopener noreferrer"
                className="mt-2 flex items-center gap-1 text-xs text-[#C49A45] hover:underline">
                <MapPin className="h-3 w-3" /> View delivery location
              </a>
            )}

            {order.rejectionReason && (
              <p className="mt-2 text-xs text-red-600 bg-red-50 rounded-lg px-2 py-1">Rejected: {order.rejectionReason}</p>
            )}
          </div>
        ))}
      </div>

      {/* Notifications drawer */}
      {showNotifs && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button className="flex-1 bg-black/40" onClick={() => setShowNotifs(false)} />
          <div className="w-full max-w-sm bg-white h-full overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-4 py-4 border-b">
              <h2 className="text-base font-bold">Notifications</h2>
              <button onClick={() => setShowNotifs(false)} className="p-1 text-slate-400"><X className="h-5 w-5" /></button>
            </div>
            <div className="divide-y">
              {notifications.length === 0 && <p className="text-center text-sm text-slate-400 py-8">No notifications</p>}
              {notifications.map(n => (
                <div key={n._id} className={`px-4 py-3 ${n.isRead ? '' : 'bg-[#C49A45]/5'}`}>
                  <p className="text-sm font-medium text-[#101418]">{n.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString('en-IN')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
