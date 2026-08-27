'use client';

import { useEffect, useRef, useState } from 'react';
import { parseCif } from '@/lib/crystal/cif';
import { cifToNglPdb } from '@/lib/crystal/ngl';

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
      try{
        setMessage('Preparing crystallographic coordinates…');
        const parsed=parseCif(cifText);
        const pdb=cifToNglPdb(parsed);
        if(!pdb) throw new Error('A complete unit cell and fractional atom coordinates are required for 3D rendering.');

        const NGL:any=await import('ngl');
        if(!mounted||!host.current) return;
        const stage=new NGL.Stage(host.current,{backgroundColor:'#081427'});
        stageRef.current=stage;
        resize=()=>stage.handleResize();
        window.addEventListener('resize',resize);

        setMessage('Loading 3D structure…');
        // NGL's native CIF reader is mmCIF-oriented. Feed it a locally generated
        // crystallographic PDB so standard small-molecule CIF fractional sites
        // render reliably while CRYST1 preserves cell + space group metadata.
        const blob=new Blob([pdb],{type:'text/plain'});
        const comp:any=await stage.loadFile(blob,{ext:'pdb'});
        if(!comp) throw new Error('NGL returned no structure component.');
        comp.addRepresentation(representation,{assembly,colorScheme:'element',multipleBond:'symmetric'});
        comp.addRepresentation('unitcell',{colorValue:'#7dd3fc',radius:.08});
        comp.autoView(800);
        if(mounted)setMessage('');
      }catch(err){
        console.error('Crystal AI NGL viewer error:',err);
        if(mounted){
          const detail=err instanceof Error?err.message:String(err);
          setMessage(`3D viewer could not render this structure. ${detail}`);
        }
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
