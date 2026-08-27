'use client';

import type { ParsedCif } from '@/lib/crystal/types';
import { wyckoffSites } from '@/lib/crystal/wyckoff';

export function WyckoffExplorer({cif}:{cif:ParsedCif}){
  const sites=wyckoffSites(cif);
  if(!sites.length)return <div className="emptyState"><b>No atomic sites available.</b></div>;
  return <div className="wyckoffGrid">{sites.map((s,i)=><div className="wyckoffCard" key={`${s.label}-${i}`}>
    <div className="wyckoffHead"><div><span className="miniLabel">{s.element} SITE</span><h3>{s.label}</h3></div><span className={`sourceBadge ${s.source}`}>{s.resolvedLetter?`${s.multiplicity}${s.resolvedLetter}`:`×${s.multiplicity}`}</span></div>
    <div className="kv compact"><span>Wyckoff letter</span><b>{s.resolvedLetter||'not assigned'}</b><span>Orbit multiplicity</span><b>{s.multiplicity}</b><span>Site-symmetry order</span><b>{s.siteSymmetryOrder??'—'}</b><span>Source</span><b>{s.source==='cif'?'reported by CIF':s.source==='local-library'?'verified local mapping':'computed orbit only'}</b></div>
    <details className="orbitDetails"><summary>Show orbit positions ({s.orbit.length})</summary><div className="orbitList">{s.orbit.slice(0,48).map((p,j)=><code key={j}>{j+1}. {p.map(x=>x.toFixed(5)).join(', ')}</code>)}</div>{s.orbit.length>48&&<p className="finePrint">Showing first 48 positions.</p>}</details>
  </div>)}</div>;
}
