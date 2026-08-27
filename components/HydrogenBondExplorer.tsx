'use client';

import type { ParsedCif } from '@/lib/crystal/types';
import { hydrogenBonds } from '@/lib/crystal/hbond';

export function HydrogenBondExplorer({cif}:{cif:ParsedCif}){
  const bonds=hydrogenBonds(cif);
  const hCount=cif.atoms.filter(a=>a.element.toUpperCase()==='H').length;
  if(!cif.cell)return <div className="emptyState"><b>Unit cell required.</b><p>Hydrogen-bond geometry needs a complete cell.</p></div>;
  if(!hCount)return <div className="emptyState"><b>No explicit H atoms in this CIF.</b><p>Crystal AI will not invent hydrogen positions. Upload a CIF with refined or placed H coordinates to run geometric hydrogen-bond screening.</p></div>;
  if(!bonds.length)return <div className="emptyState"><b>No candidates passed the conservative geometry screen.</b><p>{hCount} explicit H site{hCount===1?' was':'s were'} present. Criteria: H···A ≤ 2.7 Å, D···A ≤ 3.5 Å and D–H···A ≥ 120° for N/O/S donors and N/O/S/F/Cl acceptors.</p></div>;
  return <div>
    <div className="featureStats"><div><span>Explicit H sites</span><b>{hCount}</b></div><div><span>Geometric candidates</span><b>{bonds.length}</b></div><div><span>Best angle</span><b>{bonds[0].angle.toFixed(1)}°</b></div></div>
    <div className="hbondTable"><div className="hbondRow head"><span>D–H···A</span><span>H···A</span><span>D···A</span><span>Angle</span></div>{bonds.map((b,i)=><div className="hbondRow" key={`${b.donor}-${b.hydrogen}-${b.acceptor}-${i}`}><b>{b.donor}–{b.hydrogen}···{b.acceptor}</b><span>{b.hA.toFixed(3)} Å</span><span>{b.dA.toFixed(3)} Å</span><span>{b.angle.toFixed(1)}°</span></div>)}</div>
    <div className="warningStrip">Geometric candidates only. Protonation state, disorder, symmetry setting, neutron/X-ray H-position quality and chemical context can change the interpretation.</div>
  </div>;
}
