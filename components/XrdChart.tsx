'use client';

import type { Reflection } from '@/lib/crystal/types';

type Props={reflections:Reflection[]; selected?:Reflection; onSelect:(r:Reflection)=>void; maxTwoTheta:number};

export function XrdChart({reflections,selected,onSelect,maxTwoTheta}:Props){
  const W=900,H=300,ml=50,mr=20,mt=20,mb=42,pw=W-ml-mr,ph=H-mt-mb;
  const x=(v:number)=>ml+(v/maxTwoTheta)*pw;
  const y=(v:number)=>mt+(100-v)/100*ph;
  return <div className="chartFrame">
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Approximate powder XRD pattern">
      <defs><linearGradient id="xrdGlow" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a78bfa"/><stop offset="1" stopColor="#22d3ee"/></linearGradient></defs>
      {[0,20,40,60,80,100].map(v=><g key={v}><line x1={ml} y1={y(v)} x2={ml+pw} y2={y(v)} stroke="rgba(148,163,184,.16)"/><text x={ml-8} y={y(v)+4} textAnchor="end" className="axisText">{v}</text></g>)}
      {[10,20,30,40,50,60,70].filter(v=>v<=maxTwoTheta).map(v=><g key={v}><line x1={x(v)} y1={mt} x2={x(v)} y2={mt+ph} stroke="rgba(148,163,184,.10)"/><text x={x(v)} y={H-14} textAnchor="middle" className="axisText">{v}°</text></g>)}
      {reflections.map((r,i)=>{
        const active=selected&&r.h===selected.h&&r.k===selected.k&&r.l===selected.l&&Math.abs(r.twoTheta-selected.twoTheta)<.001;
        return <g key={`${r.h}${r.k}${r.l}-${i}`} onClick={()=>onSelect(r)} className="peakHit">
          <line x1={x(r.twoTheta)} y1={y(0)} x2={x(r.twoTheta)} y2={y(r.intensity)} stroke={active?'#fbbf24':'url(#xrdGlow)'} strokeWidth={active?5:Math.max(1.5,2.7*r.intensity/100)}/>
          <rect x={x(r.twoTheta)-5} y={y(r.intensity)-8} width="10" height={y(0)-y(r.intensity)+12} fill="transparent"/>
        </g>
      })}
      <text x={W/2} y={H-1} textAnchor="middle" className="axisTitle">2θ (degrees)</text>
      <text x="15" y={H/2} transform={`rotate(-90 15 ${H/2})`} textAnchor="middle" className="axisTitle">Relative intensity</text>
    </svg>
  </div>;
}
