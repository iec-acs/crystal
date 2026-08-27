'use client';

import { useEffect, useMemo, useRef } from 'react';
import { parseCif } from '@/lib/crystal/cif';
import { cellVectors, fractionalToCartesian } from '@/lib/crystal/math';
import { displayAtomsForAssembly, type ViewerAssembly } from '@/lib/crystal/ngl';
import type { Vec3 } from '@/lib/crystal/types';

type Props={cifText:string; assembly:ViewerAssembly; representation:'ball+stick'|'spacefill'|'licorice'};

type P={x:number;y:number;z:number;label:string;element:string};
type Edge=[number,number];

const COLORS:Record<string,string>={H:'#f8fafc',C:'#64748b',N:'#3b82f6',O:'#ef4444',F:'#84cc16',Na:'#8b5cf6',Mg:'#22c55e',Al:'#94a3b8',Si:'#f59e0b',P:'#f97316',S:'#eab308',Cl:'#22c55e',K:'#a855f7',Ca:'#10b981',Fe:'#f97316',Cu:'#fb923c',Zn:'#94a3b8',Br:'#991b1b',Ag:'#cbd5e1',I:'#7e22ce'};
const RADII:Record<string,number>={H:.31,C:.76,N:.71,O:.66,F:.57,Na:1.66,Mg:1.41,Al:1.21,Si:1.11,P:1.07,S:1.05,Cl:1.02,K:2.03,Ca:1.76,Fe:1.32,Cu:1.32,Zn:1.22,Br:1.2,Ag:1.45,I:1.39};

function color(el:string){return COLORS[el]||'#67e8f9'}
function radius(el:string){return RADII[el]||.9}
function dist(a:P,b:P){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)}

function rotate(p:Vec3,yaw:number,pitch:number):Vec3{
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
  const x1=p[0]*cy-p[2]*sy, z1=p[0]*sy+p[2]*cy;
  const y1=p[1]*cx-z1*sx, z2=p[1]*sx+z1*cx;
  return [x1,y1,z2];
}

