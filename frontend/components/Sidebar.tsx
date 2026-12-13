'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, PlusCircle, ClipboardList, UtensilsCrossed,
  Grid3X3, Receipt, BarChart2, Wallet,
  Settings, LogOut, ChevronLeft, ChevronRight, Loader2, X, Menu,
  Smartphone, Users,
} from 'lucide-react';
import { apiLogout } from '@/lib/api';

const NAV = [
  { label: 'Dashboard',      href: '/dashboard',               icon: LayoutDashboard },
  { label: 'New Order',      href: '/dashboard/new-order',     icon: PlusCircle },
  { label: 'Active Orders',  href: '/dashboard/active-orders', icon: ClipboardList },
  { label: 'Food Menu',      href: '/dashboard/food-menu',     icon: UtensilsCrossed },
  { label: 'Tables',         href: '/dashboard/tables',        icon: Grid3X3 },
  { label: 'Billing',        href: '/dashboard/billing',       icon: Receipt },
  { label: 'Bill History',   href: '/dashboard/bill-history',  icon: Receipt },
  { label: 'Sales Reports',  href: '/dashboard/reports',       icon: BarChart2 },
  { label: 'Online Orders',  href: '/dashboard/online-orders', icon: Smartphone },
  { label: 'Customers',      href: '/dashboard/customers',     icon: Users },
  { label: 'Expenses',       href: '/dashboard/expenses',      icon: Wallet },
  { label: 'Settings',       href: '/dashboard/settings',      icon: Settings },
];

const SIDEBAR = '#101418';
const GOLD = '#C49A45';
const CREAM = '#FAF7F0';

export default function Sidebar() {
  const pathname = usePathname();
  const router   = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try { await apiLogout(); } catch { /* ignore */ }
    router.push('/login');
  }

  function isActive(href: string) {
    return href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href);
  }

  const sidebarContent = (
    <div
      className="flex h-full flex-col border-r border-white/10"
      style={{ backgroundColor: SIDEBAR, width: collapsed ? 72 : 250, transition: 'width 0.2s' }}
    >
      <div
        className="flex min-h-[82px] shrink-0 items-center gap-3 border-b border-white/10 px-4 py-4"
      >
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white">
          <Image src="/arihant-logo.png" alt="Arihant Resto lotus logo" fill sizes="40px" className="object-cover" priority />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-sm font-bold uppercase leading-tight tracking-[0.14em] text-brand-gold-light">
              Arihant Resto
            </p>
            <p className="mt-1 truncate text-[11px] leading-tight text-white/55">Restaurant POS</p>
          </div>
        )}
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
        {NAV.map(({ label, href, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
              style={{
                backgroundColor: active ? 'rgba(196,154,69,0.16)' : 'transparent',
                color: active ? GOLD : CREAM,
                borderLeft: active ? `3px solid ${GOLD}` : '3px solid transparent',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)'; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-white/10 px-3 py-3">
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          title={collapsed ? 'Logout' : undefined}
          className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/75 transition-colors hover:bg-white/10 disabled:opacity-50"
          onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)')}
          onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          {loggingOut
            ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
            : <LogOut  className="w-4 h-4 shrink-0" />}
          {!collapsed && <span>{loggingOut ? 'Signing out…' : 'Logout'}</span>}
        </button>
      </div>

      <button
        onClick={() => setCollapsed(c => !c)}
        className="hidden items-center justify-center border-t border-white/10 py-3 text-brand-gold-light hover:bg-white/5 md:flex"
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div data-print-hide className="hidden h-full shrink-0 md:flex" style={{ width: collapsed ? 72 : 250, transition: 'width 0.2s' }}>
        {sidebarContent}
      </div>

      <button
        data-print-hide
        className="fixed left-3 top-3 z-50 rounded-lg border border-white/10 p-2 text-brand-gold-light shadow-lg md:hidden"
        style={{ backgroundColor: SIDEBAR }}
        onClick={() => setMobileOpen(o => !o)}
        aria-label="Toggle menu"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {mobileOpen && (
        <div data-print-hide className="fixed inset-0 z-40 flex md:hidden">
          <div className="h-full shrink-0">{sidebarContent}</div>
          <button className="flex-1 bg-black/55" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />
        </div>
      )}
    </>
  );
}
