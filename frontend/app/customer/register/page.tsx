'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Mail, LockKeyhole, UserRound, Phone, UserPlus, Loader2 } from 'lucide-react';
import { customerRegister } from '@/lib/customerApi';

export default function CustomerRegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [showCpw, setShowCpw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) { setError('Full name is required'); return; }
    if (!form.email.trim()) { setError('Email is required'); return; }
    if (!form.phone.trim()) { setError('Mobile number is required'); return; }
    if (form.password.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return; }

    setLoading(true);
    try {
      await customerRegister(form);
      router.push('/customer/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }, [form, router]);

  const fields = [
    { id: 'name',  label: 'Full Name',     type: 'text',  icon: UserRound, key: 'name'  as const, autoComplete: 'name' },
    { id: 'email', label: 'Email Address', type: 'email', icon: Mail,      key: 'email' as const, autoComplete: 'email' },
    { id: 'phone', label: 'Mobile Number', type: 'tel',   icon: Phone,     key: 'phone' as const, autoComplete: 'tel' },
  ];

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#101418] px-4 py-6">
      <section className="w-full max-w-[420px] rounded-2xl bg-[#FAF7F0] px-6 py-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative h-16 w-16 overflow-hidden rounded-full bg-[#EAE6DC]">
            <Image src="/arihant-logo.png" alt="Arihant Resto" fill sizes="64px" className="object-cover" priority />
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#C49A45]">ARIHANT RESTO</h1>
          <p className="text-sm text-slate-500 mt-1">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          {fields.map(({ id, label, type, icon: Icon, key, autoComplete }) => (
            <div key={id}>
              <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
              <div className="relative">
                <Icon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input id={id} type={type} autoComplete={autoComplete} value={form[key]}
                  onChange={set(key)} disabled={loading} placeholder={label}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20 disabled:opacity-60" />
              </div>
            </div>
          ))}

          {[
            { id: 'password', label: 'Password', key: 'password' as const, show: showPw, toggle: () => setShowPw(v => !v), autoComplete: 'new-password' },
            { id: 'confirmPassword', label: 'Confirm Password', key: 'confirmPassword' as const, show: showCpw, toggle: () => setShowCpw(v => !v), autoComplete: 'new-password' },
          ].map(({ id, label, key, show, toggle, autoComplete }) => (
            <div key={id}>
              <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input id={id} type={show ? 'text' : 'password'} autoComplete={autoComplete}
                  value={form[key]} onChange={set(key)} disabled={loading} placeholder={label}
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-12 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20 disabled:opacity-60" />
                <button type="button" onClick={toggle}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                  aria-label={show ? 'Hide' : 'Show'}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ))}

          {error && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600" role="alert">{error}</p>}

          <button type="submit" disabled={loading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C49A45] text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 disabled:cursor-wait transition-colors mt-2">
            {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Creating account…</> : <><UserPlus className="h-4 w-4" />Create Account</>}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link href="/customer/login" className="text-[#C49A45] font-medium hover:underline">Sign in</Link>
        </p>
        <p className="mt-2 text-center text-xs text-slate-400">
          <Link href="/" className="hover:underline">← Back to home</Link>
        </p>
      </section>
    </main>
  );
}
