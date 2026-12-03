'use client';
import { useEffect,useState } from 'react';
import { apiGet,apiPut,apiPost } from '@/lib/api';
interface Settings{restaurantName:string;tagline?:string;address?:string;phone1?:string;phone2?:string;email?:string;gstStatus:string;gstin?:string;gstRatePercent:number;taxMode:string;parcelChargeEnabled:boolean;parcelChargePerItem:number;upiId?:string;upiMerchantName?:string;invoicePrefix:string;invoiceFooter:string;sections:string[];paperSize:string}
export default function SettingsPage(){
 const [s,setS]=useState<Settings|null>(null);const [password,setPassword]=useState({currentPassword:'',newPassword:''});const [message,setMessage]=useState('');
 useEffect(()=>{apiGet<Settings>('/api/settings').then(setS).catch(e=>setMessage(e instanceof Error?e.message:'Unable to load'))},[]);
 async function save(){if(!s)return;await apiPut('/api/settings',s);setMessage('Settings saved')}
 async function changePassword(){await apiPost('/api/auth/change-password',password);setPassword({currentPassword:'',newPassword:''});setMessage('Password changed')}
 if(!s)return <div>{message||'Loading settings…'}</div>;
 return <div className="space-y-4 max-w-3xl"><h1 className="text-xl font-bold text-[#53351E]">Settings</h1>{message&&<div className="p-3 rounded bg-white border text-sm">{message}</div>}<div className="rounded-xl border bg-white p-4 grid md:grid-cols-2 gap-3">
 {([
 ['restaurantName','Restaurant name'],['tagline','Tagline'],['address','Address'],['phone1','Primary phone'],['phone2','Secondary phone'],['email','Email'],['gstin','GSTIN'],['upiId','UPI ID'],['upiMerchantName','Merchant name'],['invoicePrefix','Invoice prefix'],['invoiceFooter','Invoice footer']
 ] as const).map(([key,label])=><label key={key} className="text-xs font-medium">{label}<input value={(s[key] as string)||''} onChange={e=>setS({...s,[key]:e.target.value})} className="mt-1 w-full border p-2 rounded font-normal"/></label>)}
 <label className="text-xs font-medium">GST status<select value={s.gstStatus} onChange={e=>setS({...s,gstStatus:e.target.value})} className="mt-1 w-full border p-2 rounded"><option>UNCONFIRMED</option><option>REGISTERED</option><option>NOT_REGISTERED</option></select></label>
 <label className="text-xs font-medium">GST rate %<input type="number" value={s.gstRatePercent} onChange={e=>setS({...s,gstRatePercent:Number(e.target.value)})} className="mt-1 w-full border p-2 rounded"/></label>
 <label className="text-xs font-medium">Tax mode<select value={s.taxMode} onChange={e=>setS({...s,taxMode:e.target.value})} className="mt-1 w-full border p-2 rounded"><option>INCLUSIVE</option><option>EXCLUSIVE</option></select></label>
 <label className="text-xs font-medium flex items-end gap-2"><input type="checkbox" checked={s.parcelChargeEnabled} onChange={e=>setS({...s,parcelChargeEnabled:e.target.checked})}/> Enable parcel charge per dish</label>
 <button onClick={save} className="md:col-span-2 p-2.5 rounded bg-[#53351E] text-white">Save settings</button></div>
 <div className="rounded-xl border bg-white p-4 grid md:grid-cols-3 gap-3"><h2 className="md:col-span-3 font-bold">Change password</h2><input type="password" value={password.currentPassword} onChange={e=>setPassword({...password,currentPassword:e.target.value})} className="border p-2 rounded" placeholder="Current password"/><input type="password" value={password.newPassword} onChange={e=>setPassword({...password,newPassword:e.target.value})} className="border p-2 rounded" placeholder="New password"/><button onClick={changePassword} className="p-2 rounded bg-[#956B20] text-white">Change password</button></div></div>;
}
