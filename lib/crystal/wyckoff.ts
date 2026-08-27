import type { AtomSite, ParsedCif, Vec3 } from './types';
import { applySymOp, centeringTranslations } from './math';

export type WyckoffSite = {
  label:string;
  element:string;
  reportedLetter?:string;
  resolvedLetter?:string;
  multiplicity:number;
  reportedMultiplicity?:number;
  siteSymmetryOrder?:number;
  siteSymmetry?:string;
  source:'cif'|'local-library'|'orbit-only';
  orbit:Vec3[];
};

const wrap=(x:number)=>((x%1)+1)%1;
const posKey=(p:Vec3)=>`${Math.round(wrap(p[0])*100000)}:${Math.round(wrap(p[1])*100000)}:${Math.round(wrap(p[2])*100000)}`;

export function siteOrbit(atom:AtomSite,cif:ParsedCif):Vec3[]{
  const ops=cif.symOps.length?cif.symOps:['x,y,z'];
  const centers=cif.symOps.length?([[0,0,0]] as Vec3[]):centeringTranslations(cif.spaceGroup);
  const seen=new Set<string>();
  const out:Vec3[]=[];
  for(const op of ops){
    const q=applySymOp(op,[atom.x,atom.y,atom.z]);
    if(!q)continue;
    for(const t of centers){
      const p:[number,number,number]=[wrap(q[0]+t[0]),wrap(q[1]+t[1]),wrap(q[2]+t[2])];
      const key=posKey(p);
      if(!seen.has(key)){seen.add(key);out.push(p);}
    }
  }
  return out;
}

function sameOrbit(cif:ParsedCif,atom:AtomSite,seed:Vec3):boolean{
  const orbit=siteOrbit({...atom,x:seed[0],y:seed[1],z:seed[2]},cif);
  return orbit.some(p=>posKey(p)===posKey([atom.x,atom.y,atom.z]));
}

/**
 * Small, explicit library for high-confidence standard positions.  The
 * explorer still works for every CIF by computing orbit multiplicity; it only
 * assigns a letter when the CIF reports one or this verified local mapping is
 * available.
 */
function localLetter(cif:ParsedCif,atom:AtomSite):string|undefined{
  if(cif.spaceGroupNumber===225){
    if(sameOrbit(cif,atom,[0,0,0]))return 'a';
    if(sameOrbit(cif,atom,[0.5,0.5,0.5]))return 'b';
    if(sameOrbit(cif,atom,[0.25,0.25,0.25]))return 'c';
  }
  return undefined;
}

export function wyckoffSites(cif:ParsedCif):WyckoffSite[]{
  return cif.atoms.map(atom=>{
    const orbit=siteOrbit(atom,cif);
    const reportedLetter=atom.wyckoff?.replace(/^\d+\s*/,'').trim()||undefined;
    const resolvedLetter=reportedLetter||localLetter(cif,atom);
    const multiplicity=atom.multiplicity&&atom.multiplicity>0?atom.multiplicity:orbit.length;
    const groupOrder=cif.symOps.length||undefined;
    const siteSymmetryOrder=groupOrder&&multiplicity?Math.max(1,Math.round(groupOrder/multiplicity)):undefined;
    return {
      label:atom.label,element:atom.element,reportedLetter,resolvedLetter,multiplicity,
      reportedMultiplicity:atom.multiplicity,siteSymmetryOrder,siteSymmetry:atom.siteSymmetry,
      source:reportedLetter?'cif':resolvedLetter?'local-library':'orbit-only',orbit,
    };
  });
}
