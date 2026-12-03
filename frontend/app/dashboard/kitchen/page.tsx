'use client';
import { useEffect,useState } from 'react';
import { apiGet,apiPatch } from '@/lib/api';
interface Kot {_id:string;kotNumber:string;orderNumber:string;tableNumber?:number;items:Array<{name:string;quantity:number;instructions?:string}>;status:string}
export default function KitchenPage(){
 const [kots,setKots]=useState<Kot[]>([]);
 async function load(){setKots(await apiGet<Kot[]>('/api/kots'))}useEffect(()=>{load().catch(()=>{})},[]);
 async function advance(k:Kot){const next=k.status==='PENDING'?'PREPARING':k.status==='PREPARING'?'READY':'SERVED';await apiPatch(`/api/kots/${k._id}/status`,{status:next});await load()}
 return <div className="space-y-4"><h1 className="text-xl font-bold text-[#53351E]">Kitchen Orders</h1><div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">{kots.map(k=><div key={k._id} className="p-4 rounded-xl border bg-white"><div className="flex justify-between"><b>{k.kotNumber}</b><span className="text-xs">{k.status}</span></div><p className="text-sm opacity-60">{k.orderNumber}{k.tableNumber?` · Table ${k.tableNumber}`:''}</p><div className="mt-3 space-y-1">{k.items.map((i,x)=><div key={x} className="flex justify-between text-sm"><span>{i.name}{i.instructions&&` — ${i.instructions}`}</span><b>{i.quantity}</b></div>)}</div><button onClick={()=>advance(k)} className="mt-4 w-full p-2 rounded bg-[#53351E] text-white">{k.status==='PENDING'?'Start Preparing':k.status==='PREPARING'?'Mark Ready':'Mark Served'}</button></div>)}</div></div>
}
