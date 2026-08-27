'use client';

import { useEffect, useRef, useState } from 'react';
import { parseCif } from '@/lib/crystal/cif';
import { cifToNglPdb, type ViewerAssembly } from '@/lib/crystal/ngl';

type Props={cifText:string; assembly:ViewerAssembly; representation:'ball+stick'|'spacefill'|'licorice'};

export function NglViewer({cifText,assembly,representation}:Props){
  const host=useRef<HTMLDivElement>(null);
  const stageRef=useRef<any>(null);
  const componentRef=useRef<any>(null);
  const moleculeRepRef=useRef<any>(null);
  const generationRef=useRef(0);
  const latestRepresentation=useRef(representation);
  const [message,setMessage]=useState('Preparing 3D viewer…');

  latestRepresentation.current=representation;

  // Create exactly one WebGL/NGL Stage for the lifetime of this component.
  // Assembly/representation changes no longer dispose/recreate the WebGL context.
  useEffect(()=>{
    let cancelled=false;
    let observer:ResizeObserver|undefined;
    (async()=>{
      if(!host.current) return;
      try{
        const NGL:any=await import('ngl');
        if(cancelled||!host.current) return;
        const stage=new NGL.Stage(host.current,{backgroundColor:'#081427',quality:'medium'});
        stageRef.current=stage;
        try{stage.setImpostor(true);}catch{}
        try{stage.setQuality('medium');}catch{}
        observer=new ResizeObserver(()=>{try{stage.handleResize();}catch{}});
        observer.observe(host.current);
        stage.handleResize();
      }catch(err){
        console.error('Crystal AI NGL initialization error:',err);
        if(!cancelled)setMessage(`3D viewer could not initialize. ${err instanceof Error?err.message:String(err)}`);
      }
    })();
    return()=>{
      cancelled=true;
      observer?.disconnect();
      generationRef.current++;
      try{stageRef.current?.dispose();}catch{}
      stageRef.current=null;componentRef.current=null;moleculeRepRef.current=null;
    };
  },[]);

  // Reload only the molecular component when the CIF or packing mode changes.
  // Do not recreate the Stage/WebGL canvas.
  useEffect(()=>{
    const generation=++generationRef.current;
    let cancelled=false;
    (async()=>{
      try{
        setMessage('Preparing crystallographic coordinates…');
        const parsed=parseCif(cifText);
        const pdb=cifToNglPdb(parsed,assembly);
        if(!pdb) throw new Error('A complete unit cell and fractional atom coordinates are required for 3D rendering.');

        // Stage import/initialization may still be resolving on the first render.
        for(let n=0;n<80&&!stageRef.current;n++) await new Promise(r=>setTimeout(r,25));
        const stage=stageRef.current;
        if(!stage||cancelled||generation!==generationRef.current)return;

        setMessage('Loading 3D structure…');
        stage.removeAllComponents();
        componentRef.current=null;moleculeRepRef.current=null;
        const blob=new Blob([pdb],{type:'text/plain'});
        const comp:any=await stage.loadFile(blob,{ext:'pdb',name:`Crystal AI ${assembly}`});
        if(!comp||cancelled||generation!==generationRef.current)return;
        componentRef.current=comp;
        moleculeRepRef.current=comp.addRepresentation(latestRepresentation.current,{colorScheme:'element',multipleBond:'symmetric'});
        comp.addRepresentation('unitcell',{colorValue:'#7dd3fc',radius:.06});
        comp.autoView(450);
        if(!cancelled)setMessage('');
      }catch(err){
        console.error('Crystal AI NGL viewer error:',err);
        if(!cancelled&&generation===generationRef.current){
          setMessage(`3D viewer could not render this structure. ${err instanceof Error?err.message:String(err)}`);
        }
      }
    })();
    return()=>{cancelled=true;};
  },[cifText,assembly]);

  // Representation changes are cheap: replace only the molecular representation.
  useEffect(()=>{
    const comp=componentRef.current;
    if(!comp)return;
    try{
      if(moleculeRepRef.current) comp.removeRepresentation(moleculeRepRef.current);
      moleculeRepRef.current=comp.addRepresentation(representation,{colorScheme:'element',multipleBond:'symmetric'});
    }catch(err){console.error('Crystal AI representation update error:',err);}
  },[representation]);

  const resetView=()=>{
    try{componentRef.current?.autoView(350);}catch{}
    try{stageRef.current?.handleResize();}catch{}
  };

  return <div className="viewerShell">
    <div ref={host} className="nglHost"/>
    <div className="viewerBadge">{assembly==='AU'?'Asymmetric unit':assembly==='UNITCELL'?'Unit cell':'2×2×2 packing'}</div>
    <button type="button" className="viewerReset" onClick={resetView}>Reset view</button>
    {message&&<div className="viewerMessage">{message}</div>}
  </div>;
}
