import { LucideIcon, Wrench } from 'lucide-react';

interface PlaceholderPageProps {
  title: string;
  description: string;
  icon?: LucideIcon;
}

export default function PlaceholderPage({ title, description, icon: Icon = Wrench }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
      <div className="p-5 rounded-full" style={{ backgroundColor: '#FFF8EB' }}>
        <Icon className="w-10 h-10" style={{ color: '#D6AE64' }} />
      </div>
      <h1 className="text-2xl font-bold" style={{ color: '#53351E' }}>{title}</h1>
      <p className="text-sm max-w-sm" style={{ color: '#53351E', opacity: 0.6 }}>{description}</p>
      <span
        className="text-xs px-3 py-1 rounded-full font-medium"
        style={{ backgroundColor: '#FFF8EB', color: '#D6AE64', border: '1px solid #D6AE64' }}
      >
        Coming Soon
      </span>
    </div>
  );
}
