'use client';

import { useState } from 'react';
import type { CodRecord } from '@/lib/crystal/types';

type Props={onLoad:(text:string,name:string,record:CodRecord)=>void;initialFormula?:string;initialSpaceGroup?:string;initialSgNumber?:number};

export function CodSearch({onLoad,initialFormula,initialSpaceGroup,initialSgNumber}:Props){
  const [formula,setFormula]=useState(initialFormula||'');
  const [text,setText]=useState('');
  const [spaceGroup,setSpaceGroup]=useState(initialSpaceGroup||'');
  const [sgNumber,setSgNumber]=useState(initialSgNumber?String(initialSgNumber):'');
  const [records,setRecords]=useState<CodRecord[]>([]);
  const [busy,setBusy]=useState(false);const [message,setMessage]=useState('Search the public Crystallography Open Database by exact formula and/or metadata.');

  const search=async()=>{setBusy(true);setMessage('Searching COD…');try{const p=new URLSearchParams();if(formula.trim())p.set('formula',formula.trim());if(text.trim())p.set('text',text.trim());if(spaceGroup.trim())p.set('spacegroup',spaceGroup.trim());if(sgNumber.trim())p.set('space_group_number',sgNumber.trim());const r=await fetch(`/api/cod/search?${p}`);const j=await r.json();if(!r.ok)throw new Error(j.error||'COD search failed');setRecords(j.records||[]);setMessage(`${(j.records||[]).length} result${(j.records||[]).length===1?'':'s'} shown. Narrow broad searches if needed.`);}catch(e){setRecords([]);setMessage(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
  const load=async(rec:CodRecord)=>{setMessage(`Loading COD ${rec.id}…`);try{const r=await fetch(`/api/cod/cif?id=${encodeURIComponent(rec.id)}`);const t=await r.text();if(!r.ok)throw new Error(t||'COD CIF retrieval failed');onLoad(t,`COD ${rec.id}.cif`,rec);setMessage(`COD ${rec.id} loaded into Crystal AI. COD data are CC0; cite the original structure authors/paper.`);}catch(e){setMessage(e instanceof Error?e.message:String(e));}};

  return <div>
    <div className="codSearchForm"><label>Formula<input value={formula} onChange={e=>setFormula(e.target.value)} placeholder="e.g. Na Cl or C H4 N2 O"/></label><label>Metadata text<input value={text} onChange={e=>setText(e.target.value)} placeholder="e.g. urea"/></label><label>Space group<input value={spaceGroup} onChange={e=>setSpaceGroup(e.target.value)} placeholder="e.g. F m -3 m"/></label><label>IT #<input value={sgNumber} onChange={e=>setSgNumber(e.target.value)} placeholder="225"/></label><button className="primaryButton" onClick={search} disabled={busy}>{busy?'Searching…':'Search COD'}</button></div>
    <p className="codMessage">{message}</p>
    <div className="codResults">{records.map(rec=><article className="codCard" key={rec.id}><div className="codCardHead"><div><span className="miniLabel">COD {rec.id}</span><h3>{rec.formula||rec.calculatedFormula||rec.commonName||rec.mineral||'Structure'}</h3></div><button className="softButton" onClick={()=>load(rec)}>Load CIF →</button></div><div className="codMeta"><span>Space group <b>{rec.spaceGroup||'—'}{rec.spaceGroupNumber?` · #${rec.spaceGroupNumber}`:''}</b></span><span>Cell <b>{rec.a&&rec.b&&rec.c?`${rec.a.toFixed(3)} × ${rec.b.toFixed(3)} × ${rec.c.toFixed(3)} Å`:'—'}</b></span><span>Year <b>{rec.year??'—'}</b></span><span>DOI <b>{rec.doi||'—'}</b></span></div>{rec.title&&<p>{rec.title}</p>}{rec.authors&&<small>{rec.authors}</small>}</article>)}</div>
    <div className="warningStrip">COD retrieval is live and external. Search results are metadata previews; loading a result fetches its newest CIF revision from crystallography.net. Always acknowledge the original structural-data authors.</div>
  </div>;
}
