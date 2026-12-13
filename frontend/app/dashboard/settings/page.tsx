'use client';

import { useEffect, useState } from 'react';
import { apiGet, apiPut, apiPost } from '@/lib/api';
import { Loader2, Save, LockKeyhole } from 'lucide-react';

interface Settings {
  restaurantName: string; tagline?: string; address?: string;
  phone1?: string; phone2?: string; email?: string;
  gstStatus: string; gstin?: string; gstRatePercent: number; taxMode: string;
  parcelChargeEnabled: boolean; parcelChargePerItem: number;
  upiId?: string; upiMerchantName?: string;
  invoicePrefix: string; invoiceFooter: string;
  sections: string[]; paperSize: string;
  // Online ordering
  onlineOrderingEnabled: boolean;
  deliveryEnabled: boolean; takeawayEnabled: boolean; dineInOnlineEnabled: boolean;
  deliveryChargePaise: number; freeDeliveryAbovePaise: number; minimumOrderPaise: number;
  paymentMethodCOD: boolean; paymentMethodPayAtRestaurant: boolean; paymentMethodUPIOnDelivery: boolean;
}

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');

  useEffect(() => {
    apiGet<Settings>('/api/settings').then(setS).catch(e => setMessage(e instanceof Error ? e.message : 'Unable to load'));
  }, []);

  async function save() {
    if (!s) return;
    setSaving(true); setMessage('');
    try { await apiPut('/api/settings', s); setMessage('Settings saved successfully'); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Save failed'); }
    finally { setSaving(false); }
  }

  async function changePassword() {
    setPwMsg(''); setPwSaving(true);
    try {
      await apiPost('/api/auth/change-password', password);
      setPassword({ currentPassword: '', newPassword: '' });
      setPwMsg('Password changed successfully');
    } catch (e) { setPwMsg(e instanceof Error ? e.message : 'Change failed'); }
    finally { setPwSaving(false); }
  }

  if (!s) return <div className="p-8 text-center text-sm text-slate-400">{message || 'Loading settings…'}</div>;

  const field = (key: keyof Settings, label: string, type = 'text') => (
    <label key={key} className="flex flex-col gap-1 text-xs font-medium text-slate-600">
      {label}
      <input type={type} value={(s[key] as string) ?? ''}
        onChange={e => setS({ ...s, [key]: e.target.value })}
        className="h-10 rounded-xl border border-slate-200 px-3 text-sm font-normal outline-none focus:border-[#C49A45]" />
    </label>
  );

  const toggle = (key: keyof Settings, label: string) => (
    <label key={key} className="flex items-center gap-3 cursor-pointer">
      <div className={`relative h-6 w-11 rounded-full transition-colors ${s[key] ? 'bg-[#C49A45]' : 'bg-slate-200'}`}
        onClick={() => setS({ ...s, [key]: !s[key] })}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${s[key] ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </div>
      <span className="text-sm text-slate-700">{label}</span>
    </label>
  );

  const paise = (key: keyof Settings, label: string) => (
    <label key={key} className="flex flex-col gap-1 text-xs font-medium text-slate-600">
      {label}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">₹</span>
        <input type="number" min="0" value={Math.round((s[key] as number) / 100)}
          onChange={e => setS({ ...s, [key]: Math.round(Number(e.target.value) * 100) })}
          className="h-10 w-full rounded-xl border border-slate-200 pl-7 pr-3 text-sm font-normal outline-none focus:border-[#C49A45]" />
      </div>
    </label>
  );

  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-xl font-bold text-[#53351E]">Settings</h1>

      {message && (
        <div className={`rounded-xl border px-4 py-3 text-sm ${message.includes('success') ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-600'}`}>
          {message}
        </div>
      )}

      {/* Restaurant info */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-[#101418] mb-4">Restaurant Information</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {field('restaurantName', 'Restaurant Name')}
          {field('tagline', 'Tagline')}
          {field('address', 'Address')}
          {field('phone1', 'Primary Phone', 'tel')}
          {field('phone2', 'Secondary Phone', 'tel')}
          {field('email', 'Email', 'email')}
        </div>
      </div>

      {/* Online ordering */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-[#101418] mb-4">Online Ordering & Delivery</h2>
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {toggle('onlineOrderingEnabled', 'Enable online ordering')}
            {toggle('deliveryEnabled', 'Enable home delivery')}
            {toggle('takeawayEnabled', 'Enable takeaway')}
            {toggle('dineInOnlineEnabled', 'Enable dine-in via online')}
          </div>
          <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            {paise('deliveryChargePaise', 'Delivery Charge')}
            {paise('freeDeliveryAbovePaise', 'Free Delivery Above (0 = never free)')}
            {paise('minimumOrderPaise', 'Minimum Order Amount')}
          </div>
          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-3">PAYMENT METHODS</p>
            <div className="grid sm:grid-cols-3 gap-4">
              {toggle('paymentMethodCOD', 'Cash on Delivery')}
              {toggle('paymentMethodPayAtRestaurant', 'Pay at Restaurant')}
              {toggle('paymentMethodUPIOnDelivery', 'UPI on Delivery')}
            </div>
          </div>
        </div>
      </div>

      {/* Tax & billing */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-[#101418] mb-4">Tax & Billing</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            GST Status
            <select value={s.gstStatus} onChange={e => setS({ ...s, gstStatus: e.target.value })}
              className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45] bg-white">
              <option>UNCONFIRMED</option><option>REGISTERED</option><option>NOT_REGISTERED</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            GST Rate %
            <input type="number" value={s.gstRatePercent} onChange={e => setS({ ...s, gstRatePercent: Number(e.target.value) })}
              className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45]" />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Tax Mode
            <select value={s.taxMode} onChange={e => setS({ ...s, taxMode: e.target.value })}
              className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45] bg-white">
              <option>INCLUSIVE</option><option>EXCLUSIVE</option>
            </select>
          </label>
          {field('gstin', 'GSTIN')}
          {field('invoicePrefix', 'Invoice Prefix')}
          {field('invoiceFooter', 'Invoice Footer')}
          {field('upiId', 'UPI ID')}
          {field('upiMerchantName', 'UPI Merchant Name')}
          <label className="flex items-center gap-3 cursor-pointer sm:col-span-2">
            <input type="checkbox" checked={s.parcelChargeEnabled}
              onChange={e => setS({ ...s, parcelChargeEnabled: e.target.checked })} />
            <span className="text-sm text-slate-700">Enable parcel charge per dish</span>
          </label>
        </div>
      </div>

      <button onClick={save} disabled={saving}
        className="flex items-center gap-2 rounded-xl bg-[#C49A45] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 transition-colors">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Save Settings
      </button>

      {/* Change password */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <LockKeyhole className="h-5 w-5 text-[#C49A45]" />
          <h2 className="font-semibold text-[#101418]">Change Password</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            Current Password
            <input type="password" value={password.currentPassword}
              onChange={e => setPassword({ ...password, currentPassword: e.target.value })}
              className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45]" />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
            New Password
            <input type="password" value={password.newPassword}
              onChange={e => setPassword({ ...password, newPassword: e.target.value })}
              className="h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45]" />
          </label>
        </div>
        {pwMsg && (
          <p className={`mt-3 rounded-lg px-3 py-2 text-sm ${pwMsg.includes('success') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{pwMsg}</p>
        )}
        <button onClick={changePassword} disabled={pwSaving}
          className="mt-4 flex items-center gap-2 rounded-xl bg-[#101418] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e2a38] disabled:opacity-70 transition-colors">
          {pwSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}
          Change Password
        </button>
      </div>
    </div>
  );
}
