'use client';

import { useState, useEffect } from 'react';
import { getAddresses, saveAddress, updateAddress, deleteAddress, DeliveryAddress } from '@/lib/customerApi';
import { Plus, MapPin, Navigation, Trash2, Star, Loader2, X, Edit2 } from 'lucide-react';

const FIELDS = [
  { k: 'recipientName',         label: 'Recipient Name',        required: true },
  { k: 'contactNumber',         label: 'Contact Number',        required: true },
  { k: 'flatHouseNo',           label: 'Flat / House No',       required: true },
  { k: 'streetArea',            label: 'Street / Area',         required: true },
  { k: 'landmark',              label: 'Landmark',              required: false },
  { k: 'villageCity',           label: 'Village / City',        required: true },
  { k: 'district',              label: 'District',              required: true },
  { k: 'state',                 label: 'State',                 required: true },
  { k: 'pinCode',               label: 'PIN Code',              required: true },
  { k: 'additionalInstructions',label: 'Delivery Instructions', required: false },
] as const;

type FormKey = typeof FIELDS[number]['k'];
type FormState = Record<FormKey, string> & { label: string; googleMapsLink: string; latitude: string; longitude: string; isDefault: boolean };

const emptyForm = (): FormState => ({
  label: '', recipientName: '', contactNumber: '', flatHouseNo: '', streetArea: '',
  landmark: '', villageCity: '', district: '', state: '', pinCode: '',
  additionalInstructions: '', googleMapsLink: '', latitude: '', longitude: '', isDefault: false,
});

