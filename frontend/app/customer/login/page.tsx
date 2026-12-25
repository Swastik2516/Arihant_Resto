'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Mail, LockKeyhole, LogIn, Loader2 } from 'lucide-react';
import { customerLogin } from '@/lib/customerApi';

export default function CustomerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) { setError('Email is required'); return; }
    if (!password) { setError('Password is required'); return; }
    setLoading(true);
    try {
      await customerLogin(email.trim(), password);
      router.push('/customer/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }, [email, password, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101418] px-4 py-6">
      <section className="w-full max-w-[420px] rounded-2xl bg-[#FAF7F0] px-6 py-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative h-16 w-16 overflow-hidden rounded-full bg-[#EAE6DC]">
            <Image src="/arihant-logo.png" alt="Hotel Arihant" fill sizes="64px" className="object-cover" priority />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#C49A45]">HOTEL ARIHANT</h1>
          <p className="text-sm text-slate-500 mt-1">Customer Login</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input id="email" type="email" autoComplete="email" value={email}
                onChange={e => setEmail(e.target.value)} disabled={loading} placeholder="you@example.com"
                className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20 disabled:opacity-60" />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input id="password" type={showPw ? 'text' : 'password'} autoComplete="current-password"
                value={password} onChange={e => setPassword(e.target.value)} disabled={loading} placeholder="Password"
                className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20 disabled:opacity-60" />
              <button type="button" onClick={() => setShowPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                aria-label={showPw ? 'Hide password' : 'Show password'}>
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="text-right">
            <Link href="/customer/forgot-password" className="text-xs text-[#C49A45] hover:underline">Forgot password?</Link>
          </div>

          {error && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600" role="alert">{error}</p>}

          <button type="submit" disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C49A45] text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 disabled:cursor-wait transition-colors">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Signing in…</> : <><LogIn className="h-4 w-4" />Sign In</>}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          No account?{' '}
          <Link href="/customer/register" className="text-[#C49A45] font-medium hover:underline">Register</Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-400">
          <Link href="/" className="hover:underline">← Back to home</Link>
        </p>
      </section>
    </main>
  );
}
