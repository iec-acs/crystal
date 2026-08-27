'use client';

import type { Cell } from '@/lib/crystal/types';
import { reciprocalMetrics, reciprocalPoints } from '@/lib/crystal/reciprocal';

const COLORS=['#22d3ee','#60a5fa','#a78bfa','#f472b6','#fbbf24','#34d399'];

type Props={
  cell:Cell;
  selected?:[number,number,number];
  onSelect?:(h:number,k:number,l:number)=>void;
};

export function ReciprocalLattice({cell,selected,onSelect}:Props){
  const metrics=reciprocalMetrics(cell);
  const points=reciprocalPoints(cell,3);
  const W=900,H=560,cx=W/2,cy=H/2;
  const projected=points.map(p=>{
    const [x,y,z]=p.vector;
    return {...p,px:x*.88+z*.38,py:y*.88-z*.26};
  });
  const max=Math.max(...projected.map(p=>Math.max(Math.abs(p.px),Math.abs(p.py))),1e-6);
  const scale=220/max;
  const selectedKey=selected?selected.join(','):'';
  const basis=[
    {name:'a*',v:metrics.vectors[0],color:COLORS[0]},
    {name:'b*',v:metrics.vectors[1],color:COLORS[2]},
    {name:'c*',v:metrics.vectors[2],color:COLORS[4]},
  ];
  const proj=(v:[number,number,number])=>({x:cx+(v[0]*.88+v[2]*.38)*scale,y:cy-(v[1]*.88-v[2]*.26)*scale});

  return <div>
    <div className="reciprocalMetrics">
      <div><span>a*</span><b>{metrics.aStar.toFixed(4)} Å⁻¹</b></div>
      <div><span>b*</span><b>{metrics.bStar.toFixed(4)} Å⁻¹</b></div>
      <div><span>c*</span><b>{metrics.cStar.toFixed(4)} Å⁻¹</b></div>
      <div><span>α*</span><b>{metrics.alphaStar.toFixed(2)}°</b></div>
      <div><span>β*</span><b>{metrics.betaStar.toFixed(2)}°</b></div>
      <div><span>γ*</span><b>{metrics.gammaStar.toFixed(2)}°</b></div>
    </div>
    <div className="chartFrame reciprocalFrame">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Projected reciprocal lattice">
        <circle cx={cx} cy={cy} r="4" fill="#fff"/>
        {basis.map(b=>{
          const q=proj(b.v);
          return <g key={b.name}><line x1={cx} y1={cy} x2={q.x} y2={q.y} stroke={b.color} strokeWidth="3"/><circle cx={q.x} cy={q.y} r="5" fill={b.color}/><text x={q.x+8} y={q.y-7} fill={b.color} fontSize="14" fontWeight="800">{b.name}</text></g>;
        })}
        {projected.map((p,i)=>{
          const x=cx+p.px*scale,y=cy-p.py*scale;
          const key=`${p.h},${p.k},${p.l}`;
          const active=key===selectedKey;
          const near=p.magnitude<=projected[Math.min(80,projected.length-1)].magnitude;
          const r=active?7:near?3.8:2.4;
          return <g key={key} className="reciprocalPoint" onClick={()=>onSelect?.(p.h,p.k,p.l)} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect?.(p.h,p.k,p.l);}}}>
            <circle cx={x} cy={y} r={r+5} fill="transparent"/>
            <circle cx={x} cy={y} r={r} fill={active?'#fbbf24':COLORS[(Math.abs(p.h)+Math.abs(p.k)+Math.abs(p.l)+i)%COLORS.length]} opacity={near||active ? .95 : .45} stroke={active?'#fff5c2':'none'} strokeWidth={active?2:0}/>
            {active&&<text x={x+9} y={y-8} fill="#ffe08a" fontSize="12" fontWeight="900">({p.h} {p.k} {p.l}) · d {p.d.toFixed(3)} Å</text>}
          </g>;
        })}
      </svg>
    </div>
    <p className="finePrint">Crystallographic reciprocal basis is shown without the 2π convention, so |G<sub>hkl</sub>| = 1/d<sub>hkl</sub>. This is a fixed projected view for fast browser interaction; click a reciprocal-lattice point to send its hkl to the Miller/XRD tools.</p>
  </div>;
}
