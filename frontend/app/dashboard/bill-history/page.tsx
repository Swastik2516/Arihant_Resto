'use client';
import { useEffect,useState } from 'react';
import { apiGet,apiPost } from '@/lib/api';
import jsPDF from 'jspdf';import autoTable from 'jspdf-autotable';
interface Bill{_id:string;invoiceNumber:string;orderNumber:string;customerName?:string;grandTotalPaise:number;paymentStatus:string;status:string;createdAt:string;items:Array<{name:string;quantity:number;unitPricePaise:number}>}
export default function BillHistoryPage(){
 const [bills,setBills]=useState<Bill[]>([]);const [search,setSearch]=useState('');
 async function load(){setBills(await apiGet<Bill[]>(`/api/bills?search=${encodeURIComponent(search)}&limit=100`))}useEffect(()=>{load().catch(()=>{})},[]);
 async function download(b:Bill){const doc=new jsPDF();doc.setFont('helvetica');doc.text('ARIHANT RESTO',105,15,{align:'center'});doc.text(`Invoice: ${b.invoiceNumber}`,14,28);autoTable(doc,{startY:35,head:[['Item','Qty','Amount']],body:b.items.map(i=>[i.name,String(i.quantity),`Rs. ${(i.unitPricePaise*i.quantity/100).toFixed(2)}`])});doc.text(`Grand Total: Rs. ${(b.grandTotalPaise/100).toFixed(2)}`,14,doc.internal.pageSize.height-20);doc.save(`${b.invoiceNumber}.pdf`);await apiPost(`/api/bills/${b._id}/reprint`,{})}
 return <div className="space-y-4"><h1 className="text-xl font-bold text-[#53351E]">Bill History</h1><div className="flex gap-2"><input value={search} onChange={e=>setSearch(e.target.value)} onKeyUp={e=>e.key==='Enter'&&load()} className="border p-2 rounded flex-1" placeholder="Search invoice, order, customer or phone"/><button onClick={load} className="px-4 rounded bg-[#53351E] text-white">Search</button></div><div className="space-y-2">{bills.map(b=><div key={b._id} className="p-4 rounded-xl border bg-white flex items-center justify-between"><div><b>{b.invoiceNumber}</b><p className="text-xs opacity-60">{b.orderNumber} · {b.paymentStatus} · {new Date(b.createdAt).toLocaleString('en-IN')}</p></div><div className="flex items-center gap-3"><b>₹{(b.grandTotalPaise/100).toFixed(2)}</b><button onClick={()=>download(b)} className="px-3 py-2 rounded border text-sm">PDF</button></div></div>)}</div></div>
}
