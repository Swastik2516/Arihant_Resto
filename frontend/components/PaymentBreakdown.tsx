'use client';

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const METHODS = [
  { name: 'Cash',  value: 0, color: '#15803D' },
  { name: 'UPI',   value: 0, color: '#D6AE64' },
  { name: 'Card',  value: 0, color: '#53351E' },
];

export default function PaymentBreakdown() {
  const hasData = METHODS.some(m => m.value > 0);

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-2">
        <div className="w-24 h-24 rounded-full border-4 border-dashed opacity-20"
          style={{ borderColor: '#D6AE64' }} />
        <p className="text-xs opacity-40 mt-2" style={{ color: '#53351E' }}>
          No payment data yet
        </p>
      </div>
    );
  }

  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={METHODS} dataKey="value" cx="50%" cy="50%" outerRadius={60} label>
            {METHODS.map((m, i) => <Cell key={i} fill={m.color} />)}
          </Pie>
          <Tooltip formatter={(v) => `₹${v ?? 0}`} />
          <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
