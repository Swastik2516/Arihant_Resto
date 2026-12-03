'use client';
import { useEffect,useState } from 'react';
import { apiGet,apiPost } from '@/lib/api';
interface Customer{_id:string;name:string;phone:string;email?:string;totalOrders:number;totalSpentPaise:number}
export default function CustomersPage(){
 const [customers,setCustomers]=useState<Customer[]>([]);const [form,setForm]=useState({name:'',phone:'',email:''});
 async function load(){setCustomers(await apiGet<Customer[]>('/api/customers?limit=100'))}useEffect(()=>{load().catch(()=>{})},[]);
 async function add(){await apiPost('/api/customers',form);setForm({name:'',phone:'',email:''});await load()}
 return <div className="space-y-4"><h1 className="text-xl font-bold text-[#53351E]">Customers</h1><div className="grid md:grid-cols-[1fr_300px] gap-4"><div className="space-y-2">{customers.map(c=><div key={c._id} className="p-4 rounded-xl border bg-white flex justify-between"><div><b>{c.name}</b><p className="text-xs opacity-60">{c.phone}{c.email?` · ${c.email}`:''}</p></div><div className="text-right text-sm"><b>₹{(c.totalSpentPaise/100).toFixed(2)}</b><p className="text-xs opacity-60">{c.totalOrders} orders</p></div></div>)}</div><div className="rounded-xl border bg-white p-4 space-y-2"><h2 className="font-bold">Add customer</h2><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="w-full border p-2 rounded" placeholder="Name"/><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="w-full border p-2 rounded" placeholder="Phone"/><input value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="w-full border p-2 rounded" placeholder="Email optional"/><button onClick={add} className="w-full p-2 rounded bg-[#53351E] text-white">Add customer</button></div></div></div>
}
