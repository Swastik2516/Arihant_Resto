'use client';

import { useEffect, useState } from 'react';
import {
  Loader2, Store, Globe, CreditCard, UserRound,
  LockKeyhole, Save, Trash2, Eye, EyeOff,
} from 'lucide-react';
import { apiGet, apiPut, apiPost } from '@/lib/api';
import PrinterSetup from '@/components/printing/PrinterSetup';


interface Settings {
  restaurantName: string; tagline: string; address: string;
  phone1: string; phone2: string; email: string;
  gstStatus: string; gstin: string; gstRatePercent: number; taxMode: string;
  parcelChargeEnabled: boolean; parcelChargePerItem: number;
  upiId: string; upiMerchantName: string;
  invoicePrefix: string; invoiceFooter: string;
  onlineOrderingEnabled: boolean; deliveryEnabled: boolean;
  takeawayEnabled: boolean; dineInOnlineEnabled: boolean;
  deliveryChargePaise: number; freeDeliveryAbovePaise: number;
  minimumOrderPaise: number;
  paymentMethodCOD: boolean; paymentMethodPayAtRestaurant: boolean; paymentMethodUPIOnDelivery: boolean;
  restaurantLatitude: number; restaurantLongitude: number;
  deliveryPricingModel: string;
  deliveryBaseChargePaise: number; deliveryBaseKm: number;
  deliveryPerKmChargePaise: number; deliveryMaxDistanceKm: number;
  freeDeliveryEnabled: boolean; freeDeliveryMaxDistanceKm: number;
}

interface ManagerData { _id: string; name: string; username: string; email?: string }

