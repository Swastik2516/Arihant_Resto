import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const manager = await getSession();
  if (!manager) redirect('/login');

  return (
    <div className="dashboard-shell flex h-dvh min-h-screen overflow-hidden bg-brand-cream text-brand-ink">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Topbar managerName={manager.name} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 xl:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
