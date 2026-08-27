'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Cell, Vec3 } from '@/lib/crystal/types';
import { cellVectors } from '@/lib/crystal/math';

type Props={cell?:Cell; crystalSystem?:string};
type Face={idx:number[];fill:string;label:string};

const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
function rotate(p:Vec3,yaw:number,pitch:number):Vec3{
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
  const x=p[0]*cy-p[2]*sy,z=p[0]*sy+p[2]*cy;
  return [x,p[1]*cx-z*sx,p[1]*sx+z*cx];
}

export function MorphologyExplorer({cell,crystalSystem}:Props){
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const [aFace,setAFace]=useState(1);
  const [bFace,setBFace]=useState(1);
  const [cFace,setCFace]=useState(1);
  const [auto,setAuto]=useState(true);
  const yaw=useRef(.52),pitch=useRef(.42),drag=useRef(false),last=useRef<[number,number]>([0,0]);

  const shape=useMemo(()=>{
    if(!cell)return null;
    const mx=Math.max(cell.a,cell.b,cell.c,1);
    // Larger persistence value means the corresponding pair of faces remains farther from the center.
    // Use the real unit-cell basis so non-orthogonal alpha/beta/gamma remain visible in the sandbox.
    const [av0,bv0,cv0]=cellVectors(cell);
    const sv=(v:Vec3,f:number):Vec3=>[v[0]/mx*f,v[1]/mx*f,v[2]/mx*f];
    const av=sv(av0,clamp(aFace,.35,1.8)),bv=sv(bv0,clamp(bFace,.35,1.8)),cv=sv(cv0,clamp(cFace,.35,1.8));
    const corner=(ia:number,ib:number,ic:number):Vec3=>[
      (ia*av[0]+ib*bv[0]+ic*cv[0])*.5,
      (ia*av[1]+ib*bv[1]+ic*cv[1])*.5,
      (ia*av[2]+ib*bv[2]+ic*cv[2])*.5,
    ];
    const v:Vec3[]=[corner(-1,-1,-1),corner(1,-1,-1),corner(1,1,-1),corner(-1,1,-1),corner(-1,-1,1),corner(1,-1,1),corner(1,1,1),corner(-1,1,1)];
    const ax=Math.hypot(...av),by=Math.hypot(...bv),cz=Math.hypot(...cv);
    const f:Face[]=[
      {idx:[0,1,2,3],fill:'rgba(34,211,238,.34)',label:'(001)'},
      {idx:[4,5,6,7],fill:'rgba(167,139,250,.32)',label:'(00-1)'},
      {idx:[0,1,5,4],fill:'rgba(52,211,153,.30)',label:'(010)'},
      {idx:[3,2,6,7],fill:'rgba(251,191,36,.25)',label:'(0-10)'},
      {idx:[0,3,7,4],fill:'rgba(244,114,182,.28)',label:'(100)'},
      {idx:[1,2,6,5],fill:'rgba(96,165,250,.30)',label:'(-100)'},
    ];
    return {v,f,ax,by,cz};
  },[cell,aFace,bFace,cFace]);

  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas||!shape)return;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    let raf=0,lastT=performance.now();
    const draw=(now:number)=>{
      const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
      const W=Math.max(1,Math.round(rect.width*dpr)),H=Math.max(1,Math.round(rect.height*dpr));
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
      ctx.setTransform(dpr,0,0,dpr,0,0);const w=rect.width,h=rect.height;
      if(auto&&!drag.current){const dt=Math.min(.05,(now-lastT)/1000);yaw.current+=dt*.22;}lastT=now;
      const bg=ctx.createRadialGradient(w*.46,h*.38,10,w*.5,h*.5,Math.max(w,h)*.65);bg.addColorStop(0,'#143451');bg.addColorStop(.52,'#0b1b31');bg.addColorStop(1,'#070d1b');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
      const pr=shape.v.map(p=>{const q=rotate(p,yaw.current,pitch.current),persp=1/(1+q[2]*.12);return {x:w/2+q[0]*Math.min(w,h)*.31*persp,y:h/2-q[1]*Math.min(w,h)*.31*persp,z:q[2]};});
      const faces=shape.f.map(f=>({...f,z:f.idx.reduce((s,i)=>s+pr[i].z,0)/f.idx.length})).sort((a,b)=>a.z-b.z);
      for(const f of faces){ctx.beginPath();f.idx.forEach((i,n)=>n?ctx.lineTo(pr[i].x,pr[i].y):ctx.moveTo(pr[i].x,pr[i].y));ctx.closePath();ctx.fillStyle=f.fill;ctx.fill();ctx.strokeStyle='rgba(190,235,255,.48)';ctx.lineWidth=1.2;ctx.stroke();}
      ctx.fillStyle='#d8f6ff';ctx.font='800 11px system-ui';ctx.fillText(`${crystalSystem||'crystal'} habit sandbox`,14,21);
      ctx.fillStyle='#7899b8';ctx.font='10px system-ui';ctx.fillText('drag to rotate · face persistence controls aspect ratio',14,h-13);
      raf=requestAnimationFrame(draw);
    };
    const down=(e:PointerEvent)=>{drag.current=true;last.current=[e.clientX,e.clientY];canvas.setPointerCapture?.(e.pointerId)};
    const move=(e:PointerEvent)=>{if(!drag.current)return;const [x,y]=last.current;yaw.current+=(e.clientX-x)*.008;pitch.current=clamp(pitch.current+(e.clientY-y)*.008,-1.2,1.2);last.current=[e.clientX,e.clientY];};
    const up=()=>{drag.current=false};
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);raf=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(raf);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up)};
  },[shape,auto,crystalSystem]);

  if(!cell)return <div className="emptyState">A complete unit cell is required for the morphology sandbox.</div>;
  const aspect=`${shape!.ax.toFixed(2)} : ${shape!.by.toFixed(2)} : ${shape!.cz.toFixed(2)}`;
  return <div className="morphologyLayout">
    <div className="morphCanvasShell"><canvas ref={canvasRef}/><button className="motionToggle" onClick={()=>setAuto(v=>!v)}>{auto?'Pause rotation':'Resume rotation'}</button></div>
    <div className="morphControls">
      <div className="morphMetric"><span>Habit aspect proxy</span><b>{aspect}</b><small>a : b : c persistence</small></div>
      <label><span>a-face persistence <b>{aFace.toFixed(2)}</b></span><input type="range" min="0.35" max="1.8" step="0.05" value={aFace} onChange={e=>setAFace(Number(e.target.value))}/></label>
      <label><span>b-face persistence <b>{bFace.toFixed(2)}</b></span><input type="range" min="0.35" max="1.8" step="0.05" value={bFace} onChange={e=>setBFace(Number(e.target.value))}/></label>
      <label><span>c-face persistence <b>{cFace.toFixed(2)}</b></span><input type="range" min="0.35" max="1.8" step="0.05" value={cFace} onChange={e=>setCFace(Number(e.target.value))}/></label>
      <div className="morphPresets"><button onClick={()=>{setAFace(1);setBFace(1);setCFace(1)}}>Block</button><button onClick={()=>{setAFace(1.25);setBFace(1.25);setCFace(.45)}}>Plate</button><button onClick={()=>{setAFace(.55);setBFace(.55);setCFace(1.55)}}>Needle</button></div>
      <div className="scienceBoundary"><b>Habit sandbox, not morphology prediction.</b><span>Real equilibrium/growth morphology needs face-specific surface or attachment energies and experimental conditions. These controls teach how relative face persistence changes external habit.</span></div>
    </div>
  </div>;
}
