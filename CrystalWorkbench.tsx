'use client';

import { useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { parseCif } from '@/lib/crystal/cif';
import { cellVolume, dSpacing } from '@/lib/crystal/math';
import { powderPattern } from '@/lib/crystal/xrd';
import { cifChecks } from '@/lib/crystal/doctor';
import type { CodRecord, Reflection } from '@/lib/crystal/types';
import { reciprocalMetrics } from '@/lib/crystal/reciprocal';
import { hydrogenBonds } from '@/lib/crystal/hbond';
import { wyckoffSites } from '@/lib/crystal/wyckoff';
import { NglViewer } from './NglViewer';
import { StableCrystalViewer } from './StableCrystalViewer';
import { XrdChart } from './XrdChart';
import { MillerPlane } from './MillerPlane';
import { ReciprocalLattice } from './ReciprocalLattice';
import { HydrogenBondExplorer } from './HydrogenBondExplorer';
import { WyckoffExplorer } from './WyckoffExplorer';
import { PolymorphCompare } from './PolymorphCompare';
import { CodSearch } from './CodSearch';
import { LiteratureRag } from './LiteratureRag';
import { MorphologyExplorer } from './MorphologyExplorer';
import { ThermalEllipsoidViewer } from './ThermalEllipsoidViewer';
import { AdvancedDiffraction } from './AdvancedDiffraction';
import { TeachingMode } from './TeachingMode';
import { canonicalSiteUrl, getSupabase, supabaseConfigured } from '@/lib/supabase/client';

const DEFAULT_CIF=`data_NaCl
_chemical_name_common 'Sodium chloride'
_chemical_formula_sum 'Na Cl'
_cell_length_a 5.6402
_cell_length_b 5.6402
_cell_length_c 5.6402
_cell_angle_alpha 90
_cell_angle_beta 90
_cell_angle_gamma 90
_cell_formula_units_Z 4
_space_group_name_H-M_alt 'F m -3 m'
_space_group_IT_number 225
_diffrn_ambient_temperature 298
loop_
_atom_site_label
_atom_site_type_symbol
_atom_site_symmetry_multiplicity
_atom_site_Wyckoff_symbol
_atom_site_site_symmetry_symbol
_atom_site_fract_x
_atom_site_fract_y
_atom_site_fract_z
_atom_site_occupancy
Na1 Na 4 a m-3m 0 0 0 1
Cl1 Cl 4 b m-3m 0.5 0.5 0.5 1`;

const tabs=['Structure','Symmetry','XRD + planes','Advanced XRD','Reciprocal','H-bonds','Wyckoff','Morphology','Ellipsoids','Structure compare','Literature RAG','CIF Doctor','Crystal AI','Teaching'] as const;
const tabTheme:Record<(typeof tabs)[number],string>={
  'Structure':'cyan','Symmetry':'violet','XRD + planes':'rose','Advanced XRD':'magenta','Reciprocal':'indigo','H-bonds':'teal','Wyckoff':'amber','Morphology':'emerald','Ellipsoids':'fuchsia','Structure compare':'orange','Literature RAG':'sky','CIF Doctor':'lime','Crystal AI':'purple','Teaching':'gold'
};
type Tab=typeof tabs[number];

function fmt(v:number|undefined,d=3){return v===undefined?'—':v.toFixed(d)}

export function CrystalWorkbench(){
  const [cifText,setCifText]=useState(DEFAULT_CIF);
  const [fileName,setFileName]=useState('NaCl example.cif');
  const [tab,setTab]=useState<Tab>('Structure');
  const [assembly,setAssembly]=useState<'AU'|'UNITCELL'|'SUPERCELL'>('UNITCELL');
  const [repr,setRepr]=useState<'ball+stick'|'spacefill'|'licorice'>('ball+stick');
  const [renderer,setRenderer]=useState<'stable'|'ngl'>('stable');
  const [h,setH]=useState(1),[k,setK]=useState(1),[l,setL]=useState(1);
  const [wavelength,setWavelength]=useState(1.5406);
  const [maxTwoTheta,setMaxTwoTheta]=useState(70);
  const [selected,setSelected]=useState<Reflection|undefined>();
  const [question,setQuestion]=useState('Explain the selected reflection and what I should notice in the structure.');
  const [answer,setAnswer]=useState('');
  const [aiBusy,setAiBusy]=useState(false);
  const [email,setEmail]=useState('');
  const [user,setUser]=useState<User|null>(null);
  const [cloudMessage,setCloudMessage]=useState('');
  const [savedProjectId,setSavedProjectId]=useState<string|undefined>();
  const [savedStructureId,setSavedStructureId]=useState<string|undefined>();
  const [shared,setShared]=useState(false);
  const [sourceMeta,setSourceMeta]=useState<{type:'upload'|'example'|'external';id?:string;url?:string}>({type:'example'});

  const cif=useMemo(()=>parseCif(cifText),[cifText]);
  const checks=useMemo(()=>cifChecks(cif),[cif]);
  const reflections=useMemo(()=>cif.cell?powderPattern(cif.cell,cif.atoms,cif.spaceGroup,cif.symOps,wavelength,maxTwoTheta):[],[cif,wavelength,maxTwoTheta]);
  const matching=useMemo(()=>reflections.find(r=>r.h===h&&r.k===k&&r.l===l),[reflections,h,k,l]);
  const reciprocal=useMemo(()=>cif.cell?reciprocalMetrics(cif.cell):undefined,[cif.cell]);
  const hBonds=useMemo(()=>hydrogenBonds(cif),[cif]);
  const wySites=useMemo(()=>wyckoffSites(cif),[cif]);

  useEffect(()=>{if(matching)setSelected(matching)},[matching]);
  useEffect(()=>{
    const sb=getSupabase(); if(!sb)return;
    sb.auth.getSession().then(({data,error})=>{
      if(error)setCloudMessage(`Auth: ${error.message}`);
      setUser(data.session?.user??null);
    });
    const {data}=sb.auth.onAuthStateChange((event,session)=>{
      setUser(session?.user??null);
      if(event==='SIGNED_IN')setCloudMessage('Signed in successfully.');
      if(event==='SIGNED_OUT')setCloudMessage('Signed out.');
    });
    return()=>data.subscription.unsubscribe();
  },[]);

  const loadFile=async(file:File)=>{
    if(!file.name.toLowerCase().endsWith('.cif')){setCloudMessage('Please choose a .cif file.');return;}
    if(file.size>2_000_000){setCloudMessage('For v0.3, keep CIF files below 2 MB.');return;}
    const text=await file.text();
    setCifText(text);setFileName(file.name);setSelected(undefined);setSavedProjectId(undefined);setSavedStructureId(undefined);setShared(false);setSourceMeta({type:'upload'});setTab('Structure');setCloudMessage('CIF loaded locally — nothing uploaded.');
  };
  const loadExample=async(name:'nacl'|'urea')=>{
    const res=await fetch(`/examples/${name}.cif`);const text=await res.text();setCifText(text);setFileName(`${name}.cif`);setSelected(undefined);setSavedProjectId(undefined);setSavedStructureId(undefined);setShared(false);setSourceMeta({type:'example',id:name});setTab('Structure');
  };
  const choosePeak=(r:Reflection)=>{setSelected(r);setH(r.h);setK(r.k);setL(r.l);};
  const chooseReciprocal=(hh:number,kk:number,ll:number)=>{setH(hh);setK(kk);setL(ll);const hit=reflections.find(r=>r.h===hh&&r.k===kk&&r.l===ll);if(hit)setSelected(hit);};
  const loadCodRecord=(text:string,name:string,record:CodRecord)=>{setCifText(text);setFileName(name);setSelected(undefined);setSavedProjectId(undefined);setSavedStructureId(undefined);setShared(false);setSourceMeta({type:'external',id:record.id,url:`https://www.crystallography.net/cod/${record.id}.html`});setTab('Structure');setCloudMessage(`Loaded COD ${record.id}. Nothing is saved until you choose Save project.`);setTimeout(()=>document.getElementById('active-structure')?.scrollIntoView({behavior:'smooth',block:'start'}),40);};

  const signInEmail=async()=>{
    const sb=getSupabase();
    if(!sb){setCloudMessage('Supabase is not configured. The scientific workbench still works locally.');return;}
    if(!email.trim()){setCloudMessage('Enter an email address first.');return;}
    setCloudMessage('Requesting magic link…');
    const redirectBase=canonicalSiteUrl();
    const redirectTo=`${redirectBase}/auth/callback`;
    const {error}=await sb.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:redirectTo}});
    if(error){
      const m=error.message||'Unable to send sign-in email.';
      setCloudMessage(`Auth: ${m}`);
      return;
    }
    setCloudMessage("Magic link requested. Supabase's built-in mailer is rate-limited; check inbox/spam and Auth logs if no email arrives.");
  };
  const signInGoogle=async()=>{
    const sb=getSupabase();
    if(!sb){setCloudMessage('Supabase is not configured. The scientific workbench still works locally.');return;}
    setCloudMessage('Opening Google sign-in…');
    const redirectTo=`${canonicalSiteUrl()}/auth/callback`;
    const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo}});
    if(error)setCloudMessage(`Google auth: ${error.message}`);
  };

  const saveCloud=async()=>{
    const sb=getSupabase(); if(!sb||!user){setCloudMessage('Sign in before saving.');return;}
    const id=crypto.randomUUID(); const safe=fileName.replace(/[^a-zA-Z0-9._-]/g,'_'); const path=`${user.id}/${id}-${safe}`;
    setCloudMessage('Saving…');
    const blob=new Blob([cifText],{type:'chemical/x-cif'});
    const up=await sb.storage.from('crystal-files').upload(path,blob,{contentType:'chemical/x-cif',upsert:false});
    if(up.error){setCloudMessage(`Storage: ${up.error.message}`);return;}
    const ins=await sb.from('structures').insert({
      id,owner_id:user.id,name:cif.name||cif.dataName||fileName,formula:cif.formula||null,source_type:sourceMeta.type,source_id:sourceMeta.id||null,source_url:sourceMeta.url||null,cif_storage_path:path,
      space_group:cif.spaceGroup||null,crystal_system:cif.crystalSystem||null,
      metadata_json:{cell:cif.cell,spaceGroupNumber:cif.spaceGroupNumber,atomSites:cif.atoms.length,symOps:cif.symOps.length,symmetrySource:cif.symmetrySource,hydrogenBondCandidates:hBonds.length,anisotropicSites:cif.atoms.filter(a=>a.uAniso).length,displacementSites:cif.atoms.filter(a=>a.uAniso||a.uIso!==undefined||a.bIso!==undefined).length}
    });
    if(ins.error){await sb.storage.from('crystal-files').remove([path]);setCloudMessage(`Database: ${ins.error.message}. The uploaded file was cleaned up.`);return;}
    const project=await sb.from('projects').insert({owner_id:user.id,title:cif.name||cif.dataName||fileName,structure_id:id,settings_json:{assembly,representation:repr,wavelength,hkl:[h,k,l],renderer}}).select('id').single();
    if(project.error){await sb.from('structures').delete().eq('id',id).eq('owner_id',user.id);await sb.storage.from('crystal-files').remove([path]);setCloudMessage(`Project: ${project.error.message}. Partial save data were cleaned up.`);return;}
    setSavedStructureId(id);setSavedProjectId(project.data.id);setShared(false);setCloudMessage('Saved privately. You can now create an opt-in public read-only share link.');
  };
  const shareCloud=async()=>{
    const sb=getSupabase();if(!sb||!user||!savedProjectId||!savedStructureId){setCloudMessage('Save this project first, then choose Share.');return;}
    setCloudMessage('Creating public read-only share…');
    const s=await sb.from('structures').update({is_public:true}).eq('id',savedStructureId).eq('owner_id',user.id);
    if(s.error){setCloudMessage(`Sharing structure: ${s.error.message}. If is_public is missing, run the v0.2 sharing migration.`);return;}
    const p=await sb.from('projects').update({is_public:true,updated_at:new Date().toISOString()}).eq('id',savedProjectId).eq('owner_id',user.id);
    if(p.error){
      const rollback=await sb.from('structures').update({is_public:false}).eq('id',savedStructureId).eq('owner_id',user.id);
      setCloudMessage(rollback.error
        ?`Sharing project: ${p.error.message}. Rollback also failed: ${rollback.error.message}. Use Make private before sharing again.`
        :`Sharing project: ${p.error.message}. The structure share was rolled back.`);
      return;
    }
    const url=`${canonicalSiteUrl()}/p/${savedProjectId}`;
    setShared(true);try{await navigator.clipboard.writeText(url);setCloudMessage(`Public read-only link copied: ${url}`);}catch{setCloudMessage(`Public read-only link: ${url}`);}
  };
  const unshareCloud=async()=>{
    const sb=getSupabase();if(!sb||!user||!savedProjectId||!savedStructureId)return;
    setCloudMessage('Turning off public share…');
    const st=await sb.from('structures').update({is_public:false}).eq('id',savedStructureId).eq('owner_id',user.id);
    if(st.error){setCloudMessage(`Unshare structure: ${st.error.message}`);return;}
    const p=await sb.from('projects').update({is_public:false,updated_at:new Date().toISOString()}).eq('id',savedProjectId).eq('owner_id',user.id);
    if(p.error){setCloudMessage(`Unshare project: ${p.error.message}. The CIF itself is already private.`);return;}
    setShared(false);setCloudMessage('Public share disabled. The old link is no longer readable.');
  };
  const askAi=async()=>{
    setAiBusy(true);setAnswer('');
    try{
      const context={
        file:fileName,
        cifReported:{name:cif.name,formula:cif.formula,cell:cif.cell,spaceGroup:cif.spaceGroup,spaceGroupNumber:cif.spaceGroupNumber,temperatureK:cif.temperatureK,atomSiteCount:cif.atoms.length,explicitSymmetryOperations:cif.symmetrySource==='explicit-cif'?cif.symOps.length:0,symmetryOperationCount:cif.symOps.length,symmetrySource:cif.symmetrySource,rFactor:cif.rFactor},
        appCalculated:{cellVolumeA3:cif.cell?cellVolume(cif.cell):undefined,selectedReflection:selected||matching||null,reciprocalMetrics:reciprocal,hydrogenBondCandidates:hBonds.slice(0,20),wyckoffOrbitSummary:wySites.map(w=>({site:w.label,multiplicity:w.multiplicity,letter:w.resolvedLetter,source:w.source})),xrdBasis:'Approximate relative intensities using coordinates/occupancy and a simple atomic-number scattering proxy; Advanced XRD adds educational size/strain/profile broadening but remains non-refinement-grade.',anisotropicDisplacementSites:cif.atoms.filter(a=>a.uAniso).length,qualityChecks:checks},
      };
      const res=await fetch('/api/ai',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({question,context})});
      if(!res.ok){const j=await res.json().catch(()=>({error:'AI request failed'}));throw new Error(j.error||'AI request failed');}
      const reader=res.body?.getReader(); if(!reader)throw new Error('No response stream.');
      const decoder=new TextDecoder(); let text='';
      while(true){const {done,value}=await reader.read();if(done)break;text+=decoder.decode(value,{stream:true});setAnswer(text);}
    }catch(e){setAnswer(e instanceof Error?e.message:String(e));}finally{setAiBusy(false);}
  };

  const d=cif.cell&&!(h===0&&k===0&&l===0)?dSpacing(cif.cell,h,k,l):undefined;
  const bragg=d&&wavelength/(2*d)<1?2*Math.asin(wavelength/(2*d))*180/Math.PI:undefined;
  const okCount=checks.filter(c=>c.state==='ok').length;
  const symmetryBadge=cif.symmetrySource==='explicit-cif'?`${cif.symOps.length} explicit ops`:cif.symmetrySource==='standard-setting'?`${cif.symOps.length} standard ops`:'centering fallback';
  const symmetrySummary=cif.symmetrySource==='explicit-cif'
    ?`${cif.symOps.length} symmetry operations were read directly from the CIF.`
    :cif.symmetrySource==='standard-setting'
      ?`${cif.symOps.length} operations were resolved locally from the verified standard setting${cif.spaceGroupNumber?` for IT #${cif.spaceGroupNumber}`:''}. The source CIF did not include an explicit operation loop.`
      :'No explicit operation loop or verified standard-setting operation set is available. Calculations that need expansion use only lattice centering where applicable.';

  return <main className="appShell">
    <header className="hero">
      <div><div className="eyebrow">I&amp;EC COMMUNITY TOOL · v0.3.1</div><h1>◆ Crystal AI</h1><p>From CIF to structure insight: colorful packing, symmetry, reciprocal space, morphology, displacement ellipsoids, advanced diffraction, comparisons and AI-guided teaching.</p></div>
      <div className="heroStatus"><span className="liveDot"/> Browser-first crystallography<br/><small>{supabaseConfigured()?'Supabase ready':'Cloud optional'} · AI optional</small></div>
    </header>

    <section className="sourceHub">
      <div className="sourceHubHead"><div><span className="miniLabel">GET A STRUCTURE</span><h2>Upload your CIF or search the open COD collection</h2><p>Two equal starting paths: keep a local CIF entirely in your browser, or retrieve an openly available crystallographic record from COD.</p></div><span className="sourceHubBadge">LOCAL + OPEN DATABASE</span></div>
      <div className="launchGrid">
        <label className="dropZone" onDragOver={e=>{e.preventDefault();e.currentTarget.classList.add('drag')}} onDragLeave={e=>e.currentTarget.classList.remove('drag')} onDrop={e=>{e.preventDefault();e.currentTarget.classList.remove('drag');const f=e.dataTransfer.files?.[0];if(f)loadFile(f)}}>
          <input type="file" accept=".cif,chemical/x-cif,text/plain" onChange={e=>{const f=e.target.files?.[0];if(f)loadFile(f)}}/>
          <div className="dropIcon">⬆</div><div><span className="sourceKicker">LOCAL CIF</span><b>Upload or drop a CIF</b><span>Parsed locally in your browser · max 2 MB for v0.3</span></div><em>Choose CIF</em>
        </label>
        <div className="quickStart"><span>BUILT-IN EXAMPLES</span><button onClick={()=>loadExample('nacl')}>NaCl</button><button onClick={()=>loadExample('urea')}>Urea</button></div>
      </div>
      <div className="codImportCard">
        <div className="codImportHead"><div className="codImportIcon">⌕</div><div><span className="miniLabel">CRYSTALLOGRAPHY OPEN DATABASE</span><h3>Search COD and load a CIF directly</h3><p>Formula search accepts common typing styles and normalizes them automatically: <b>NaCl</b>, <b>Na Cl</b>, <b>Cl Na</b>, <b>nacl</b>, and <b>cl na</b> all become <b>Cl Na</b>.</p></div><span className="pill">No API key</span></div>
        <CodSearch onLoad={loadCodRecord} initialFormula={cif.formula} initialSpaceGroup={cif.spaceGroup} initialSgNumber={cif.spaceGroupNumber}/>
      </div>
    </section>

    <section className="passport" id="active-structure">
      <div className="passportLead"><span className="miniLabel">ACTIVE STRUCTURE</span><h2>{cif.name||cif.dataName||fileName}</h2><p>{cif.formula||'Formula not reported'} · <b>{cif.spaceGroup||'space group not reported'}</b></p></div>
      <div className="passportMetric"><span>Cell</span><b>{cif.cell?`${fmt(cif.cell.a)} × ${fmt(cif.cell.b)} × ${fmt(cif.cell.c)} Å`:'—'}</b></div>
      <div className="passportMetric"><span>Sites</span><b>{cif.atoms.length}</b></div>
      <div className="passportMetric"><span>CIF Doctor</span><b>{okCount}/{checks.length} checks present</b></div>
      <div className="passportMetric accent"><span>Basis</span><b>CIF + local calculations</b></div>
    </section>

    <nav className="tabs colorfulTabs">{tabs.map(t=><button key={t} data-theme={tabTheme[t]} className={tab===t?'active':''} onClick={()=>setTab(t)}><i/>{t}</button>)}</nav>

    <div key={tab} className="tabStage" data-theme={tabTheme[tab]}>

    {tab==='Structure'&&<section className="workGrid">
      <div className="card bigCard"><div className="cardHead"><div><span className="miniLabel">3D STRUCTURE</span><h3>Crystal packing viewer</h3></div><div className="controls"><select value={renderer} onChange={e=>setRenderer(e.target.value as any)}><option value="stable">Stable 3D · recommended</option><option value="ngl">NGL WebGL</option></select><select value={assembly} onChange={e=>setAssembly(e.target.value as any)}><option value="AU">Asymmetric unit</option><option value="UNITCELL">Unit cell</option><option value="SUPERCELL">2×2×2 packing</option></select><select value={repr} onChange={e=>setRepr(e.target.value as any)}><option value="ball+stick">Ball + stick</option><option value="spacefill">Space fill</option><option value="licorice">Licorice</option></select></div></div>{renderer==='stable'?<StableCrystalViewer cifText={cifText} assembly={assembly} representation={repr}/>:<NglViewer cifText={cifText} assembly={assembly} representation={repr}/>}<p className="finePrint">Stable 3D is a dependency-free projected 3D viewer and is the default for reliability. NGL WebGL remains available as an optional renderer. Packing coordinates are expanded deterministically from the symmetry information available to the app.</p></div>
      <div className="stack">
        <div className="card"><span className="miniLabel">CRYSTAL PASSPORT</span><div className="kv"><span>Formula</span><b>{cif.formula||'—'}</b><span>Space group</span><b>{cif.spaceGroup||'—'}</b><span>IT number</span><b>{cif.spaceGroupNumber??'—'}</b><span>Crystal system</span><b>{cif.crystalSystem||'not explicit'}</b><span>Temperature</span><b>{cif.temperatureK?`${cif.temperatureK} K`:'—'}</b><span>Cell volume</span><b>{cif.cell?`${cellVolume(cif.cell).toFixed(2)} Å³`:'—'}</b></div></div>
        <div className="card colorCard"><span className="miniLabel">WHAT v0.3 KNOWS</span><h3>{cif.atoms.length?'Coordinates ready':'Coordinates missing'}</h3><p>{symmetrySummary}</p><button className="softButton" onClick={()=>setTab('Symmetry')}>Inspect symmetry →</button></div>
      </div>
    </section>}

    {tab==='Symmetry'&&<section className="workGrid">
      <div className="card bigCard"><div className="cardHead"><div><span className="miniLabel">SYMMETRY</span><h3>{cif.spaceGroup||'Space group unavailable'}</h3></div><span className="pill">{symmetryBadge}</span></div>
        {cif.symOps.length?<>
          <div className={`symSource ${cif.symmetrySource}`}><b>{cif.symmetrySource==='explicit-cif'?'CIF-reported operations':'Standard-setting resolver'}</b><span>{symmetrySummary}</span></div>
          <div className="symGrid">{cif.symOps.slice(0,24).map((op,i)=><div className="symOp" key={`${op}-${i}`}><span>{i+1}</span><code>{op}</code></div>)}</div>
          {cif.symOps.length>24&&<details className="symMore"><summary>Show remaining {cif.symOps.length-24} operations</summary><div className="symGrid">{cif.symOps.slice(24).map((op,i)=><div className="symOp" key={`${op}-${i+24}`}><span>{i+25}</span><code>{op}</code></div>)}</div></details>}
        </>:<div className="emptyState"><b>Full operation set is not resolved for this setting.</b><p>{symmetrySummary}</p><p>Crystal AI intentionally avoids guessing when a Hermann–Mauguin symbol or IT number could be ambiguous in origin/axis setting. Uploading a CIF with an explicit symmetry-operation loop remains the highest-confidence path.</p></div>}
      </div>
      <div className="stack"><div className="card"><span className="miniLabel">ATOMIC SITES</span><div className="siteTable"><div className="siteRow head"><span>Site</span><span>x</span><span>y</span><span>z</span></div>{cif.atoms.slice(0,24).map((a,i)=><div className="siteRow" key={`${a.label}-${i}`}><b>{a.label} <i>{a.element}</i></b><span>{a.x.toFixed(3)}</span><span>{a.y.toFixed(3)}</span><span>{a.z.toFixed(3)}</span></div>)}</div>{cif.atoms.length>24&&<p className="finePrint">Showing first 24 of {cif.atoms.length} sites.</p>}</div></div>
    </section>}

    {tab==='XRD + planes'&&<section className="xrdLayout">
      <div className="card"><div className="cardHead"><div><span className="miniLabel">POWDER XRD</span><h3>Click a peak → activate its Miller plane</h3></div><div className="controls"><select value={wavelength} onChange={e=>setWavelength(Number(e.target.value))}><option value={1.5406}>Cu Kα · 1.5406 Å</option><option value={0.71073}>Mo Kα · 0.71073 Å</option></select><select value={maxTwoTheta} onChange={e=>setMaxTwoTheta(Number(e.target.value))}><option>60</option><option>70</option><option>90</option></select></div></div>
        {reflections.length?<XrdChart reflections={reflections} selected={selected} onSelect={choosePeak} maxTwoTheta={maxTwoTheta}/>:<div className="emptyState">A complete unit cell is required for diffraction geometry.</div>}
        <div className="warningStrip">Approximate relative intensities: coordinate/occupancy based with a simple atomic-number scattering proxy. Not Rietveld/refinement-grade.</div>
      </div>
      <div className="planeSide"><div className="card"><span className="miniLabel">MILLER PLANE</span><div className="hklInputs"><label>h<input type="number" value={h} onChange={e=>setH(Number(e.target.value))}/></label><label>k<input type="number" value={k} onChange={e=>setK(Number(e.target.value))}/></label><label>l<input type="number" value={l} onChange={e=>setL(Number(e.target.value))}/></label></div>{cif.cell&&!(h===0&&k===0&&l===0)?<><MillerPlane cell={cif.cell} h={h} k={k} l={l}/><div className="reflectionStats"><div><span>d-spacing</span><b>{d?.toFixed(4)} Å</b></div><div><span>Bragg 2θ</span><b>{bragg!==undefined?`${bragg.toFixed(3)}°`:'outside range'}</b></div></div></>:<div className="emptyState">Choose a non-zero hkl and load a complete unit cell.</div>}</div>
        <div className="card"><span className="miniLabel">SELECTED PEAK</span>{selected?<div className="selectedPeak"><b>({selected.h} {selected.k} {selected.l})</b><span>{selected.twoTheta.toFixed(3)}°</span><small>d = {selected.d.toFixed(4)} Å · Irel = {selected.intensity.toFixed(1)}</small><button className="softButton" onClick={()=>{setTab('Crystal AI');setQuestion(`Explain why the (${selected.h}${selected.k}${selected.l}) reflection appears at ${selected.twoTheta.toFixed(3)} degrees and what this Miller plane means.`)}}>Ask Crystal AI →</button></div>:<p className="muted">Click an XRD peak to link it here.</p>}</div>
      </div>
    </section>}

    {tab==='Reciprocal'&&<section className="workGrid"><div className="card bigCard"><div className="cardHead"><div><span className="miniLabel">RECIPROCAL LATTICE</span><h3>Click G(hkl) → link back to diffraction</h3></div><span className="pill">|G| = 1/d</span></div>{cif.cell?<ReciprocalLattice cell={cif.cell} selected={[h,k,l]} onSelect={chooseReciprocal}/>:<div className="emptyState">A complete unit cell is required.</div>}</div><div className="stack"><div className="card"><span className="miniLabel">SELECTED RECIPROCAL POINT</span><div className="selectedPeak"><b>({h} {k} {l})</b><span>{d&&Number.isFinite(d)?`|G| = ${(1/d).toFixed(4)} Å⁻¹`:'—'}</span><small>{d&&Number.isFinite(d)?`d = ${d.toFixed(4)} Å`:'Choose a non-zero hkl.'}</small><button className="softButton" onClick={()=>setTab('XRD + planes')}>Open XRD + plane →</button></div></div><div className="card colorCard"><span className="miniLabel">RECIPROCAL METRIC</span><h3>{reciprocal?`${reciprocal.aStar.toFixed(3)}, ${reciprocal.bStar.toFixed(3)}, ${reciprocal.cStar.toFixed(3)} Å⁻¹`:'—'}</h3><p>The reciprocal basis is computed deterministically from the direct unit cell and uses the crystallographic no-2π convention.</p></div></div></section>}

    {tab==='H-bonds'&&<section className="workGrid"><div className="card bigCard"><div className="cardHead"><div><span className="miniLabel">HYDROGEN BONDS</span><h3>Periodic geometric candidate screen</h3></div><span className="pill">{hBonds.length} candidates</span></div><HydrogenBondExplorer cif={cif}/></div><div className="stack"><div className="card colorCard"><span className="miniLabel">IMPORTANT</span><h3>Hydrogens must be present</h3><p>Crystal AI does not invent H positions. The screen is intentionally conservative and should be treated as a geometry aid, not a hydrogen-bond assignment.</p></div><div className="card"><button className="softButton" onClick={()=>{setTab('Crystal AI');setQuestion('Explain the geometric hydrogen-bond candidates reported by the app, their limitations, and what should be checked crystallographically.')}}>Ask Crystal AI about H-bonds →</button></div></div></section>}

    {tab==='Wyckoff'&&<section><div className="card"><div className="cardHead"><div><span className="miniLabel">WYCKOFF EXPLORER</span><h3>Reported letters + deterministic site orbits</h3></div><span className="pill">{wySites.length} asymmetric sites</span></div><WyckoffExplorer cif={cif}/><div className="warningStrip">For arbitrary space groups, Crystal AI computes orbit multiplicity from the available operation set but does not invent a Wyckoff letter. Letters are shown when reported by the CIF or covered by a verified local mapping.</div></div></section>}

    {tab==='Advanced XRD'&&<section><div className="card featureHeroCard"><div><span className="miniLabel">ADVANCED DIFFRACTION</span><h3>Turn reflection sticks into a dynamic teaching profile</h3><p>Explore size, strain, instrumental broadening and Cu Kα splitting without pretending this is a refinement engine.</p></div></div><AdvancedDiffraction cif={cif}/></section>}

    {tab==='Morphology'&&<section><div className="card featureHeroCard"><div><span className="miniLabel">MORPHOLOGY</span><h3>Interactive habit sandbox</h3><p>Rotate a faceted crystal proxy and change relative face persistence to see how block, plate and needle habits emerge.</p></div></div><div className="card"><MorphologyExplorer cell={cif.cell} crystalSystem={cif.crystalSystem}/></div></section>}

    {tab==='Ellipsoids'&&<section><div className="card featureHeroCard"><div><span className="miniLabel">THERMAL ELLIPSOIDS</span><h3>Inspect CIF-reported displacement information</h3><p>Reads anisotropic Uij/Bij loops when present, with an explicit boundary between teaching visualization and publication ORTEP output.</p></div></div><div className="card"><ThermalEllipsoidViewer cif={cif}/></div></section>}

    {tab==='Structure compare'&&<PolymorphCompare currentText={cifText} currentName={fileName}/>}

    {tab==='Literature RAG'&&<LiteratureRag cif={cif}/>}

    {tab==='CIF Doctor'&&<section className="doctorGrid">{checks.map(c=><div className={`doctorCard ${c.state}`} key={c.label}><div className="doctorIcon">{c.state==='ok'?'✓':c.state==='warn'?'!':'i'}</div><div><span>{c.label}</span><b>{c.value}</b><p>{c.detail}</p></div></div>)}<div className="doctorNote"><b>Know what the file knows.</b><p>CIF Doctor reports presence/absence and simple consistency signals. It does not replace crystallographic validation, refinement review, checkCIF, or expert assessment.</p></div></section>}

    {tab==='Teaching'&&<TeachingMode cif={cif} onOpen={(name)=>setTab(name as Tab)} onAsk={(q)=>{setQuestion(q);setTab('Crystal AI')}}/>}

    {tab==='Crystal AI'&&<section className="aiGrid">
      <div className="card aiCard"><div className="aiOrb">AI</div><div><span className="miniLabel">CONTEXT-AWARE EXPLAINER</span><h3>Ask about the structure you actually loaded</h3><p>Crystal AI receives CIF-reported fields plus deterministic calculations from this page. It is instructed not to invent missing crystallographic facts.</p></div><textarea value={question} onChange={e=>setQuestion(e.target.value)} rows={4}/><div className="promptChips"><button onClick={()=>setQuestion('Explain this space group and what symmetry information is actually present in the CIF.')}>Explain symmetry</button><button onClick={()=>setQuestion('Is this CIF sufficient for an approximate powder XRD teaching simulation? What is missing?')}>Assess XRD readiness</button><button onClick={()=>setQuestion('Explain the unit-cell dimensions and what they imply geometrically.')}>Explain unit cell</button><button onClick={()=>setQuestion('Teach me this structure as a short guided lesson, using only facts reported by the CIF and calculations shown in the app.')}>Teach me</button></div><button className="primaryButton" onClick={askAi} disabled={aiBusy}>{aiBusy?'Crystal AI is thinking…':'Ask Crystal AI'}</button></div>
      <div className="card answerCard"><span className="miniLabel">ANSWER</span>{answer?<div className="aiAnswer">{answer}</div>:<div className="emptyState"><b>Groq-powered explainer.</b><p>Ask a question about the loaded structure. The site owner can enable Crystal AI with a server-side Groq key; the key is never exposed to the browser. All crystallography tabs work without AI.</p></div>}</div>
    </section>}

    </div>

    <section className="cloudBar googleCloud"><div><span className="miniLabel">SUPABASE · OPTIONAL</span><b>{user?`Signed in as ${user.user_metadata?.full_name||user.email}`:'Local-first mode'}</b><small>{cloudMessage||'Your CIF stays local unless you explicitly save it. Google sign-in is primary; email remains an optional fallback.'}</small></div>{user?<><button className="cloudButton" onClick={saveCloud}>Save private</button>{savedProjectId&&!shared&&<button className="shareButton" onClick={shareCloud}>Share read-only</button>}{savedProjectId&&shared&&<button className="shareButton dangerShare" onClick={unshareCloud}>Make private</button>}<button className="ghostButton" onClick={()=>getSupabase()?.auth.signOut()}>Sign out</button></>:<div className="authChoices"><button className="googleButton" onClick={signInGoogle}><span>G</span> Continue with Google</button><details className="emailFallback"><summary>Email fallback</summary><div><input placeholder="email for magic link" value={email} onChange={e=>setEmail(e.target.value)}/><button className="cloudButton" onClick={signInEmail}>Send link</button></div></details></div>}</section>

    <footer><b>Crystal AI v0.3.1</b> · scientific teaching/workbench MVP · CIF parsing, XRD and Miller geometry run client-side · AI explanations are optional and must not be treated as crystallographic refinement.</footer>
  </main>;
}
