"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";

type Surcharge = { months: number; amount: number; label?: string };
type Bedspace = { name: string; capacity?: number | null; monthly: number; deposit?: number | null };
type Apartment = { id: string; name: string; address?: string | null; description?: string | null; deposit?: number | null; monthly: number; latitude?: number | null; longitude?: number | null; surcharges: Surcharge[]; bedspaces: Bedspace[] };
const ApartmentMap = dynamic(() => import("@/components/ApartmentMap"), { ssr: false, loading: () => <div className="map empty">Loading map…</div> });
const money = (n: number) => "₱" + n.toLocaleString("en-PH", { maximumFractionDigits: 2 });
const blank = { name:"", address:"", description:"", deposit:"", monthly:"", latitude:"", longitude:"", surcharges:[] as {months:string;amount:string;label:string}[], bedspaces:[] as {name:string;capacity:string;monthly:string;deposit:string}[] };

export default function Home() {
  const [apartments,setApartments] = useState<Apartment[]>([]);
  const [selected,setSelected] = useState<string | null>(null);
  const [query,setQuery] = useState("");
  const [modal,setModal] = useState(false);
  const [form,setForm] = useState(blank);
  const [editing,setEditing] = useState<string | null>(null);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const load = useCallback(async () => { const r = await fetch("/api/apartments"); if (r.ok) setApartments(await r.json()); else setError("Could not load apartments. Check your database configuration."); }, []);
  useEffect(() => { load(); }, [load]);
  const filtered = useMemo(() => apartments.filter(a => (a.name+" "+(a.address||"")).toLowerCase().includes(query.toLowerCase())),[apartments,query]);
  const current = apartments.find(a => a.id === selected) ?? null;
  const located = apartments.filter(a => a.latitude != null && a.longitude != null).length;
  function openNew(){ setForm(blank); setEditing(null); setError(""); setModal(true); }
  function openEdit(a: Apartment){
    setForm({name:a.name,address:a.address||"",description:a.description||"",deposit:a.deposit?.toString()||"",monthly:a.monthly.toString(),latitude:a.latitude?.toString()||"",longitude:a.longitude?.toString()||"",surcharges:a.surcharges.map(s=>({months:String(s.months),amount:String(s.amount),label:s.label||""})),bedspaces:a.bedspaces.map(b=>({name:b.name,capacity:b.capacity?.toString()||"",monthly:String(b.monthly),deposit:b.deposit?.toString()||""}))});
    setEditing(a.id);setError("");setModal(true);
  }
  async function save(e: React.FormEvent){
    e.preventDefault();setBusy(true);setError("");
    const num=(v:string)=>v.trim()===""?null:Number(v);
    const payload={name:form.name,address:form.address||null,description:form.description||null,deposit:num(form.deposit),monthly:Number(form.monthly),latitude:num(form.latitude),longitude:num(form.longitude),
      surcharges:form.surcharges.filter(s=>s.months!==""&&s.amount!=="").map(s=>({months:Number(s.months),amount:Number(s.amount),label:s.label||undefined})),
      bedspaces:form.bedspaces.filter(b=>b.name.trim()&&b.monthly!=="").map(b=>({name:b.name,capacity:num(b.capacity),monthly:Number(b.monthly),deposit:num(b.deposit)}))};
    try { const r=await fetch(editing?"/api/apartments/"+editing:"/api/apartments",{method:editing?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const data=await r.json();if(!r.ok)throw new Error(data.error||"Save failed");await load();setSelected(data.id);setModal(false); }
    catch(err){setError(err instanceof Error?err.message:"Something went wrong.");} finally{setBusy(false);}
  }
  async function remove(a:Apartment){if(!confirm("Delete "+a.name+"? This cannot be undone."))return;const r=await fetch("/api/apartments/"+a.id,{method:"DELETE"});if(r.ok){if(selected===a.id)setSelected(null);await load();}}
  function set<K extends keyof typeof blank>(key: K, value: (typeof blank)[K]) {\n    setForm(old => ({ ...old, [key]: value }));\n  }
  return <main className="shell">
    <header className="topbar"><div><div className="brand">stay<span>finder</span></div><div className="eyebrow">Personal apartment tracker</div></div><button className="btn" onClick={openNew}>＋ Add apartment</button></header>
    <div><div className="eyebrow">Rental shortlist</div><h1>Find your next place.</h1><p className="sub">Compare monthly costs, deposits, bedspace options, and locations in one view.</p></div>
    <section className="stats"><div className="stat"><strong>{apartments.length}</strong><small>Saved apartments</small></div><div className="stat"><strong>{located}</strong><small>On the map</small></div><div className="stat"><strong>{apartments.length?money(Math.min(...apartments.map(a=>a.monthly))):"—"}</strong><small>Lowest monthly rate</small></div></section>
    <div className="toolbar"><input className="search" placeholder="Search apartments or addresses…" value={query} onChange={e=>setQuery(e.target.value)}/><button className="btn secondary" onClick={load}>↻ Refresh</button></div>
    {error&&!modal&&<div className="notice">{error}</div>}
    <section className="content">
      <div className="panel"><div className="panel-head"><h2>Apartments <span className="muted">({filtered.length})</span></h2></div><div className="list">
        {filtered.length===0?<div className="empty">{apartments.length?"No matches found.":"No apartments saved yet. Add your first listing."}</div>:filtered.map(a=><article key={a.id} className={"apt "+(selected===a.id?"selected":"")} onClick={()=>setSelected(a.id)}><div style={{display:"flex",justifyContent:"space-between",gap:8}}><div><h3>{a.name}</h3><div className="muted">{a.address||"Address not provided"}</div></div><div className="price">{money(a.monthly)}<span className="muted"> / mo</span></div></div><div className="muted" style={{marginTop:9}}>Deposit: {a.deposit==null?"Not specified":money(a.deposit)} · {a.latitude!=null&&a.longitude!=null?"Mapped":"No coordinates"}</div>{a.surcharges.length>0&&<div className="muted" style={{marginTop:5}}>{a.surcharges.length} duration surcharge option(s)</div>}{a.bedspaces.length>0&&<div className="muted" style={{marginTop:5}}>{a.bedspaces.length} bedspace option(s)</div>}</article>)}
      </div></div>
      <div className="panel"><div className="panel-head"><h2>Map view</h2><span className="muted">{located} locations</span></div><div className="map-wrap"><ApartmentMap apartments={filtered} onSelect={setSelected}/></div></div>
    </section>
    {current&&<section className="panel" style={{marginTop:18}}><div className="panel-head"><div><div className="eyebrow">Selected listing</div><h2 style={{marginTop:4}}>{current.name}</h2></div><div style={{display:"flex",gap:8}}><button className="btn secondary" onClick={()=>openEdit(current)}>Edit</button><button className="btn danger" onClick={()=>remove(current)}>Delete</button></div></div><div style={{padding:19,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:18}}><div><div className="eyebrow">Monthly</div><strong>{money(current.monthly)}</strong></div><div><div className="eyebrow">Deposit</div><strong>{current.deposit==null?"Not specified":money(current.deposit)}</strong></div><div><div className="eyebrow">Coordinates</div><strong style={{fontSize:13}}>{current.latitude!=null?current.latitude+", "+current.longitude:"Not set"}</strong></div><div><div className="eyebrow">Address</div><strong style={{fontSize:13}}>{current.address||"Not provided"}</strong></div>{current.description&&<div style={{gridColumn:"1/-1"}}><div className="eyebrow">Notes</div><p style={{marginBottom:0}}>{current.description}</p></div>}{current.surcharges.length>0&&<div style={{gridColumn:"1/-1"}}><div className="eyebrow">Duration surcharges</div>{current.surcharges.map((s,i)=><div key={i} className="muted">{s.label||"Stay of "+s.months+" months"}: {money(s.amount)} surcharge</div>)}</div>}{current.bedspaces.length>0&&<div style={{gridColumn:"1/-1"}}><div className="eyebrow">Bedspace options</div>{current.bedspaces.map((b,i)=><div key={i} className="muted">{b.name}{b.capacity? " · capacity "+b.capacity:""}: {money(b.monthly)}/month{b.deposit!=null?" · deposit "+money(b.deposit):""}</div>)}</div>}</div></section>}
    <footer className="muted" style={{textAlign:"center",padding:24}}>Map data © OpenStreetMap contributors · Prices in Philippine pesos</footer>
    {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false)}}><form className="modal" onSubmit={save}><h2>{editing?"Edit apartment":"Add apartment"}</h2><div className="form-grid">
      <div className="form-field full"><label>Apartment / property name *</label><input required maxLength={120} value={form.name} onChange={e=>set("name",e.target.value)} placeholder="e.g. Greenview Residences"/></div>
      <div className="form-field full"><label>Address</label><input value={form.address} onChange={e=>set("address",e.target.value)} placeholder="Street, barangay, city"/></div>
      <div className="form-field"><label>Monthly rent (₱) *</label><input required type="number" min="0" step="0.01" value={form.monthly} onChange={e=>set("monthly",e.target.value)}/></div>
      <div className="form-field"><label>Deposit (₱) — optional</label><input type="number" min="0" step="0.01" value={form.deposit} onChange={e=>set("deposit",e.target.value)} placeholder="Not specified"/></div>
      <div className="form-field"><label>Latitude</label><input type="number" step="any" min="-90" max="90" value={form.latitude} onChange={e=>set("latitude",e.target.value)} placeholder="14.5995"/></div>
      <div className="form-field"><label>Longitude</label><input type="number" step="any" min="-180" max="180" value={form.longitude} onChange={e=>set("longitude",e.target.value)} placeholder="120.9842"/></div>
      <div className="form-field full"><label>Notes / description</label><textarea rows={3} value={form.description} onChange={e=>set("description",e.target.value)} placeholder="Utilities, commute, house rules, contact details…"/></div>
    </div>
    <div className="section-title">Duration-based surcharges</div><div className="muted">Add extra charges for a minimum stay duration, such as a 6-month contract.</div>
    {form.surcharges.map((s,i)=><div className="repeat-row" key={i}><input type="number" min="1" placeholder="Months" value={s.months} onChange={e=>set("surcharges",form.surcharges.map((x,j)=>i===j?{...x,months:e.target.value}:x))}/><input type="number" min="0" step="0.01" placeholder="Surcharge ₱" value={s.amount} onChange={e=>set("surcharges",form.surcharges.map((x,j)=>i===j?{...x,amount:e.target.value}:x))}/><input placeholder="Label (optional)" value={s.label} onChange={e=>set("surcharges",form.surcharges.map((x,j)=>i===j?{...x,label:e.target.value}:x))}/><button type="button" className="btn danger" onClick={()=>set("surcharges",form.surcharges.filter((_,j)=>j!==i))}>×</button></div>)}
    <button type="button" className="btn secondary" style={{marginTop:8}} onClick={()=>set("surcharges",[...form.surcharges,{months:"",amount:"",label:""}])}>＋ Add surcharge</button>
    <div className="section-title">Bedspace options</div><div className="muted">Record separate bedspace types and their rates where applicable.</div>
    {form.bedspaces.map((b,i)=><div className="repeat-row" key={i}><input placeholder="Option name" value={b.name} onChange={e=>set("bedspaces",form.bedspaces.map((x,j)=>i===j?{...x,name:e.target.value}:x))}/><input type="number" min="0" step="0.01" placeholder="Monthly ₱" value={b.monthly} onChange={e=>set("bedspaces",form.bedspaces.map((x,j)=>i===j?{...x,monthly:e.target.value}:x))}/><input type="number" min="1" placeholder="Capacity" value={b.capacity} onChange={e=>set("bedspaces",form.bedspaces.map((x,j)=>i===j?{...x,capacity:e.target.value}:x))}/><button type="button" className="btn danger" onClick={()=>set("bedspaces",form.bedspaces.filter((_,j)=>j!==i))}>×</button><input type="number" min="0" step="0.01" placeholder="Deposit ₱ (optional)" value={b.deposit} onChange={e=>set("bedspaces",form.bedspaces.map((x,j)=>i===j?{...x,deposit:e.target.value}:x))}/></div>)}
    <button type="button" className="btn secondary" style={{marginTop:8}} onClick={()=>set("bedspaces",[...form.bedspaces,{name:"",capacity:"",monthly:"",deposit:""}])}>＋ Add bedspace option</button>
    {error&&<div className="notice">{error}</div>}<div className="modal-actions"><button type="button" className="btn secondary" onClick={()=>setModal(false)}>Cancel</button><button className="btn" disabled={busy}>{busy?"Saving…":editing?"Save changes":"Save apartment"}</button></div>
    </form></div>}
  </main>;
}
