'use client';

import { useMemo, useState } from 'react';
import type { CodRecord } from '@/lib/crystal/types';
import { normalizeCodFormula } from '@/lib/crystal/codFormula';

type Props={onLoad:(text:string,name:string,record:CodRecord)=>void;initialFormula?:string;initialSpaceGroup?:string;initialSgNumber?:number};

export function CodSearch({onLoad,initialFormula,initialSpaceGroup,initialSgNumber}:Props){
  const [formula,setFormula]=useState(initialFormula||'');
  const [text,setText]=useState('');
  const [spaceGroup,setSpaceGroup]=useState('');
  const [sgNumber,setSgNumber]=useState('');
  const [records,setRecords]=useState<CodRecord[]>([]);
  const [totalMatches,setTotalMatches]=useState(0);
  const [busy,setBusy]=useState(false);
  const [showAll,setShowAll]=useState(false);
  const [message,setMessage]=useState('Type a formula in the way you normally write it. Crystal AI converts it to the Hill notation COD expects.');
  const normalized=useMemo(()=>normalizeCodFormula(formula),[formula]);

  const clear=()=>{
    setFormula('');setText('');setSpaceGroup('');setSgNumber('');setRecords([]);setTotalMatches(0);setShowAll(false);
    setMessage('Filters cleared. Try NaCl, Na Cl, Cl Na, nacl, or cl na — they all normalize to Cl Na.');
  };
  const useCurrent=()=>{
    setFormula(initialFormula||'');setText('');setSpaceGroup(initialSpaceGroup||'');setSgNumber(initialSgNumber?String(initialSgNumber):'');setRecords([]);setTotalMatches(0);setShowAll(false);
    setMessage('Loaded-structure formula and symmetry filters copied. Advanced fields are combined with AND.');
  };
  const example=(value:string)=>{
    setFormula(value);setText('');setSpaceGroup('');setSgNumber('');setRecords([]);setTotalMatches(0);setShowAll(false);
    setMessage(`Ready to search. ${value} will be sent to COD as ${normalizeCodFormula(value)}.`);
  };

  const search=async()=>{
    const p=new URLSearchParams();
    if(normalized)p.set('formula',normalized);
    if(text.trim())p.set('text',text.trim());
    if(spaceGroup.trim())p.set('spacegroup',spaceGroup.trim());
    if(sgNumber.trim())p.set('space_group_number',sgNumber.trim());
    if(!p.toString()){setMessage('Enter at least a formula, keyword, space group, or IT number.');return;}
    setBusy(true);setShowAll(false);
    setMessage(`Searching COD${normalized?` for ${normalized}`:''}...`);
    try{
      const r=await fetch(`/api/cod/search?${p.toString()}`,{cache:'no-store'});
      const j=await r.json().catch(()=>({error:`Crystal AI COD proxy returned HTTP ${r.status}.`}));
      if(!r.ok)throw new Error(j.error||'COD search failed');
      const found=(j.records||[]) as CodRecord[];
      setRecords(found);
      const total=Number.isFinite(Number(j.totalMatches))?Number(j.totalMatches):found.length;
      setTotalMatches(total);
      const normalizedFromServer=j.normalizedFormula||normalized;
      setMessage(found.length
        ?`${total} COD match${total===1?'':'es'}${normalizedFromServer?` for ${normalizedFromServer}`:''}. Metadata preview loaded for ${found.length}; showing ${Math.min(12,found.length)} first.`
        :'0 results. Open Advanced filters and clear Space group / IT first, or broaden the formula/text query.');
    }catch(e){setRecords([]);setTotalMatches(0);setMessage(e instanceof Error?e.message:String(e));}
    finally{setBusy(false);}
  };

  const load=async(rec:CodRecord)=>{
    setMessage(`Loading COD ${rec.id}...`);
    try{
      const r=await fetch(`/api/cod/cif?id=${encodeURIComponent(rec.id)}`,{cache:'no-store'});
      const t=await r.text();
      if(!r.ok)throw new Error(t||'COD CIF retrieval failed');
      onLoad(t,`COD ${rec.id}.cif`,rec);
      setMessage(`COD ${rec.id} loaded. Crystal AI has switched to that CIF; cite the original structural-data authors/paper.`);
    }catch(e){setMessage(e instanceof Error?e.message:String(e));}
  };

  const visible=showAll?records:records.slice(0,12);

  return <div className="codSearchShell">
    <div className="codSearchPrimary">
      <label className="codFormulaLabel">Formula
        <div className="codFormulaRow">
          <input value={formula} onChange={e=>setFormula(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')search()}} placeholder="NaCl, Na Cl, Cl Na, nacl..." autoComplete="off"/>
          <button className="primaryButton" onClick={search} disabled={busy}>{busy?'Searching...':'Search COD'}</button>
        </div>
        <span className="codFormulaHint">COD query → <b>{normalized||'—'}</b></span>
      </label>
      <div className="codExampleChips" aria-label="COD formula examples">
        <button onClick={()=>example('NaCl')}>NaCl</button>
        <button onClick={()=>example('C H4 N2 O')}>Urea</button>
        <button onClick={()=>example('SiO2')}>SiO₂</button>
      </div>
    </div>

    <details className="codAdvanced">
      <summary>Advanced filters <span>optional · combined with AND</span></summary>
      <div className="codAdvancedGrid">
        <label>Metadata text<input value={text} onChange={e=>setText(e.target.value)} placeholder="e.g. high pressure"/></label>
        <label>Space group<input value={spaceGroup} onChange={e=>setSpaceGroup(e.target.value)} placeholder="e.g. F m -3 m"/></label>
        <label>IT #<input value={sgNumber} onChange={e=>setSgNumber(e.target.value)} placeholder="e.g. 225"/></label>
      </div>
    </details>

    <div className="codToolbar">
      <button className="softButton" onClick={clear} disabled={busy}>Clear filters</button>
      <button className="softButton" onClick={useCurrent} disabled={busy||!initialFormula}>Use loaded structure</button>
      <span>Formula normalization is case/spacing tolerant. Broad text searches use a bounded COD metadata preview.</span>
    </div>

    <p className="codMessage">{message}</p>

    {records.length>0&&<div className="codResultBar"><b>{totalMatches||records.length} COD matches</b><span>{totalMatches>records.length?`Previewing first ${records.length} metadata records`:showAll?'Showing all loaded results':'Showing first 12 to keep the workbench compact'}</span>{records.length>12&&<button className="softButton" onClick={()=>setShowAll(v=>!v)}>{showAll?'Show fewer':`Show all ${records.length} loaded`}</button>}</div>}

    <div className="codResults">{visible.map(rec=><article className="codCard" key={rec.id}>
      <div className="codCardHead"><div><span className="miniLabel">COD {rec.id}</span><h3>{rec.formula||rec.calculatedFormula||rec.commonName||rec.mineral||'Structure'}</h3></div><button className="softButton" onClick={()=>load(rec)}>Load CIF →</button></div>
      <div className="codMeta"><span>Space group <b>{rec.spaceGroup||'—'}{rec.spaceGroupNumber?` · #${rec.spaceGroupNumber}`:''}</b></span><span>Cell <b>{rec.a&&rec.b&&rec.c?`${rec.a.toFixed(3)} × ${rec.b.toFixed(3)} × ${rec.c.toFixed(3)} Å`:'—'}</b></span><span>Year <b>{rec.year??'—'}</b></span><span>DOI <b>{rec.doi||'—'}</b></span></div>
      {rec.title&&<p>{rec.title}</p>}{rec.authors&&<small>{rec.authors}</small>}
    </article>)}</div>

    <div className="warningStrip">COD is an external open crystallography service. Search results are metadata previews; loading a result fetches its newest CIF revision from crystallography.net. Always acknowledge the original structural-data authors.</div>
  </div>;
}
