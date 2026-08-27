import type { AtomSite, Cell, ParsedCif, Vec3 } from './types';
import { expandAtoms, fractionalToCartesian, norm, dot } from './math';

export type HydrogenBond = {
  donor:string;
  hydrogen:string;
  acceptor:string;
  donorElement:string;
  acceptorElement:string;
  hA:number;
  dA:number;
  angle:number;
};

const donorElements=new Set(['N','O','S']);
const acceptorElements=new Set(['N','O','S','F','Cl']);
const normalizeElement=(e:string)=>e.slice(0,1).toUpperCase()+e.slice(1).toLowerCase();
const sub=(a:Vec3,b:Vec3):Vec3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];

function nearestVector(cell:Cell,from:AtomSite,to:AtomSite):{vector:Vec3,distance:number}{
  let best:Vec3=[0,0,0],bestD=Infinity;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
    const a=fractionalToCartesian(cell,[from.x,from.y,from.z]);
    const b=fractionalToCartesian(cell,[to.x+i,to.y+j,to.z+k]);
    const v=sub(b,a);const d=norm(v);
    if(d<bestD){bestD=d;best=v;}
  }
  return {vector:best,distance:bestD};
}

function angleBetween(a:Vec3,b:Vec3):number{
  const n=norm(a)*norm(b);if(n<1e-12)return 0;
  return Math.acos(Math.max(-1,Math.min(1,dot(a,b)/n)))*180/Math.PI;
}

function atomKey(a:AtomSite){return `${a.label}@${a.x.toFixed(5)},${a.y.toFixed(5)},${a.z.toFixed(5)}`;}

/**
 * Conservative geometric H-bond candidate finder.  It requires explicit H
 * coordinates.  D-H is assigned by nearest N/O/S within 1.35 Å; a candidate
 * requires H···A <= 2.7 Å, D···A <= 3.5 Å and D-H···A >= 120°.
 */
export function hydrogenBonds(cif:ParsedCif):HydrogenBond[]{
  if(!cif.cell)return [];
  const atoms=expandAtoms(cif.atoms,cif.symOps,cif.spaceGroup);
  const hydrogens=atoms.filter(a=>normalizeElement(a.element)==='H');
  const donors=atoms.filter(a=>donorElements.has(normalizeElement(a.element)));
  const hasAttachedHydrogen=(site:AtomSite)=>hydrogens.some(h=>{const d=nearestVector(cif.cell!,site,h).distance;return d>=0.55&&d<=1.35;});
  // A neutral N bearing an explicit H is conservatively treated as a donor,
  // not as an acceptor. This avoids common amide/amine false positives when
  // bond-order chemistry is unavailable from a bare CIF.
  const acceptors=atoms.filter(a=>{const e=normalizeElement(a.element);return acceptorElements.has(e)&&!(e==='N'&&hasAttachedHydrogen(a));});
  const out:HydrogenBond[]=[];
  const seen=new Set<string>();

  for(const h of hydrogens){
    let donor:AtomSite|undefined;let dH=Infinity;
    for(const d of donors){
      const dist=nearestVector(cif.cell,h,d).distance;
      if(dist<dH&&dist>=0.55&&dist<=1.35){dH=dist;donor=d;}
    }
    if(!donor)continue;
    const hToD=nearestVector(cif.cell,h,donor).vector;
    for(const a of acceptors){
      if(atomKey(a)===atomKey(donor))continue;
      const hToA=nearestVector(cif.cell,h,a);
      if(hToA.distance>2.7||hToA.distance<1.2)continue;
      const dToA=nearestVector(cif.cell,donor,a).distance;
      if(dToA>3.5||dToA<2.5)continue;
      const angle=angleBetween(hToD,hToA.vector);
      if(angle<120)continue;
      const key=[donor.label,h.label,a.label,Math.round(hToA.distance*100),Math.round(angle)].join('|');
      if(seen.has(key))continue;seen.add(key);
      out.push({donor:donor.label,hydrogen:h.label,acceptor:a.label,donorElement:normalizeElement(donor.element),acceptorElement:normalizeElement(a.element),hA:hToA.distance,dA:dToA,angle});
    }
  }
  return out.sort((a,b)=>b.angle-a.angle||a.hA-b.hA).slice(0,120);
}
