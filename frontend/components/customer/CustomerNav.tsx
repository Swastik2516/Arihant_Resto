'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { UtensilsCrossed, ShoppingBag, MapPin, UserRound, LogOut, Loader2, Bell } from 'lucide-react';
import { customerLogout } from '@/lib/customerApi';

const NAV = [
  { label: 'Menu',     href: '/customer/dashboard/menu',      icon: UtensilsCrossed },
  { label: 'Orders',   href: '/customer/dashboard/orders',    icon: ShoppingBag },
  { label: 'Addresses',href: '/customer/dashboard/addresses', icon: MapPin },
  { label: 'Profile',  href: '/customer/dashboard/profile',   icon: UserRound },
];

export default function CustomerNav({ customerName }: { customerName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try { await customerLogout(); } catch { /* ignore */ }
    router.push('/customer/login');
  }

  return (
    <>
      {/* Desktop top bar */}
      <header className="hidden sm:flex items-center justify-between bg-[#101418] px-6 py-3 sticky top-0 z-30">
        <Link href="/customer/dashboard/menu" className="flex items-center gap-3">
          <div className="relative h-9 w-9 overflow-hidden rounded-full bg-[#EAE6DC]">
            <Image src="/arihant-logo.png" alt="Hotel Arihant" fill sizes="36px" className="object-cover" />
          </div>
          <span className="text-sm font-bold text-[#C49A45] tracking-wide">HOTEL ARIHANT</span>
        </Link>

        <nav className="flex items-center gap-1">
          {NAV.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${pathname.startsWith(href) ? 'bg-[#C49A45]/20 text-[#C49A45]' : 'text-white/70 hover:text-white hover:bg-white/10'}`}>
              <Icon className="h-4 w-4" />{label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <span className="text-sm text-white/60">{customerName}</span>
          <button onClick={handleLogout} disabled={loggingOut}
            className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-white/60 hover:text-white hover:bg-white/10 disabled:opacity-50 transition-colors">
            {loggingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Mobile top bar */}
      <header className="flex sm:hidden items-center justify-between bg-[#101418] px-4 py-3 sticky top-0 z-30">
        <Link href="/customer/dashboard/menu" className="flex items-center gap-2">
          <div className="relative h-8 w-8 overflow-hidden rounded-full bg-[#EAE6DC]">
            <Image src="/arihant-logo.png" alt="Hotel Arihant" fill sizes="32px" className="object-cover" />
          </div>
          <span className="text-sm font-bold text-[#C49A45]">HOTEL ARIHANT</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/customer/dashboard/orders" className="p-2 text-white/60 hover:text-white">
            <Bell className="h-5 w-5" />
          </Link>
          <button onClick={handleLogout} disabled={loggingOut} className="p-2 text-white/60 hover:text-white disabled:opacity-50">
            {loggingOut ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogOut className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex sm:hidden bg-[#101418] border-t border-white/10">
        {NAV.map(({ label, href, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href}
              className={`flex flex-1 flex-col items-center justify-center py-2 gap-0.5 text-[10px] font-medium transition-colors ${active ? 'text-[#C49A45]' : 'text-white/50 hover:text-white/80'}`}>
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
