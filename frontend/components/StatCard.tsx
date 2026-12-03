import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  accent?: string;
}

export default function StatCard({ label, value, icon: Icon, accent = '#D6AE64' }: StatCardProps) {
  return (
    <div
      className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="shrink-0 rounded-lg bg-[#C49A45]/10 p-2.5">
        <Icon className="w-5 h-5" style={{ color: accent }} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-brand-muted">{label}</p>
        <p className="mt-1 text-xl font-bold text-brand-ink">{value}</p>
      </div>
    </div>
  );
}
