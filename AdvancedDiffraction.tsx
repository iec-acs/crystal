'use client';

import { useMemo, useState } from 'react';
import type { ParsedCif, Reflection } from '@/lib/crystal/types';
import { powderPattern } from '@/lib/crystal/xrd';

type Props={cif:ParsedCif};
const CU1=1.54056,CU2=1.54439;
const gauss=(x:number,mu:number,fwhm:number)=>Math.exp(-4*Math.log(2)*((x-mu)/Math.max(.002,fwhm))**2);

function broadened(refs:Reflection[], refs2:Reflection[]|undefined,sizeNm:number,strainPct:number,inst:number,max:number){
  const n=900,min=5,dx=(max-min)/(n-1);const y=new Float64Array(n);
  const add=(r:Reflection,weight:number,lambda:number)=>{
    const theta=r.twoTheta*Math.PI/360;
    const sizeRad=.9*lambda/(Math.max(2,sizeNm)*10*Math.max(.05,Math.cos(theta))); // Scherrer, L converted nm -> A
    const strainRad=4*(strainPct/100)*Math.tan(theta);
    const fwhm=Math.sqrt(inst*inst+(sizeRad*180/Math.PI)**2+(strainRad*180/Math.PI)**2);
    const lo=Math.max(0,Math.floor((r.twoTheta-4*fwhm-min)/dx)),hi=Math.min(n-1,Math.ceil((r.twoTheta+4*fwhm-min)/dx));
    for(let i=lo;i<=hi;i++){const x=min+i*dx;y[i]+=weight*r.intensity*gauss(x,r.twoTheta,fwhm);}
  };
  refs.forEach(r=>add(r,1,CU1));refs2?.forEach(r=>add(r,.5,CU2));
  const peak=Math.max(1,...y);return Array.from(y,(v,i)=>({x:min+i*dx,y:v/peak*100}));
}

export function AdvancedDiffraction({cif}:Props){
  const [sizeNm,setSizeNm]=useState(100);
  const [strain,setStrain]=useState(.05);
  const [inst,setInst]=useState(.12);
  const [doublet,setDoublet]=useState(true);
  const [max,setMax]=useState(80);
  const p1=useMemo(()=>cif.cell?powderPattern(cif.cell,cif.atoms,cif.spaceGroup,cif.symOps,CU1,max):[],[cif,max]);
  const p2=useMemo(()=>doublet&&cif.cell?powderPattern(cif.cell,cif.atoms,cif.spaceGroup,cif.symOps,CU2,max):undefined,[cif,doublet,max]);
  const profile=useMemo(()=>broadened(p1,p2,sizeNm,strain,inst,max),[p1,p2,sizeNm,strain,inst,max]);
  if(!cif.cell)return <div className="emptyState">A complete unit cell is required for advanced diffraction.</div>;
  const W=980,H=390,ml=55,mr=22,mt=24,mb=46,pw=W-ml-mr,ph=H-mt-mb,min=5;
  const X=(x:number)=>ml+(x-min)/(max-min)*pw,Y=(y:number)=>mt+(100-y)/100*ph;
  const path=profile.map((p,i)=>`${i?'L':'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const area=`${path} L${X(max)},${Y(0)} L${X(min)},${Y(0)} Z`;
  const strongest=[...p1].sort((a,b)=>b.intensity-a.intensity).slice(0,6);

  return <div className="advancedXrdLayout">
    <div className="advancedXrdPlot">
      <div className="advancedXrdTop"><div><span className="miniLabel">PROFILE SIMULATOR</span><h3>Peak broadening + Cu Kα doublet</h3></div><span className="diffractionPulse">LIVE PROFILE</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Broadened powder diffraction profile">
        <defs><linearGradient id="xrdFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fb7185" stopOpacity=".55"/><stop offset=".55" stopColor="#a78bfa" stopOpacity=".16"/><stop offset="1" stopColor="#22d3ee" stopOpacity="0"/></linearGradient><filter id="xrdGlow"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
        {[0,25,50,75,100].map(v=><g key={v}><line x1={ml} y1={Y(v)} x2={W-mr} y2={Y(v)} stroke="rgba(148,163,184,.12)"/><text x={ml-8} y={Y(v)+4} textAnchor="end" className="axisText">{v}</text></g>)}
        {Array.from({length:Math.floor(max/10)},(_,i)=>(i+1)*10).filter(v=>v>=10).map(v=><g key={v}><line x1={X(v)} y1={mt} x2={X(v)} y2={H-mb} stroke="rgba(148,163,184,.07)"/><text x={X(v)} y={H-16} textAnchor="middle" className="axisText">{v}°</text></g>)}
        <path d={area} fill="url(#xrdFill)"/><path d={path} fill="none" stroke="#ff7ea8" strokeWidth="2.3" filter="url(#xrdGlow)"/>
        {strongest.map(r=><g key={`${r.h}${r.k}${r.l}`}><circle cx={X(r.twoTheta)} cy={Y(r.intensity)} r="3.4" fill="#fde68a"/><text x={X(r.twoTheta)} y={Math.max(18,Y(r.intensity)-9)} textAnchor="middle" className="advPeakLabel">({r.h}{r.k}{r.l})</text></g>)}
        <text x={W/2} y={H-2} textAnchor="middle" className="axisTitle">2θ (degrees)</text>
      </svg>
    </div>
    <div className="advancedXrdControls">
      <label><span>Crystallite size <b>{sizeNm} nm</b></span><input type="range" min="10" max="500" step="5" value={sizeNm} onChange={e=>setSizeNm(Number(e.target.value))}/></label>
      <label><span>Microstrain <b>{strain.toFixed(2)}%</b></span><input type="range" min="0" max=".6" step=".01" value={strain} onChange={e=>setStrain(Number(e.target.value))}/></label>
      <label><span>Instrument FWHM <b>{inst.toFixed(2)}°</b></span><input type="range" min=".03" max=".5" step=".01" value={inst} onChange={e=>setInst(Number(e.target.value))}/></label>
      <label className="toggleLine"><input type="checkbox" checked={doublet} onChange={e=>setDoublet(e.target.checked)}/><span>Cu Kα1/Kα2 doublet</span></label>
      <label className="selectLine"><span>Max 2θ</span><select value={max} onChange={e=>setMax(Number(e.target.value))}><option value={60}>60°</option><option value={80}>80°</option><option value={100}>100°</option></select></label>
      <div className="featureStats"><div><span>Reflections</span><b>{p1.length}</b></div><div><span>Kα1</span><b>{CU1.toFixed(5)} Å</b></div><div><span>Kα2</span><b>{doublet?`${CU2.toFixed(5)} Å`:'off'}</b></div></div>
      <div className="scienceBoundary"><b>Advanced teaching profile, not Rietveld refinement.</b><span>Size broadening uses a Scherrer-style term and strain uses a simple Williamson-Hall-style term. Instrumental asymmetry, preferred orientation, exact form factors and refinement parameters are not modeled.</span></div>
    </div>
  </div>;
}
