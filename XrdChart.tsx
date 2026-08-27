'use client';

import type { Reflection } from '@/lib/crystal/types';

type Props={
  reflections:Reflection[];
  selected?:Reflection;
  onSelect:(r:Reflection)=>void;
  maxTwoTheta:number;
};

const COLORS=['#22d3ee','#60a5fa','#a78bfa','#f472b6','#fbbf24','#34d399'];

export function XrdChart({reflections,selected,onSelect,maxTwoTheta}:Props){
  const W=960,H=340,ml=58,mr=24,mt=34,mb=52,pw=W-ml-mr,ph=H-mt-mb;
  const x=(v:number)=>ml+(v/maxTwoTheta)*pw;
  const y=(v:number)=>mt+(100-v)/100*ph;
  const baseline=y(0);
  const strongest=[...reflections].sort((a,b)=>b.intensity-a.intensity).slice(0,8);
  const labelKeys=new Set(strongest.map(r=>`${r.h},${r.k},${r.l},${r.twoTheta.toFixed(4)}`));

  return <div>
    <div style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'center',margin:'0 0 10px'}}>
      <span style={{padding:'7px 10px',borderRadius:999,background:'#10243d',border:'1px solid #294765',fontSize:11,fontWeight:900,color:'#b8efff'}}>
        {reflections.length} calculated peak{reflections.length===1?'':'s'}
      </span>
      <span style={{fontSize:11,color:'#8fa9c5'}}>Click a stick or peak card to select its Miller plane.</span>
    </div>

    <div className="chartFrame" style={{minHeight:340}}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Approximate powder XRD pattern with ${reflections.length} calculated peaks`} style={{minHeight:320}}>
        <rect x={ml} y={mt} width={pw} height={ph} rx="8" fill="rgba(3,11,21,.26)"/>

        {[0,20,40,60,80,100].map(v=><g key={`y-${v}`}>
          <line x1={ml} y1={y(v)} x2={ml+pw} y2={y(v)} stroke="rgba(148,163,184,.13)" strokeWidth="1"/>
          <text x={ml-10} y={y(v)+4} textAnchor="end" className="axisText">{v}</text>
        </g>)}

        {Array.from({length:Math.floor(maxTwoTheta/10)},(_,i)=>(i+1)*10).map(v=><g key={`x-${v}`}>
          <line x1={x(v)} y1={mt} x2={x(v)} y2={baseline} stroke="rgba(148,163,184,.09)" strokeWidth="1"/>
          <text x={x(v)} y={H-18} textAnchor="middle" className="axisText">{v}°</text>
        </g>)}

        <line x1={ml} y1={baseline} x2={ml+pw} y2={baseline} stroke="#6b8aa8" strokeWidth="1.5"/>

        {reflections.map((r,i)=>{
          const active=!!selected&&r.h===selected.h&&r.k===selected.k&&r.l===selected.l&&Math.abs(r.twoTheta-selected.twoTheta)<.001;
          const px=x(r.twoTheta);
          const py=y(r.intensity);
          const barW=active?8:Math.max(4,4+2*r.intensity/100);
          const key=`${r.h},${r.k},${r.l},${r.twoTheta.toFixed(4)}`;
          const showLabel=labelKeys.has(key);
          const color=active?'#fbbf24':COLORS[i%COLORS.length];
          return <g key={key} onClick={()=>onSelect(r)} className="peakHit" tabIndex={0} role="button" aria-label={`Peak ${r.h} ${r.k} ${r.l} at ${r.twoTheta.toFixed(2)} degrees`} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(r);}}}>
            <rect x={px-barW/2} y={py} width={barW} height={Math.max(3,baseline-py)} rx={barW/2} fill={color}/>
            <circle cx={px} cy={py} r={active?6:4} fill={color} stroke={active?'#fff5c2':'#071526'} strokeWidth={active?2:1}/>
            <rect x={px-8} y={mt} width="16" height={ph} fill="transparent"/>
            {showLabel&&<text x={px} y={Math.max(mt+12,py-9)} textAnchor="middle" style={{fontSize:10,fill:active?'#ffe08a':'#b9d7ef',fontWeight:800}}>
              ({r.h}{r.k}{r.l})
            </text>}
          </g>;
        })}

        <text x={W/2} y={H-2} textAnchor="middle" className="axisTitle">2θ (degrees)</text>
        <text x="16" y={H/2} transform={`rotate(-90 16 ${H/2})`} textAnchor="middle" className="axisTitle">Relative intensity</text>
      </svg>
    </div>

    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:8,marginTop:10}}>
      {strongest.map((r,i)=>{
        const active=!!selected&&r.h===selected.h&&r.k===selected.k&&r.l===selected.l&&Math.abs(r.twoTheta-selected.twoTheta)<.001;
        return <button key={`card-${r.h}-${r.k}-${r.l}-${r.twoTheta}`} type="button" onClick={()=>onSelect(r)} style={{textAlign:'left',padding:'10px 11px',borderRadius:12,border:active?'1px solid #fbbf24':'1px solid #1f3d58',background:active?'rgba(251,191,36,.10)':'#08192c',color:'#eaf6ff',cursor:'pointer'}}>
          <b style={{display:'block',fontSize:14,color:active?'#fbbf24':COLORS[i%COLORS.length]}}>({r.h} {r.k} {r.l}) · {r.twoTheta.toFixed(2)}°</b>
          <span style={{display:'block',marginTop:4,fontSize:11,color:'#8fa9c5'}}>d {r.d.toFixed(4)} Å · Irel {r.intensity.toFixed(1)}</span>
        </button>;
      })}
    </div>
  </div>;
}
