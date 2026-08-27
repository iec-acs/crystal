'use client';

import { useEffect, useRef, useState } from 'react';

type Props={cifText:string; assembly:'AU'|'UNITCELL'|'SUPERCELL'; representation:'ball+stick'|'spacefill'|'licorice'};

export function NglViewer({cifText,assembly,representation}:Props){
  const host=useRef<HTMLDivElement>(null);
  const stageRef=useRef<any>(null);
  const [message,setMessage]=useState('Preparing 3D viewer…');

  useEffect(()=>{
    let mounted=true;
    let resize: (()=>void) | undefined;
    (async()=>{
      if(!host.current) return;
      const NGL:any=await import('ngl');
      if(!mounted||!host.current) return;
      const stage=new NGL.Stage(host.current,{backgroundColor:'#081427'});
      stageRef.current=stage;
      resize=()=>stage.handleResize();
      window.addEventListener('resize',resize);
      try{
        setMessage('Loading CIF…');
        const blob=new Blob([cifText],{type:'text/plain'});
        const comp=await stage.loadFile(blob,{ext:'cif'});
        comp.addRepresentation(representation,{assembly,colorScheme:'element',multipleBond:'symmetric'});
        comp.addRepresentation('unitcell',{colorValue:'#7dd3fc',radius:.08});
        comp.autoView(800);
        setMessage('');
      }catch(err){
        console.error(err);
        setMessage('NGL could not render this CIF. The parser panels below may still work.');
      }
    })();
    return()=>{
      mounted=false;
      if(resize) window.removeEventListener('resize',resize);
      try{stageRef.current?.dispose();}catch{}
      stageRef.current=null;
    };
  },[cifText,assembly,representation]);

  return <div className="viewerShell"><div ref={host} className="nglHost"/><div className="viewerBadge">{assembly==='AU'?'Asymmetric unit':assembly==='UNITCELL'?'Unit cell':'3×3×3 neighborhood'}</div>{message&&<div className="viewerMessage">{message}</div>}</div>;
}
