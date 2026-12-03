import { cookies } from 'next/headers';
import { ManagerData } from './api';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

export async function getSession(): Promise<ManagerData | null> {
  const cookieStore = await cookies();
  const authCookie = cookieStore.get('auth_token');
  if (!authCookie) return null;

  try {
    const res = await fetch(`${API}/api/auth/me`, {
      cache: 'no-store',
      headers: {
        Cookie: `auth_token=${authCookie.value}`,
        'X-Requested-With': 'XMLHttpRequest',
      },
    });
    if (!res.ok) return null;
    const data = await res.json() as { manager: ManagerData };
    return data.manager;
  } catch {
    return null;
  }
}
