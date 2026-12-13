import { redirect } from 'next/navigation';
import { getCustomerSession } from '@/lib/customerSession';
import CustomerNav from '@/components/customer/CustomerNav';

export const dynamic = 'force-dynamic';

export default async function CustomerDashboardLayout({ children }: { children: React.ReactNode }) {
  const customer = await getCustomerSession();
  if (!customer) redirect('/customer/login');

  return (
    <div className="min-h-screen bg-[#FAF7F0]">
      <CustomerNav customerName={customer.name} />
      <main className="max-w-5xl mx-auto px-4 py-6 pb-24 sm:pb-6">
        {children}
      </main>
    </div>
  );
}