export function StableCrystalViewer({cifText,assembly,representation}:Props){
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const drawRef=useRef<()=>void>(()=>{});
  const yaw=useRef(-.62),pitch=useRef(.48),zoom=useRef(1),drag=useRef(false),last=useRef<[number,number]>([0,0]);
  const cif=useMemo(()=>parseCif(cifText),[cifText]);

  const scene=useMemo(()=>{
    if(!cif.cell||!cif.atoms.length)return null;
    let atoms=displayAtomsForAssembly(cif,assembly);
    // Keep the interactive fallback responsive even for unusually large CIFs.
    const truncated=atoms.length>700;
    atoms=atoms.slice(0,700);
    const points:P[]=atoms.map(a=>{
      const sh=a.shift||[0,0,0] as Vec3;
      const [x,y,z]=fractionalToCartesian(cif.cell!,[a.x+sh[0],a.y+sh[1],a.z+sh[2]]);
      return {x,y,z,label:a.label,element:a.element};
    });

    const bonds:Edge[]=[];
    if(representation!=='spacefill'&&points.length<=450){
      for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
        const d=dist(points[i],points[j]);
        const cutoff=Math.min(2.4,(radius(points[i].element)+radius(points[j].element))*1.22);
        if(d>.3&&d<cutoff){bonds.push([i,j]);if(bonds.length>1800)break;}
      }
    }

    const [av,bv,cv]=cellVectors(cif.cell);
    const mult=assembly==='SUPERCELL'?2:1;
    const corners:Vec3[]=[];
    for(const i of [0,mult])for(const j of [0,mult])for(const k of [0,mult])corners.push([
      av[0]*i+bv[0]*j+cv[0]*k,
      av[1]*i+bv[1]*j+cv[1]*k,
      av[2]*i+bv[2]*j+cv[2]*k,
    ]);
    const cellEdges:Edge[]=[];
    for(let i=0;i<corners.length;i++)for(let j=i+1;j<corners.length;j++){
      const a=[i&4?mult:0,i&2?mult:0,i&1?mult:0], b=[j&4?mult:0,j&2?mult:0,j&1?mult:0];
      const diff=a.filter((v,n)=>v!==b[n]).length;
      if(diff===1)cellEdges.push([i,j]);
    }

    const all=[...points.map(p=>[p.x,p.y,p.z] as Vec3),...corners];
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(const p of all)for(let q=0;q<3;q++){min[q]=Math.min(min[q],p[q]);max[q]=Math.max(max[q],p[q]);}
    const center:Vec3=[(min[0]+max[0])/2,(min[1]+max[1])/2,(min[2]+max[2])/2];
    const span=Math.max(max[0]-min[0],max[1]-min[1],max[2]-min[2],1);
    return {points,bonds,corners,cellEdges,center,span,truncated};
  },[cif,assembly,representation]);

  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas||!scene)return;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    let observer:ResizeObserver|undefined;

    const draw=()=>{
      const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
      const W=Math.max(1,Math.round(rect.width*dpr)),H=Math.max(1,Math.round(rect.height*dpr));
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const w=rect.width,h=rect.height;
      const bg=ctx.createRadialGradient(w*.45,h*.35,20,w*.5,h*.5,Math.max(w,h)*.7);bg.addColorStop(0,'#123154');bg.addColorStop(.5,'#08192d');bg.addColorStop(1,'#050d19');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
      const scale=Math.min(w,h)*.66/scene.span*zoom.current;
      const project=(p:Vec3)=>{const q=rotate([p[0]-scene.center[0],p[1]-scene.center[1],p[2]-scene.center[2]],yaw.current,pitch.current);const persp=1/(1+q[2]/(scene.span*5));return {x:w/2+q[0]*scale*persp,y:h/2-q[1]*scale*persp,z:q[2],persp};};

      // Cell first.
      ctx.lineWidth=1.1;ctx.strokeStyle='rgba(125,211,252,.58)';
      for(const [i,j] of scene.cellEdges){const a=project(scene.corners[i]),b=project(scene.corners[j]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}

      const projected=scene.points.map((p,i)=>({...project([p.x,p.y,p.z]),i}));
      const byIndex=new Map(projected.map(p=>[p.i,p]));
      if(representation!=='spacefill'){
        ctx.lineCap='round';
        for(const [i,j] of scene.bonds){const a=byIndex.get(i),b=byIndex.get(j);if(!a||!b)continue;ctx.strokeStyle='rgba(186,220,244,.32)';ctx.lineWidth=representation==='licorice'?4:2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
      }

      projected.sort((a,b)=>a.z-b.z);
      for(const p of projected){const atom=scene.points[p.i];const base=representation==='spacefill'?radius(atom.element)*10:representation==='licorice'?5.5:7.5;const r=Math.max(2.3,base*p.persp*zoom.current);const g=ctx.createRadialGradient(p.x-r*.35,p.y-r*.4,1,p.x,p.y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.18,color(atom.element));g.addColorStop(1,'#07111d');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.2)';ctx.lineWidth=.7;ctx.stroke();}

      if(scene.truncated){ctx.fillStyle='rgba(251,191,36,.9)';ctx.font='11px system-ui';ctx.fillText('Display capped at 700 atoms for responsiveness',14,h-16);}
    };
    drawRef.current=draw;

    const down=(e:PointerEvent)=>{drag.current=true;last.current=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
    const move=(e:PointerEvent)=>{if(!drag.current)return;const dx=e.clientX-last.current[0],dy=e.clientY-last.current[1];last.current=[e.clientX,e.clientY];yaw.current+=dx*.009;pitch.current=Math.max(-1.45,Math.min(1.45,pitch.current+dy*.009));draw();};
    const up=(e:PointerEvent)=>{drag.current=false;try{canvas.releasePointerCapture(e.pointerId)}catch{}};
    const wheel=(e:WheelEvent)=>{e.preventDefault();zoom.current=Math.max(.35,Math.min(4,zoom.current*Math.exp(-e.deltaY*.001)));draw();};
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});
    observer=new ResizeObserver(draw);observer.observe(canvas);draw();
    return()=>{observer?.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('wheel',wheel);};
  },[scene,representation]);

  const resetAndRedraw=()=>{yaw.current=-.62;pitch.current=.48;zoom.current=1;drawRef.current();};

  if(!scene)return <div className="viewerShell"><div className="viewerMessage">A complete unit cell and fractional atom coordinates are required for 3D rendering.</div></div>;
  return <div className="viewerShell stableViewer"><canvas ref={canvasRef} className="stableCanvas"/><div className="viewerBadge">{assembly==='AU'?'Asymmetric unit':assembly==='UNITCELL'?'Unit cell':'2×2×2 packing'} · Stable 3D</div><button type="button" className="viewerReset" onClick={resetAndRedraw}>Reset view</button><div className="viewerHint">drag to rotate · wheel to zoom</div></div>;
}
