'use client';

import Link from 'next/link';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LockKeyhole, Eye, EyeOff, Loader2 } from 'lucide-react';
import { customerResetPassword } from '@/lib/customerApi';

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { setToken(params.get('token') ?? ''); }, [params]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!token) { setError('Invalid reset link'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }
    setLoading(true);
    try {
      await customerResetPassword(token, password);
      router.push('/customer/login?reset=1');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="w-full max-w-[400px] rounded-2xl bg-[#FAF7F0] px-6 py-8 shadow-2xl">
      <h1 className="text-xl font-bold text-[#101418] mb-1">Reset Password</h1>
      <p className="text-sm text-slate-500 mb-6">Enter your new password below.</p>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {[
          { id: 'pw', label: 'New Password', val: password, set: setPassword },
          { id: 'cpw', label: 'Confirm Password', val: confirm, set: setConfirm },
        ].map(({ id, label, val, set }) => (
          <div key={id}>
            <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input id={id} type={showPw ? 'text' : 'password'} value={val}
                onChange={e => set(e.target.value)} disabled={loading} placeholder={label}
                className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20 disabled:opacity-60" />
              <button type="button" onClick={() => setShowPw(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        ))}

        {error && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={loading}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C49A45] text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 transition-colors">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Resetting…</> : 'Reset Password'}
        </button>
      </form>

      <Link href="/customer/login" className="mt-5 block text-center text-sm text-slate-500 hover:text-[#C49A45]">
        Back to login
      </Link>
    </section>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101418] px-4">
      <Suspense fallback={<div className="text-white text-sm">Loading…</div>}>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