const inp = 'h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45] focus:ring-2 focus:ring-[#C49A45]/20';
const toggle = (checked: boolean, onChange: () => void, label: string) => (
  <label className="flex items-center gap-3 cursor-pointer select-none">
    <button type="button" onClick={onChange}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${checked ? 'bg-[#C49A45]' : 'bg-slate-200'}`}>
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
    <span className="text-sm text-slate-700">{label}</span>
  </label>
);

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [manager, setManager] = useState<ManagerData | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  // Manager profile
  const [mName, setMName] = useState('');
  const [mUsername, setMUsername] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mProfileMsg, setMProfileMsg] = useState('');
  const [mProfileErr, setMProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  // Delete account
  const [delPw, setDelPw] = useState('');
  const [delErr, setDelErr] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [showDelConfirm, setShowDelConfirm] = useState(false);

  useEffect(() => {
    apiGet<Settings>('/api/settings').then(d => setS(d)).catch(e => setErr(e instanceof Error ? e.message : 'Load failed'));
    apiGet<{ manager: ManagerData }>('/api/auth/me').then(d => {
      setManager(d.manager);
      setMName(d.manager.name);
      setMUsername(d.manager.username);
      setMEmail(d.manager.email ?? '');
    }).catch(() => {});
  }, []);

  async function saveSettings() {
    if (!s) return;
    setMsg(''); setErr(''); setSaving(true);
    try {
      await apiPut('/api/settings', s);
      setMsg('Settings saved successfully');
    } catch (e) { setErr(e instanceof Error ? e.message : 'Save failed'); }
    finally { setSaving(false); }
  }

  async function saveProfile() {
    setMProfileMsg(''); setMProfileErr(''); setSavingProfile(true);
    try {
      const res = await apiPut<{ manager: ManagerData }>('/api/auth/profile', {
        name: mName.trim(), username: mUsername.trim(), email: mEmail.trim() || undefined,
      });
      setManager(res.manager);
      setMProfileMsg('Profile updated');
    } catch (e) { setMProfileErr(e instanceof Error ? e.message : 'Update failed'); }
    finally { setSavingProfile(false); }
  }

  async function changePassword() {
    setPwMsg(''); setPwErr(''); setSavingPw(true);
    try {
      await apiPost('/api/auth/change-password', { currentPassword: curPw, newPassword: newPw });
      setPwMsg('Password changed successfully');
      setCurPw(''); setNewPw('');
    } catch (e) { setPwErr(e instanceof Error ? e.message : 'Change failed'); }
    finally { setSavingPw(false); }
  }

  async function deleteAccount() {
    setDelErr(''); setDeleting(true);
    try {
      await fetch('/api/auth/account', {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ password: delPw }),
      });
      window.location.href = '/login';
    } catch (e) { setDelErr(e instanceof Error ? e.message : 'Delete failed'); setDeleting(false); }
  }

  if (!s) return (
    <div className="flex justify-center py-16">
      {err ? <p className="text-red-600 text-sm">{err}</p> : <Loader2 className="h-6 w-6 animate-spin text-[#C49A45]" />}
    </div>
  );

  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setS(prev => prev ? { ...prev, [k]: e.target.value } : prev);
  const setNum = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setS(prev => prev ? { ...prev, [k]: Number(e.target.value) } : prev);
  const setBool = (k: keyof Settings) => () =>
    setS(prev => prev ? { ...prev, [k]: !prev[k as keyof Settings] } : prev);

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-xl font-bold text-[#53351E]">Settings</h1>

      {msg && <p className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">{msg}</p>}
      {err && <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">{err}</p>}

      {/* Restaurant Info */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Store className="h-5 w-5 text-[#C49A45]" />
          <h2 className="font-semibold text-[#101418]">Restaurant Information</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {([
            ['restaurantName', 'Restaurant Name'],
            ['tagline', 'Tagline'],
            ['address', 'Address'],
            ['phone1', 'Primary Phone'],
            ['phone2', 'Secondary Phone'],
            ['email', 'Email'],
            ['upiId', 'UPI ID'],
            ['upiMerchantName', 'UPI Merchant Name'],
            ['invoicePrefix', 'Invoice Prefix'],
            ['invoiceFooter', 'Invoice Footer'],
          ] as [keyof Settings, string][]).map(([k, label]) => (
            <div key={k}>
              <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
              <input value={String(s[k] ?? '')} onChange={set(k)} className={inp} />
            </div>
          ))}
        </div>
      </section>

      {/* GST & Tax */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <h2 className="font-semibold text-[#101418]">GST & Tax</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">GST Status</label>
            <select value={s.gstStatus} onChange={set('gstStatus')} className={inp}>
              <option>UNCONFIRMED</option><option>REGISTERED</option><option>NOT_REGISTERED</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">GSTIN</label>
            <input value={s.gstin} onChange={set('gstin')} className={inp} placeholder="15-char GSTIN" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">GST Rate %</label>
            <input type="number" value={s.gstRatePercent} onChange={setNum('gstRatePercent')} min={0} max={28} className={inp} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tax Mode</label>
            <select value={s.taxMode} onChange={set('taxMode')} className={inp}>
              <option>INCLUSIVE</option><option>EXCLUSIVE</option>
            </select>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {toggle(s.parcelChargeEnabled, setBool('parcelChargeEnabled'), 'Enable parcel charge per item')}
          {s.parcelChargeEnabled && (
            <input type="number" value={s.parcelChargePerItem} onChange={setNum('parcelChargePerItem')}
              placeholder="Paise per item" className="h-9 w-36 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45]" />
          )}
        </div>
      </section>

      {/* Online Ordering */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Globe className="h-5 w-5 text-[#C49A45]" />
          <h2 className="font-semibold text-[#101418]">Online Ordering</h2>
        </div>
        <div className="space-y-3">
          {toggle(s.onlineOrderingEnabled, setBool('onlineOrderingEnabled'), 'Enable online ordering')}
          {toggle(s.deliveryEnabled, setBool('deliveryEnabled'), 'Enable home delivery')}
          {toggle(s.takeawayEnabled, setBool('takeawayEnabled'), 'Enable takeaway')}
          {toggle(s.dineInOnlineEnabled, setBool('dineInOnlineEnabled'), 'Enable dine-in via online')}
        </div>
        <div className="grid sm:grid-cols-3 gap-3 pt-2">
          {([
            ['deliveryChargePaise', 'Delivery Charge (paise)'],
            ['freeDeliveryAbovePaise', 'Free Delivery Above (paise, 0=never)'],
            ['minimumOrderPaise', 'Minimum Order (paise)'],
          ] as [keyof Settings, string][]).map(([k, label]) => (
            <div key={k}>
              <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
              <input type="number" value={Number(s[k])} onChange={setNum(k)} min={0} className={inp} />
            </div>
          ))}
        </div>
      </section>

      {/* Payment Methods */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <CreditCard className="h-5 w-5 text-[#C49A45]" />
          <h2 className="font-semibold text-[#101418]">Online Payment Methods</h2>
        </div>
        {toggle(s.paymentMethodCOD, setBool('paymentMethodCOD'), 'Cash on Delivery')}
        {toggle(s.paymentMethodPayAtRestaurant, setBool('paymentMethodPayAtRestaurant'), 'Pay at Restaurant')}
        {toggle(s.paymentMethodUPIOnDelivery, setBool('paymentMethodUPIOnDelivery'), 'UPI on Delivery')}
      </section>

      {/* Delivery Pricing */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Globe className="h-5 w-5 text-[#C49A45]" />
          <h2 className="font-semibold text-[#101418]">Delivery Pricing</h2>
        </div>
        <p className="text-xs text-slate-500">Restaurant location is used to calculate driving distance to customer. Hotel Arihant Raibag coordinates are pre-set.</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Restaurant Latitude</label>
            <input type="number" step="0.0001" value={s.restaurantLatitude} onChange={setNum('restaurantLatitude')} className={inp} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Restaurant Longitude</label>
            <input type="number" step="0.0001" value={s.restaurantLongitude} onChange={setNum('restaurantLongitude')} className={inp} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Pricing Model</label>
            <select value={s.deliveryPricingModel} onChange={set('deliveryPricingModel')} className={inp}>
              <option value="SLAB">Slab (distance ranges)</option>
              <option value="PER_KM">Per KM</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Max Delivery Distance (km)</label>
            <input type="number" value={s.deliveryMaxDistanceKm} onChange={setNum('deliveryMaxDistanceKm')} min={1} className={inp} />
          </div>
          {s.deliveryPricingModel === 'PER_KM' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Base Charge (paise)</label>
                <input type="number" value={s.deliveryBaseChargePaise} onChange={setNum('deliveryBaseChargePaise')} min={0} className={inp} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Base KM (included in base charge)</label>
                <input type="number" value={s.deliveryBaseKm} onChange={setNum('deliveryBaseKm')} min={0} className={inp} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Per KM Charge (paise)</label>
                <input type="number" value={s.deliveryPerKmChargePaise} onChange={setNum('deliveryPerKmChargePaise')} min={0} className={inp} />
              </div>
            </>
          )}
        </div>
        <div className="space-y-2">
          {toggle(s.freeDeliveryEnabled, setBool('freeDeliveryEnabled'), 'Enable free delivery within distance')}
          {s.freeDeliveryEnabled && (
            <div className="grid sm:grid-cols-2 gap-3 pl-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Free Delivery Max Distance (km)</label>
                <input type="number" value={s.freeDeliveryMaxDistanceKm} onChange={setNum('freeDeliveryMaxDistanceKm')} min={0} className={inp} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Printer Setup */}
      <PrinterSetup />

      <button onClick={saveSettings} disabled={saving}
        className="flex items-center gap-2 rounded-xl bg-[#C49A45] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 transition-colors">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Save All Settings
      </button>

      {/* Manager Account */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <UserRound className="h-5 w-5 text-[#C49A45]" />
          <h2 className="font-semibold text-[#101418]">Manager Account</h2>
          {manager && <span className="text-xs text-slate-400">({manager.username})</span>}
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {[
            { label: 'Full Name', val: mName, set: setMName },
            { label: 'Username', val: mUsername, set: setMUsername },
            { label: 'Email (optional)', val: mEmail, set: setMEmail },
          ].map(({ label, val, set: setFn }) => (
            <div key={label}>
              <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
              <input value={val} onChange={e => setFn(e.target.value)} className={inp} />
            </div>
          ))}
        </div>
        {mProfileErr && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{mProfileErr}</p>}
        {mProfileMsg && <p className="text-xs text-green-600 bg-green-50 rounded-lg px-3 py-2">{mProfileMsg}</p>}
        <button onClick={saveProfile} disabled={savingProfile}
          className="flex items-center gap-2 rounded-xl bg-[#101418] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e2a38] disabled:opacity-70 transition-colors">
          {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Update Profile
        </button>
      </section>

      {/* Change Password */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <LockKeyhole className="h-5 w-5 text-[#C49A45]" />
          <h2 className="font-semibold text-[#101418]">Change Password</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { id: 'cpw', label: 'Current Password', val: curPw, set: setCurPw, auto: 'current-password' },
            { id: 'npw', label: 'New Password',     val: newPw, set: setNewPw, auto: 'new-password' },
          ].map(({ id, label, val, set: setFn, auto }) => (
            <div key={id}>
              <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} autoComplete={auto}
                  value={val} onChange={e => setFn(e.target.value)} className={`${inp} pr-10`} />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>
        {pwErr && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{pwErr}</p>}
        {pwMsg && <p className="text-xs text-green-600 bg-green-50 rounded-lg px-3 py-2">{pwMsg}</p>}
        <button onClick={changePassword} disabled={savingPw}
          className="flex items-center gap-2 rounded-xl bg-[#956B20] px-4 py-2 text-sm font-semibold text-white hover:bg-[#7a5519] disabled:opacity-70 transition-colors">
          {savingPw ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}
          Change Password
        </button>
      </section>

      {/* Delete Manager Account */}
      <section className="rounded-xl border border-red-200 bg-white p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Trash2 className="h-5 w-5 text-red-500" />
          <h2 className="font-semibold text-red-600">Delete Manager Account</h2>
        </div>
        <p className="text-xs text-slate-500">
          Permanently deletes the manager account and revokes all active sessions.
          All restaurant data (orders, bills, menu) is preserved.
          A new account can only be created via the secure CLI tool.
        </p>
        {!showDelConfirm ? (
          <button onClick={() => setShowDelConfirm(true)}
            className="rounded-xl border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors">
            Delete Manager Account
          </button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-medium text-red-600">Enter your password to confirm:</p>
            <input type="password" value={delPw} onChange={e => setDelPw(e.target.value)}
              placeholder="Your current password" disabled={deleting}
              className="h-10 w-full max-w-xs rounded-xl border border-red-200 px-3 text-sm outline-none focus:border-red-400 disabled:opacity-60" />
            {delErr && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{delErr}</p>}
            <div className="flex gap-2">
              <button onClick={deleteAccount} disabled={deleting}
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
      </section>
    </div>
  );
}
