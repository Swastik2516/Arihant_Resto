import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  message: string;
}

export default function EmptyState({ icon: Icon, message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-10 gap-3">
      <Icon className="w-8 h-8 opacity-20" style={{ color: '#53351E' }} />
      <p className="text-sm opacity-40" style={{ color: '#53351E' }}>{message}</p>
    </div>
  );
}
