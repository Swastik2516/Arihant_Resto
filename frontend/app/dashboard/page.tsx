'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { IndianRupee, ShoppingBag, Banknote, Smartphone, CreditCard, Clock, Grid3X3, CheckCircle, TrendingUp, Wallet, PlusCircle, UtensilsCrossed, BarChart2, Receipt, ClipboardList, Star, Globe } from 'lucide-react';
import StatCard from '@/components/StatCard';
import SectionCard from '@/components/SectionCard';
import EmptyState from '@/components/EmptyState';
import SalesChart from '@/components/SalesChart';
import PaymentBreakdown from '@/components/PaymentBreakdown';
import { apiGet } from '@/lib/api';

interface DashboardData {
  todaySalesPaise: number; todayOrders: number; cashCollectionPaise: number;
  upiCollectionPaise: number; cardCollectionPaise: number; pendingOrders: number;
  completedOrders: number; cancelledOrders: number; occupiedTables: number;
  availableTables: number; monthlyRevenuePaise: number; todayExpensesPaise: number;
  netOperatingBalancePaise: number; onlinePendingOrders: number; onlineActiveOrders: number;
  recentOrders: Array<{ orderNumber: string; status: string; grandTotalPaise: number }>;
  recentBills: Array<{ invoiceNumber: string; grandTotalPaise: number; paymentStatus: string }>;
}

const money = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    apiGet<DashboardData>('/api/dashboard')
      .then(setData)
      .catch(e => setError(e instanceof Error ? e.message : 'Unable to load dashboard'));
  }, []);
  const quick = [
    { label: 'New Order',     href: '/dashboard/new-order',     icon: PlusCircle },
    { label: 'Food Menu',     href: '/dashboard/food-menu',     icon: UtensilsCrossed },
    { label: 'Tables',        href: '/dashboard/tables',        icon: Grid3X3 },
    { label: 'Online Orders', href: '/dashboard/online-orders', icon: Smartphone },
    { label: 'Bill History',  href: '/dashboard/bill-history',  icon: Receipt },
    { label: 'Reports',       href: '/dashboard/reports',       icon: BarChart2 },
  ];
  if (error) return <EmptyState icon={BarChart2} message={error} />;
  if (!data) return <div className="p-8 text-center text-sm opacity-60">Loading dashboard…</div>;
  const stats = [
    ['Today\'s Sales', money(data.todaySalesPaise), IndianRupee], ['Today\'s Orders', String(data.todayOrders), ShoppingBag],
    ['Cash Collection', money(data.cashCollectionPaise), Banknote], ['UPI Collection', money(data.upiCollectionPaise), Smartphone],
    ['Card Collection', money(data.cardCollectionPaise), CreditCard], ['Pending Orders', String(data.pendingOrders), Clock],
    ['Occupied Tables', String(data.occupiedTables), Grid3X3], ['Available Tables', String(data.availableTables), CheckCircle],
    ['Monthly Revenue', money(data.monthlyRevenuePaise), TrendingUp], ['Today\'s Expenses', money(data.todayExpensesPaise), Wallet],
    ['Online Pending', String(data.onlinePendingOrders ?? 0), Globe], ['Online Active', String(data.onlineActiveOrders ?? 0), Smartphone],
  ] as const;
  return (
    <div className="space-y-6">
      <div><h2 className="text-xl font-bold text-brand-ink">Good day</h2><p className="mt-1 text-sm text-brand-muted">Restaurant overview — Arihant Resto POS</p></div>
      {data.completedOrders > 0 && <p className="text-sm text-brand-success">{data.completedOrders} completed · {data.cancelledOrders} cancelled · Net operating balance {money(data.netOperatingBalancePaise)}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {stats.map(([label, value, Icon]) => <StatCard key={label} label={label} value={value} icon={Icon} accent="#956B20" />)}
      </div>
      <SectionCard title="Quick Actions"><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">{quick.map(({label,href,icon:Icon}) =>
        <Link key={href} href={href} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-brand-cream p-3 text-center transition hover:border-brand-gold hover:bg-[#F4EBDD]">
          <Icon className="h-5 w-5 text-brand-gold" /><span className="text-xs font-medium text-brand-ink">{label}</span>
        </Link>)}</div></SectionCard>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2"><SectionCard title="Sales Overview"><SalesChart /></SectionCard></div>
        <SectionCard title="Payment Breakdown"><PaymentBreakdown /></SectionCard>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        <SectionCard title="Recent Orders">{data.recentOrders.length ? <div className="space-y-2">{data.recentOrders.map(o => <div key={o.orderNumber} className="flex justify-between text-sm"><span>{o.orderNumber}</span><span>{o.status}</span><b>{money(o.grandTotalPaise)}</b></div>)}</div> : <EmptyState icon={ShoppingBag} message="No orders yet" />}</SectionCard>
        <SectionCard title="Table Occupancy">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-red-50 p-4"><p className="text-xs text-brand-muted">Occupied</p><p className="mt-1 text-2xl font-bold text-brand-ink">{data.occupiedTables}</p></div>
            <div className="rounded-lg bg-green-50 p-4"><p className="text-xs text-brand-muted">Available</p><p className="mt-1 text-2xl font-bold text-brand-ink">{data.availableTables}</p></div>
          </div>
        </SectionCard>
        <SectionCard title="Top-Selling Food Items"><EmptyState icon={Star} message="Sales item breakdown will appear when available" /></SectionCard>
        <SectionCard title="Recent Transactions">{data.recentBills.length ? <div className="space-y-2">{data.recentBills.map(b => <div key={b.invoiceNumber} className="flex justify-between text-sm"><span>{b.invoiceNumber}</span><span>{b.paymentStatus}</span><b>{money(b.grandTotalPaise)}</b></div>)}</div> : <EmptyState icon={Receipt} message="No transactions yet" />}</SectionCard>
      </div>
    </div>
  );
}
