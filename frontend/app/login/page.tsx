'use client';

import Image from 'next/image';
import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LockKeyhole, LogIn, UserRound, Loader2 } from 'lucide-react';
import { apiLogin } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim()) { setError('Username is required'); return; }
    if (!password) { setError('Password is required'); return; }

    setLoading(true);
    try {
      await apiLogin(username.trim(), password);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }, [username, password, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-ink px-4 py-4 sm:px-6">
      <section className="w-full max-w-[425px] rounded-[20px] bg-brand-cream px-6 py-7 shadow-[0_24px_70px_rgba(0,0,0,0.35)] sm:px-8 sm:py-8">
        <div className="flex flex-col items-center text-center">
          <div className="relative h-[76px] w-[76px] overflow-hidden rounded-full bg-[#EAE6DC]">
            <Image src="/arihant-logo.png" alt="Arihant Resto golden lotus" fill sizes="76px" className="object-cover" priority />
          </div>
          <h1 className="mt-4 text-[28px] font-medium tracking-wide text-brand-gold sm:text-[30px]">ARIHANT RESTO</h1>
          <p className="mt-1 text-[15px] text-brand-muted">Restaurant Management System</p>
        </div>

        <div className="my-6 border-t border-[#DEDAD1]" />

        <h2 className="mb-5 text-center text-2xl font-semibold text-brand-ink">Staff Login</h2>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="username" className="mb-2 block text-sm font-medium text-slate-700">Username</label>
            <div className="relative">
              <UserRound aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" />
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                disabled={loading}
                placeholder="Enter username"
                className="h-16 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-base text-brand-ink outline-none transition focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/20 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Password</label>
            <div className="relative">
              <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" />
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                disabled={loading}
                placeholder="Enter password"
                className="h-16 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-base text-brand-ink outline-none transition focus:border-brand-gold focus:ring-2 focus:ring-brand-gold/20 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword(value => !value)}
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-ink"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-brand-error" role="alert">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="flex h-16 w-full items-center justify-center gap-2 rounded-xl bg-brand-gold text-base font-semibold text-white transition-colors hover:bg-[#805A19] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-gold/30 disabled:cursor-wait disabled:opacity-70"
          >
            {loading ? <><Loader2 className="h-5 w-5 animate-spin" />Signing in…</> : <><LogIn className="h-5 w-5" />Sign In</>}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-600">Secure staff access · <a href="/" className="text-brand-gold hover:underline">← Home</a></p>
      </section>
    </main>
  );
}
