interface SectionCardProps {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}

export default function SectionCard({ title, children, action }: SectionCardProps) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div
        className="flex items-center justify-between border-b border-slate-200 px-5 py-4"
      >
        <h3 className="text-sm font-semibold text-brand-ink">{title}</h3>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}
