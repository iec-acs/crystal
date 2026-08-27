'use client';

import { useMemo, useState } from 'react';
import type { ParsedCif } from '@/lib/crystal/types';
import { cellVolume } from '@/lib/crystal/math';

type Props={cif:ParsedCif; onOpen:(tab:string)=>void; onAsk:(question:string)=>void};

type Lesson={title:string;tab:string;accent:string;prompt:(c:ParsedCif)=>string;check:(c:ParsedCif)=>string};
const lessons:Lesson[]=[
  {title:'1 · Read the crystal passport',tab:'Structure',accent:'cyan',prompt:c=>`Start with the unit cell. What should I notice about ${c.name||c.formula||'this structure'}?`,check:c=>c.cell?`Cell volume ≈ ${cellVolume(c.cell).toFixed(2)} Å³.`:'This CIF does not report a complete unit cell.'},
  {title:'2 · Decode symmetry',tab:'Symmetry',accent:'violet',prompt:c=>`Teach me how to read ${c.spaceGroup||'the reported space group'}${c.spaceGroupNumber?` (IT #${c.spaceGroupNumber})`:''} step by step.`,check:c=>`${c.symOps.length} symmetry operation${c.symOps.length===1?'':'s'} are currently available to the app (${c.symmetrySource}).`},
  {title:'3 · Connect planes to peaks',tab:'XRD + planes',accent:'rose',prompt:c=>`Teach me how Miller planes in ${c.formula||'this crystal'} connect to its powder XRD peak positions.`,check:()=>`Peak position follows Bragg geometry through d(hkl); intensity needs atomic positions and scattering.`},
  {title:'4 · Think in reciprocal space',tab:'Reciprocal',accent:'indigo',prompt:()=>`Explain reciprocal space from the direct cell using one intuitive analogy and one equation.`,check:()=>`A reciprocal vector G(hkl) has magnitude 1/d in the convention used here.`},
  {title:'5 · Explore external habit',tab:'Morphology',accent:'emerald',prompt:()=>`Explain why crystal morphology cannot be predicted from the unit cell alone, and how face growth rates control habit.`,check:()=>`Slow-growing faces persist and become prominent; growth conditions and surface energetics matter.`},
  {title:'6 · Read thermal motion carefully',tab:'Ellipsoids',accent:'fuchsia',prompt:()=>`Explain anisotropic displacement parameters, Uij, Ueq, and what thermal ellipsoids do and do not prove.`,check:c=>c.atoms.some(a=>a.uAniso||a.uIso!==undefined||a.bIso!==undefined)?`This CIF contains displacement information for ${c.atoms.filter(a=>a.uAniso||a.uIso!==undefined||a.bIso!==undefined).length} site(s).`:'This CIF does not report displacement parameters.'},
];

export function TeachingMode({cif,onOpen,onAsk}:Props){
  const [done,setDone]=useState<Set<number>>(new Set());
  const [active,setActive]=useState(0);
  const pct=Math.round(done.size/lessons.length*100);
  const lesson=lessons[active];
  const facts=useMemo(()=>[
    ['Formula',cif.formula||'not reported'],['Space group',cif.spaceGroup||'not reported'],['IT #',cif.spaceGroupNumber?.toString()||'—'],['Sites',String(cif.atoms.length)],['Symmetry source',cif.symmetrySource],['Temperature',cif.temperatureK?`${cif.temperatureK.toFixed(1)} K`:'not reported']
  ],[cif]);
  const mark=(i:number)=>setDone(s=>{const n=new Set(s);n.has(i)?n.delete(i):n.add(i);return n;});

  return <div className="teachingLayout">
    <div className="teachingRail">
      <div className="teachingProgress"><div><span>GUIDED TOUR</span><b>{pct}%</b></div><div className="progressTrack"><i style={{width:`${pct}%`}}/></div><small>{done.size}/{lessons.length} checkpoints marked complete</small></div>
      <div className="lessonList">{lessons.map((l,i)=><button key={l.title} className={`lessonButton ${active===i?'active':''} ${done.has(i)?'done':''}`} data-accent={l.accent} onClick={()=>setActive(i)}><span>{done.has(i)?'✓':i+1}</span><b>{l.title.replace(/^\d+ · /,'')}</b></button>)}</div>
      <div className="teachingFacts">{facts.map(([k,v])=><div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
    </div>
    <div className="teachingStage" data-accent={lesson.accent}>
      <div className="lessonGlow"/><span className="miniLabel">AI-GUIDED TEACHING MODE</span><h2>{lesson.title}</h2>
      <p className="teachingLead">Learn from the structure that is actually loaded. The deterministic checkpoint below comes from the CIF/app calculation; the AI prompt is optional.</p>
      <div className="checkpointCard"><span>DETERMINISTIC CHECKPOINT</span><b>{lesson.check(cif)}</b></div>
      <div className="teachingActions"><button className="primaryButton" onClick={()=>onOpen(lesson.tab)}>Open {lesson.tab} →</button><button className="softButton" onClick={()=>onAsk(lesson.prompt(cif))}>Ask Crystal AI to teach this →</button></div>
      <div className="reflectionPrompt"><span>YOUR CHECK</span><p>Can you explain the checkpoint in your own words before opening the AI explanation?</p><button className={done.has(active)?'completed':''} onClick={()=>mark(active)}>{done.has(active)?'✓ Marked complete':'Mark checkpoint complete'}</button></div>
      <div className="lessonNav"><button disabled={active===0} onClick={()=>setActive(a=>Math.max(0,a-1))}>← Previous</button><span>{active+1} / {lessons.length}</span><button disabled={active===lessons.length-1} onClick={()=>setActive(a=>Math.min(lessons.length-1,a+1))}>Next →</button></div>
    </div>
  </div>;
}
