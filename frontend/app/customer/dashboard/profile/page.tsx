'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { customerMe, customerUpdateProfile, customerChangePassword, customerDeleteAccount, CustomerData } from '@/lib/customerApi';
import { UserRound, LockKeyhole, Trash2, Loader2, Eye, EyeOff, Save } from 'lucide-react';

export default function CustomerProfilePage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerData | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const [delPw, setDelPw] = useState('');
  const [delErr, setDelErr] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [showDelConfirm, setShowDelConfirm] = useState(false);

  useEffect(() => {
    customerMe().then(c => { setCustomer(c); setName(c.name); setPhone(c.phone); }).catch(() => {});
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileErr(''); setProfileMsg('');
    setSavingProfile(true);
    try {
      const updated = await customerUpdateProfile({ name: name.trim(), phone: phone.trim() });
      setCustomer(updated);
      setProfileMsg('Profile updated successfully');
    } catch (err) {
      setProfileErr(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwErr(''); setPwMsg('');
    if (newPw.length < 6) { setPwErr('New password must be at least 6 characters'); return; }
    setSavingPw(true);
    try {
      await customerChangePassword(curPw, newPw);
      setPwMsg('Password changed successfully');
      setCurPw(''); setNewPw('');
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'Change failed');
    } finally {
      setSavingPw(false);
    }
  }

  async function handleDelete() {
    setDelErr('');
    if (!delPw) { setDelErr('Password is required'); return; }
    setDeleting(true);
    try {
      await customerDeleteAccount(delPw);
      router.push('/customer/login');
    } catch (err) {
      setDelErr(err instanceof Error ? err.message : 'Delete failed');
      setDeleting(false);
    }
  }

  if (!customer) return <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-[#C49A45]" /></div>;

  return (
    <div className="max-w-lg space-y-6">
      <h1 className="text-xl font-bold text-[#101418]">My Profile</h1>

      {/* Profile info */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C49A45]/10">
            <UserRound className="h-6 w-6 text-[#C49A45]" />
          </div>
          <div>
            <p className="font-semibold text-[#101418]">{customer.name}</p>
            <p className="text-sm text-slate-500">{customer.email}</p>
          </div>
        </div>

        <form onSubmit={saveProfile} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
            <input value={name} onChange={e => setName(e.target.value)} disabled={savingProfile}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45] disabled:opacity-60" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Mobile Number</label>
            <input value={phone} onChange={e => setPhone(e.target.value)} disabled={savingProfile}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45] disabled:opacity-60" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
            <input value={customer.email} disabled
              className="h-10 w-full rounded-xl border border-slate-100 bg-slate-50 px-3 text-sm text-slate-400 cursor-not-allowed" />
          </div>
          {profileErr && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{profileErr}</p>}
          {profileMsg && <p className="text-xs text-green-600 bg-green-50 rounded-lg px-3 py-2">{profileMsg}</p>}
          <button type="submit" disabled={savingProfile}
            className="flex items-center gap-2 rounded-xl bg-[#C49A45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 transition-colors">
            {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Changes
          </button>
        </form>
      </div>

      {/* Change password */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <LockKeyhole className="h-5 w-5 text-[#C49A45]" />
          <h2 className="font-semibold text-[#101418]">Change Password</h2>
        </div>
        <form onSubmit={changePassword} className="space-y-3">
          {[
            { id: 'curpw', label: 'Current Password', val: curPw, set: setCurPw, auto: 'current-password' },
            { id: 'newpw', label: 'New Password',     val: newPw, set: setNewPw, auto: 'new-password' },
          ].map(({ id, label, val, set, auto }) => (
            <div key={id}>
              <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
              <div className="relative">
                <input id={id} type={showPw ? 'text' : 'password'} autoComplete={auto}
                  value={val} onChange={e => set(e.target.value)} disabled={savingPw}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 pr-10 text-sm outline-none focus:border-[#C49A45] disabled:opacity-60" />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ))}
          {pwErr && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{pwErr}</p>}
          {pwMsg && <p className="text-xs text-green-600 bg-green-50 rounded-lg px-3 py-2">{pwMsg}</p>}
          <button type="submit" disabled={savingPw}
            className="flex items-center gap-2 rounded-xl bg-[#101418] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e2a38] disabled:opacity-70 transition-colors">
            {savingPw ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}
            Update Password
          </button>
        </form>
      </div>

      {/* Delete account */}
      <div className="rounded-xl border border-red-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Trash2 className="h-5 w-5 text-red-500" />
          <h2 className="font-semibold text-red-600">Delete Account</h2>
        </div>
        <p className="text-xs text-slate-500 mb-3">This will permanently delete your account. Your order history will be retained for business records.</p>

        {!showDelConfirm ? (
          <button onClick={() => setShowDelConfirm(true)}
            className="rounded-xl border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors">
            Delete My Account
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-medium text-red-600">Enter your password to confirm deletion:</p>
            <input type="password" value={delPw} onChange={e => setDelPw(e.target.value)}
              placeholder="Your password" disabled={deleting}
              className="h-10 w-full rounded-xl border border-red-200 px-3 text-sm outline-none focus:border-red-400 disabled:opacity-60" />
            {delErr && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{delErr}</p>}
            <div className="flex gap-2">
              <button onClick={handleDelete} disabled={deleting}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-70 transition-colors">
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Confirm Delete
              </button>
              <button onClick={() => { setShowDelConfirm(false); setDelPw(''); setDelErr(''); }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
