'use client';

import { useState, useEffect } from 'react';
import { User, Clock } from 'lucide-react';
import { usePathname } from 'next/navigation';

interface TopbarProps { managerName: string; }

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
    '/dashboard/settings': 'Settings',
  } as Record<string, string>)[pathname] ?? 'Arihant Resto POS';

  return (
    <header data-print-hide className="z-10 flex min-h-[68px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
      <div className="min-w-0 pl-10 md:pl-0">
        <h1 className="truncate text-base font-semibold text-brand-ink sm:text-lg">{title}</h1>
        <p className="hidden text-xs text-brand-muted sm:block">Arihant Resto POS</p>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <div className="hidden items-center gap-2 text-xs font-medium tabular-nums text-brand-muted lg:flex">
          <Clock className="h-4 w-4 text-brand-gold" />
          <span>{clock}</span>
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