export default function CustomerAddressesPage() {
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState('');
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    try { setAddresses(await getAddresses()); } catch { /* ignore */ }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openAdd() { setForm(emptyForm()); setEditId(''); setError(''); setShowForm(true); }

  function openEdit(a: DeliveryAddress) {
    setForm({
      label: a.label ?? '', recipientName: a.recipientName, contactNumber: a.contactNumber,
      flatHouseNo: a.flatHouseNo, streetArea: a.streetArea, landmark: a.landmark ?? '',
      villageCity: a.villageCity, district: a.district, state: a.state, pinCode: a.pinCode,
      additionalInstructions: a.additionalInstructions ?? '',
      googleMapsLink: a.googleMapsLink ?? '',
      latitude: a.latitude ? String(a.latitude) : '',
      longitude: a.longitude ? String(a.longitude) : '',
      isDefault: a.isDefault,
    });
    setEditId(a._id); setError(''); setShowForm(true);
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) { alert('Geolocation not supported'); return; }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setForm(f => ({ ...f, latitude: lat, longitude: lng, googleMapsLink: `https://www.google.com/maps?q=${lat},${lng}` }));
        setLocLoading(false);
      },
      () => { alert('Location permission denied.'); setLocLoading(false); }
    );
  }

  async function handleSave() {
    setError('');
    const required = FIELDS.filter(f => f.required);
    for (const f of required) {
      if (!form[f.k].trim()) { setError(`${f.label} is required`); return; }
    }
    setSaving(true);
    try {
      const payload = {
        label: form.label || undefined,
        recipientName: form.recipientName, contactNumber: form.contactNumber,
        flatHouseNo: form.flatHouseNo, streetArea: form.streetArea,
        landmark: form.landmark || undefined, villageCity: form.villageCity,
        district: form.district, state: form.state, pinCode: form.pinCode,
        additionalInstructions: form.additionalInstructions || undefined,
        googleMapsLink: form.googleMapsLink || undefined,
        latitude: form.latitude ? parseFloat(form.latitude) : undefined,
        longitude: form.longitude ? parseFloat(form.longitude) : undefined,
        isDefault: form.isDefault,
      };
      if (editId) await updateAddress(editId, payload);
      else await saveAddress(payload as Parameters<typeof saveAddress>[0]);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this address?')) return;
    try { await deleteAddress(id); await load(); } catch { /* ignore */ }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-[#101418]">Saved Addresses</h1>
        <button onClick={openAdd}
          className="flex items-center gap-2 rounded-xl bg-[#C49A45] px-4 py-2 text-sm font-semibold text-white hover:bg-[#a07a2e] transition-colors">
          <Plus className="h-4 w-4" /> Add Address
        </button>
      </div>

      {loading && <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-[#C49A45]" /></div>}

      {!loading && addresses.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <MapPin className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p>No saved addresses</p>
        </div>
      )}

      <div className="space-y-3">
        {addresses.map(a => (
          <div key={a._id} className={`rounded-xl border bg-white p-4 shadow-sm ${a.isDefault ? 'border-[#C49A45]' : 'border-slate-200'}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {a.label && <span className="text-xs font-semibold text-[#C49A45] bg-[#C49A45]/10 rounded-full px-2 py-0.5">{a.label}</span>}
                  {a.isDefault && <span className="flex items-center gap-1 text-xs text-[#C49A45]"><Star className="h-3 w-3 fill-current" />Default</span>}
                </div>
                <p className="text-sm font-medium text-[#101418] mt-1">{a.recipientName} · {a.contactNumber}</p>
                <p className="text-xs text-slate-500 mt-0.5">{a.flatHouseNo}, {a.streetArea}{a.landmark ? `, ${a.landmark}` : ''}</p>
                <p className="text-xs text-slate-500">{a.villageCity}, {a.district}, {a.state} – {a.pinCode}</p>
                {a.googleMapsLink && (
                  <a href={a.googleMapsLink} target="_blank" rel="noopener noreferrer"
                    className="mt-1 flex items-center gap-1 text-xs text-[#C49A45] hover:underline">
                    <MapPin className="h-3 w-3" /> Open in Google Maps
                  </a>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => openEdit(a)} className="p-2 rounded-lg text-slate-400 hover:text-[#C49A45] hover:bg-[#C49A45]/5 transition-colors">
                  <Edit2 className="h-4 w-4" />
                </button>
                <button onClick={() => handleDelete(a._id)} className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit form drawer */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button className="flex-1 bg-black/40" onClick={() => setShowForm(false)} />
          <div className="w-full max-w-md bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-4 py-4 border-b">
              <h2 className="text-base font-bold">{editId ? 'Edit Address' : 'Add Address'}</h2>
              <button onClick={() => setShowForm(false)} className="p-1 text-slate-400"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              <input placeholder="Label (e.g. Home, Work)" value={form.label}
                onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45]" />

              {FIELDS.map(({ k, label, required }) => (
                <input key={k} placeholder={`${label}${required ? ' *' : ''}`} value={form[k]}
                  onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45]" />
              ))}

              <button onClick={useCurrentLocation} disabled={locLoading}
                className="flex items-center gap-2 rounded-xl border border-[#C49A45] px-4 py-2 text-sm font-medium text-[#C49A45] hover:bg-[#C49A45]/5 disabled:opacity-60 w-full justify-center">
                {locLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
                Use My Current Location
              </button>

              <input placeholder="Paste Google Maps link (optional)" value={form.googleMapsLink}
                onChange={e => setForm(f => ({ ...f, googleMapsLink: e.target.value }))}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#C49A45]" />

              {form.googleMapsLink && (
                <a href={form.googleMapsLink} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-sm text-[#C49A45] hover:underline">
                  <MapPin className="h-4 w-4" /> Preview location
                </a>
              )}

              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input type="checkbox" checked={form.isDefault} onChange={e => setForm(f => ({ ...f, isDefault: e.target.checked }))} />
                Set as default address
              </label>

              {error && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-600">{error}</p>}

              <button onClick={handleSave} disabled={saving}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#C49A45] text-sm font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-70 transition-colors">
                {saving ? <><Loader2 className="h-4 w-4 animate-spin" />Saving…</> : 'Save Address'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
