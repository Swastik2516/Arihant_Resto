'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { User, Clock, Bell, X, ShoppingBag } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { apiGet } from '@/lib/api';

interface PendingOrder {
  _id: string;
  orderNumber: string;
  customerName: string;
  grandTotalPaise: number;
  orderType: string;
  createdAt: string;
}

interface TopbarProps { managerName: string; }

const money = (p: number) => `₹${(p / 100).toFixed(0)}`;

function useISTClock() {
  const [display, setDisplay] = useState('');
  useEffect(() => {
    function tick() {
      setDisplay(new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
      }));
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return display;
}

export default function Topbar({ managerName }: TopbarProps) {
  const clock = useISTClock();
  const pathname = usePathname();
  const router = useRouter();
  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const prevCountRef = useRef<number>(-1);
  const audioRef = useRef<AudioContext | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const title = ({
    '/dashboard': 'Dashboard',
    '/dashboard/new-order': 'New Order',
    '/dashboard/active-orders': 'Active Orders',
    '/dashboard/food-menu': 'Food Menu',
    '/dashboard/tables': 'Tables',
    '/dashboard/kitchen': 'Kitchen Orders',
    '/dashboard/billing': 'Billing',
    '/dashboard/bill-history': 'Bill History',
    '/dashboard/reports': 'Sales Reports',
    '/dashboard/expenses': 'Expenses',
    '/dashboard/customers': 'Customers',
    '/dashboard/online-orders': 'Online Orders',
    '/dashboard/settings': 'Settings',
  } as Record<string, string>)[pathname] ?? 'Arihant Resto POS';

  function playAlert() {
    try {
      const ctx = new AudioContext();
      audioRef.current = ctx;
      // Two-tone beep
      [0, 0.25].forEach(delay => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.3, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.2);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + 0.2);
      });
    } catch { /* ignore if audio blocked */ }
  }

  function sendBrowserNotification(order: PendingOrder) {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      new Notification('🛒 New Online Order!', {
        body: `${order.orderNumber} · ${order.customerName} · ${money(order.grandTotalPaise)}`,
        icon: '/arihant-logo.png',
        tag: order._id,
      });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission();
    }
  }

  const fetchPending = useCallback(async () => {
    try {
      const data = await apiGet<{ count: number; orders: PendingOrder[] }>('/api/online-orders/pending-count');
      const newOrders = data.orders ?? [];
      const newCount = data.count ?? 0;

      // On first load just set the baseline silently
      if (prevCountRef.current === -1) {
        prevCountRef.current = newCount;
        setPendingOrders(newOrders);
        return;
      }

      // New orders arrived since last poll
      if (newCount > prevCountRef.current) {
        const diff = newOrders.slice(0, newCount - prevCountRef.current);
        playAlert();
        diff.forEach(sendBrowserNotification);
        setShowNotifs(true);
      }

      prevCountRef.current = newCount;
      setPendingOrders(newOrders);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    fetchPending();
    const id = setInterval(fetchPending, 30_000);
    return () => clearInterval(id);
  }, [fetchPending]);

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const count = pendingOrders.length;

  return (
    <header data-print-hide className="z-10 flex min-h-[68px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
      <div className="min-w-0 pl-10 md:pl-0">
        <h1 className="truncate text-base font-semibold text-brand-ink sm:text-lg">{title}</h1>
        <p className="hidden text-xs text-brand-muted sm:block">Arihant Resto POS</p>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="hidden items-center gap-2 text-xs font-medium tabular-nums text-brand-muted lg:flex">
          <Clock className="h-4 w-4 text-brand-gold" />
          <span>{clock}</span>
        </div>

        {/* Notification bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowNotifs(v => !v)}
            className="relative flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100 transition-colors"
            aria-label="Online order notifications"
          >
            <Bell className="h-5 w-5 text-slate-600" />
            {count > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white animate-pulse">
                {count > 9 ? '9+' : count}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 top-11 z-50 w-80 rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-[#C49A45]" />
                  <span className="text-sm font-semibold text-[#101418]">
                    Pending Online Orders
                    {count > 0 && <span className="ml-2 rounded-full bg-red-100 text-red-600 px-2 py-0.5 text-xs font-bold">{count}</span>}
                  </span>
                </div>
                <button onClick={() => setShowNotifs(false)} className="p-1 text-slate-400 hover:text-slate-600">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {count === 0 && (
                  <p className="py-8 text-center text-sm text-slate-400">No pending orders</p>
                )}
                {pendingOrders.map(order => (
                  <button
                    key={order._id}
                    onClick={() => { setShowNotifs(false); router.push('/dashboard/online-orders'); }}
                    className="w-full text-left px-4 py-3 hover:bg-[#C49A45]/5 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#101418]">{order.orderNumber}</p>
                        <p className="text-xs text-slate-500">{order.customerName} · {order.orderType.replace(/_/g, ' ')}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{new Date(order.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true })}</p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-[#C49A45]">{money(order.grandTotalPaise)}</span>
                    </div>
                  </button>
                ))}
              </div>

              {count > 0 && (
                <div className="border-t border-slate-100 px-4 py-3">
                  <button
                    onClick={() => { setShowNotifs(false); router.push('/dashboard/online-orders'); }}
                    className="w-full rounded-xl bg-[#C49A45] py-2 text-sm font-semibold text-white hover:bg-[#a07a2e] transition-colors"
                  >
                    View All Online Orders
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-brand-ink">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4EBDD] text-brand-gold">
            <User className="h-4 w-4" />
          </div>
          <span className="hidden max-w-36 truncate text-sm font-medium sm:block">{managerName}</span>
        </div>
      </div>
    </header>
  );
}
