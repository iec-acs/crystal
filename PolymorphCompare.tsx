'use client';

import { useMemo, useState } from 'react';
import { parseCif } from '@/lib/crystal/cif';
import { compareStructures } from '@/lib/crystal/compare';
import { cellVolume } from '@/lib/crystal/math';

function fmt(v:number|undefined,d=3){return v===undefined?'—':v.toFixed(d)}

type Props={currentText:string;currentName:string};

export function PolymorphCompare({currentText,currentName}:Props){
  const [otherText,setOtherText]=useState('');
  const [otherName,setOtherName]=useState('No comparison structure loaded');
  const [codId,setCodId]=useState('');
  const [message,setMessage]=useState('Upload a second CIF or enter a COD ID.');
  const a=useMemo(()=>parseCif(currentText),[currentText]);
  const b=useMemo(()=>otherText?parseCif(otherText):undefined,[otherText]);
  const summary=useMemo(()=>b?compareStructures(a,b):undefined,[a,b]);

  const loadFile=async(file:File)=>{if(!file.name.toLowerCase().endsWith('.cif')){setMessage('Choose a CIF file.');return;}const t=await file.text();setOtherText(t);setOtherName(file.name);setMessage('Comparison CIF loaded locally.');};
  const loadCod=async()=>{
    const id=codId.trim();if(!/^\d{6,8}$/.test(id)){setMessage('Enter a numeric COD ID.');return;}
    setMessage('Loading COD CIF…');
    try{const r=await fetch(`/api/cod/cif?id=${encodeURIComponent(id)}`);const t=await r.text();if(!r.ok)throw new Error(t||'COD retrieval failed');setOtherText(t);setOtherName(`COD ${id}`);setMessage('COD structure loaded for comparison.');}catch(e){setMessage(e instanceof Error?e.message:String(e));}
  };

  return <div className="compareLayout">
    <div className="card"><span className="miniLabel">STRUCTURE A · CURRENT</span><h3>{currentName}</h3><div className="kv"><span>Formula</span><b>{a.formula||'—'}</b><span>Space group</span><b>{a.spaceGroup||'—'}</b><span>Cell volume</span><b>{a.cell?`${cellVolume(a.cell).toFixed(2)} Å³`:'—'}</b><span>Sites</span><b>{a.atoms.length}</b></div></div>
    <div className="card"><span className="miniLabel">STRUCTURE B</span><h3>{otherName}</h3><div className="compareLoad"><label className="miniUpload">Upload second CIF<input type="file" accept=".cif" onChange={e=>{const f=e.target.files?.[0];if(f)loadFile(f)}}/></label><div className="codInline"><input placeholder="COD ID" value={codId} onChange={e=>setCodId(e.target.value)}/><button className="softButton" onClick={loadCod}>Load COD</button></div></div>{b?<div className="kv"><span>Formula</span><b>{b.formula||'—'}</b><span>Space group</span><b>{b.spaceGroup||'—'}</b><span>Cell volume</span><b>{b.cell?`${cellVolume(b.cell).toFixed(2)} Å³`:'—'}</b><span>Sites</span><b>{b.atoms.length}</b></div>:<p className="muted">{message}</p>}</div>
    {summary&&b&&<div className="card compareSummary"><span className="miniLabel">POLYMORPH SCREEN</span><h3>{summary.sameFormula===true?'Same reduced formula':summary.sameFormula===false?'Different composition':'Formula unresolved'}</h3><p>{summary.classification}</p><div className="featureStats"><div><span>Reduced A</span><b>{summary.normalizedA||'—'}</b></div><div><span>Reduced B</span><b>{summary.normalizedB||'—'}</b></div><div><span>XRD overlap</span><b>{summary.xrdScore===undefined?'—':`${summary.xrdScore.toFixed(1)}%`}</b></div><div><span>Packing fingerprint</span><b>{summary.packingScore===undefined?'—':`${summary.packingScore.toFixed(1)}%`}</b></div><div><span>V/Z A</span><b>{summary.volumePerZA===undefined?'—':`${fmt(summary.volumePerZA,2)} Å³`}</b></div><div><span>V/Z B</span><b>{summary.volumePerZB===undefined?'—':`${fmt(summary.volumePerZB,2)} Å³`}</b></div></div>{summary.packingScore!==undefined&&<div className="compareGauge"><div><span>Coordinate-level pair-distance fingerprint</span><b>{summary.packingScore.toFixed(1)}%</b></div><div className="compareGaugeTrack"><i style={{width:`${summary.packingScore}%`}}/></div><small>Rotation/translation-invariant periodic pair-distance histogram. Useful for screening related packing; not an atom-mapped RMSD or crystallographic structure solution.</small></div>}<div className="warningStrip">This is a screening comparison, not a polymorph assignment. Solvates/hydrates, salts, disorder, Z′, temperature, pressure and experimental provenance must be checked.</div></div>}
  </div>;
}
