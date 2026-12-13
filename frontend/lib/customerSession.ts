import { cookies } from 'next/headers';
import { CustomerData } from './customerApi';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

export async function getCustomerSession(): Promise<CustomerData | null> {
  const cookieStore = await cookies();
  const memberCookie = cookieStore.get('member_token');
  if (!memberCookie) return null;

  try {
    const res = await fetch(`${API}/api/public/auth/me`, {
      cache: 'no-store',
      headers: {
        Cookie: `member_token=${memberCookie.value}`,
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    if (!res.ok) return null;
    const data = await res.json() as { data: CustomerData };
    return data.data;
  } catch {
    return null;
  }
}
