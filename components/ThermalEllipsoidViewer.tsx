'use client';

import { useMemo, useState } from 'react';
import type { AnisotropicU, ParsedCif } from '@/lib/crystal/types';

type Props={cif:ParsedCif};
type Ellipsoid={label:string;element:string;x:number;y:number;z:number;uEq:number;axes:[number,number,number];anisotropic:boolean};

const B_TO_U=1/(8*Math.PI*Math.PI);

function eigenvaluesSymmetric(u:AnisotropicU):[number,number,number]{
  // Jacobi diagonalization: small, deterministic, dependency-free and sufficient for an ADP teaching view.
  const a=[[u.u11,u.u12,u.u13],[u.u12,u.u22,u.u23],[u.u13,u.u23,u.u33]].map(r=>r.slice());
  for(let iter=0;iter<24;iter++){
    let p=0,q=1,max=Math.abs(a[0][1]);
    for(const [i,j] of [[0,2],[1,2]] as const){const v=Math.abs(a[i][j]);if(v>max){max=v;p=i;q=j;}}
    if(max<1e-10)break;
    const phi=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]);const c=Math.cos(phi),s=Math.sin(phi);
    const app=c*c*a[p][p]-2*s*c*a[p][q]+s*s*a[q][q];
    const aqq=s*s*a[p][p]+2*s*c*a[p][q]+c*c*a[q][q];
    for(let k=0;k<3;k++)if(k!==p&&k!==q){const akp=a[k][p],akq=a[k][q];a[k][p]=a[p][k]=c*akp-s*akq;a[k][q]=a[q][k]=s*akp+c*akq;}
    a[p][p]=app;a[q][q]=aqq;a[p][q]=a[q][p]=0;
  }
  return [a[0][0],a[1][1],a[2][2]].map(v=>Math.max(0,v)).sort((x,y)=>y-x) as [number,number,number];
}

function atomColor(el:string){return ({H:'#f8fafc',C:'#94a3b8',N:'#60a5fa',O:'#fb7185',Na:'#a78bfa',Cl:'#34d399',S:'#fbbf24',P:'#fb923c',Fe:'#f97316',Cu:'#f59e0b'} as Record<string,string>)[el]||'#67e8f9'}

export function ThermalEllipsoidViewer({cif}:Props){
  const [scale,setScale]=useState(1.55);
  const [showIso,setShowIso]=useState(true);
  const ellipsoids=useMemo<Ellipsoid[]>(()=>cif.atoms.map(a=>{
    if(a.uAniso){const axes=eigenvaluesSymmetric(a.uAniso).map(v=>Math.sqrt(v)) as [number,number,number];return {label:a.label,element:a.element,x:a.x,y:a.y,z:a.z,uEq:(a.uAniso.u11+a.uAniso.u22+a.uAniso.u33)/3,axes,anisotropic:true};}
    const u=a.uIso ?? (a.bIso!==undefined?a.bIso*B_TO_U:undefined);
    if(u===undefined)return null;
    const r=Math.sqrt(Math.max(0,u));return {label:a.label,element:a.element,x:a.x,y:a.y,z:a.z,uEq:u,axes:[r,r,r],anisotropic:false};
  }).filter(Boolean) as Ellipsoid[],[cif]);
  const aniso=ellipsoids.filter(e=>e.anisotropic).length;
  const visible=showIso?ellipsoids:ellipsoids.filter(e=>e.anisotropic);
  const maxAxis=Math.max(.05,...visible.flatMap(e=>e.axes));

  if(!ellipsoids.length)return <div className="ellipsoidEmpty"><div className="ellipsoidGhost"><span/><span/><span/></div><h3>No displacement parameters in this CIF</h3><p>Crystal AI looked for anisotropic U<sub>ij</sub>/B<sub>ij</sub> loops and isotropic U/B values. It will not invent thermal motion when the CIF does not report it.</p><small>Load a refined CIF containing <code>_atom_site_aniso_U_11</code>… fields to activate anisotropic ellipsoids.</small></div>;

  return <div className="ellipsoidLayout">
    <div className="ellipsoidPlot">
      <div className="ellipsoidGrid"/>
      <svg viewBox="0 0 720 470" role="img" aria-label="Projected atomic displacement ellipsoids">
        {visible.slice().sort((a,b)=>a.z-b.z).map((e,i)=>{
          const cx=60+e.x*600,cy=410-e.y*350;
          const rx=9+48*(e.axes[0]/maxAxis)*scale/1.55,ry=9+48*(e.axes[1]/maxAxis)*scale/1.55;
          return <g key={`${e.label}-${i}`} className="ellipsoidGlyph" style={{animationDelay:`${(i%12)*45}ms`}}>
            <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={atomColor(e.element)} fillOpacity={e.anisotropic ? .26 : .14} stroke={atomColor(e.element)} strokeWidth={e.anisotropic?2.2:1.2}/>
            <line x1={cx-rx} y1={cy} x2={cx+rx} y2={cy} stroke={atomColor(e.element)} strokeOpacity=".32"/>
            <line x1={cx} y1={cy-ry} x2={cx} y2={cy+ry} stroke={atomColor(e.element)} strokeOpacity=".32"/>
            <circle cx={cx} cy={cy} r="3.2" fill="#071526" stroke={atomColor(e.element)}/>
            <text x={cx+rx+5} y={cy+4} className="ellipsoidLabel">{e.label}</text>
          </g>;
        })}
        <text x="18" y="26" className="ellipsoidAxis">fractional x-y projection · z controls draw order</text>
      </svg>
    </div>
    <div className="ellipsoidSide">
      <div className="featureStats ellipsoidStats"><div><span>ADP sites</span><b>{ellipsoids.length}</b></div><div><span>Anisotropic</span><b>{aniso}</b></div><div><span>Isotropic only</span><b>{ellipsoids.length-aniso}</b></div></div>
      <label className="sliderLabel"><span>Display scale <b>{scale.toFixed(2)}×</b></span><input type="range" min=".7" max="2.6" step=".05" value={scale} onChange={e=>setScale(Number(e.target.value))}/></label>
      <label className="toggleLine"><input type="checkbox" checked={showIso} onChange={e=>setShowIso(e.target.checked)}/><span>Show isotropic U/B sites too</span></label>
      <div className="ellipsoidList">{ellipsoids.slice(0,18).map(e=><div key={e.label}><b>{e.label}</b><span>{e.anisotropic?'Uij':'Uiso/Biso'}</span><small>Ueq {e.uEq.toFixed(4)} Å²</small></div>)}</div>
      <div className="scienceBoundary"><b>Teaching projection, not ORTEP output.</b><span>Principal U values are extracted deterministically, but this compact x-y projection is not a publication-grade crystallographic probability ellipsoid renderer.</span></div>
    </div>
  </div>;
}
