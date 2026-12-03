'use client';

import { useState } from 'react';
import {
  ResponsiveContainer, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';

type Filter = 'daily' | 'weekly' | 'monthly';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'daily',   label: 'Daily'   },
  { key: 'weekly',  label: 'Weekly'  },
  { key: 'monthly', label: 'Monthly' },
];

// Empty placeholder data — zero values, no fake transactions
const EMPTY: Record<Filter, { name: string; sales: number }[]> = {
  daily:   Array.from({ length: 12 }, (_, i) => ({ name: `${i + 1}:00`, sales: 0 })),
  weekly:  ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(n => ({ name: n, sales: 0 })),
  monthly: Array.from({ length: 30 }, (_, i) => ({ name: `${i + 1}`, sales: 0 })),
};

export default function SalesChart() {
  const [filter, setFilter] = useState<Filter>('daily');
  const data = EMPTY[filter];

  return (
    <div>
      {/* Filter tabs */}
      <div className="flex gap-1 mb-4">
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className="px-3 py-1 rounded-full text-xs font-medium transition-colors"
            style={{
              backgroundColor: filter === f.key ? '#53351E' : '#FFF8EB',
              color:           filter === f.key ? '#FFF8EB' : '#53351E',
              border: '1px solid #E8D9B8',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Chart */}
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#D6AE64" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#D6AE64" stopOpacity={0}   />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8D9B8" />
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#53351E' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10, fill: '#53351E' }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ backgroundColor: '#FFF8EB', border: '1px solid #D6AE64', borderRadius: 8, fontSize: 12 }}
              formatter={(v) => [`₹${v ?? 0}`, 'Sales']}
            />
            <Area type="monotone" dataKey="sales" stroke="#D6AE64" strokeWidth={2} fill="url(#salesGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <p className="text-center text-xs mt-3 opacity-40" style={{ color: '#53351E' }}>
        No sales data yet — chart will populate once orders are recorded
      </p>
    </div>
  );
}
