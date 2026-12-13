'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Mail, Loader2, ArrowLeft } from 'lucide-react';
import { customerForgotPassword } from '@/lib/customerApi';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setMessage('');
    if (!email.trim()) { setError('Email is required'); return; }
    setLoading(true);
    try {
      const res = await customerForgotPassword(email.trim());
      setMessage(res.message);
      if (res.resetToken) setDevToken(res.resetToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101418] px-4">
      <section className="w-full max-w-[400px] rounded-2xl bg-[#FAF7F0] px-6 py-8 shadow-2xl">
        <h1 className="text-xl font-bold text-[#101418] mb-1">Forgot Password</h1>
        <p className="text-sm text-slate-500 mb-6">Enter your email to receive a reset link.</p>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              disabled={loading} placeholder="your@email.com"
              className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20 disabled:opacity-60" />
          </div>

          {error && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600">{error}</p>}
          {message && (
            <div className="rounded-lg bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">
              <p>{message}</p>
              {devToken && (
                <p className="mt-2 text-xs text-slate-500 break-all">
                  Dev token: <Link href={`/customer/reset-password?token=${devToken}`} className="text-[#C49A45] underline">{devToken.slice(0, 20)}…</Link>
                </p>
              )}
            </div>
          )}

          <button type="submit" disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C49A45] text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 transition-colors">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Sending…</> : 'Send Reset Link'}
          </button>
        </form>

        <Link href="/customer/login" className="mt-5 flex items-center gap-1 text-sm text-slate-500 hover:text-[#C49A45]">
          <ArrowLeft className="h-4 w-4" /> Back to login
        </Link>
      </section>
    </main>
  );
}
