import type { AtomSite, Cell, Reflection } from './types';
import { dSpacing, expandAtoms } from './math';

const Z: Record<string,number> = {H:1,He:2,Li:3,Be:4,B:5,C:6,N:7,O:8,F:9,Ne:10,Na:11,Mg:12,Al:13,Si:14,P:15,S:16,Cl:17,Ar:18,K:19,Ca:20,Sc:21,Ti:22,V:23,Cr:24,Mn:25,Fe:26,Co:27,Ni:28,Cu:29,Zn:30,Ga:31,Ge:32,As:33,Se:34,Br:35,Kr:36,Rb:37,Sr:38,Y:39,Zr:40,Nb:41,Mo:42,Ru:44,Rh:45,Pd:46,Ag:47,Cd:48,In:49,Sn:50,Sb:51,Te:52,I:53,Ba:56,W:74,Pt:78,Au:79,Hg:80,Pb:82};

function allowedByCentering(spaceGroup: string | undefined, h:number,k:number,l:number) {
  const c=(spaceGroup||'P').trim().replace(/["']/g,'').charAt(0).toUpperCase();
  if(c==='I') return (h+k+l)%2===0;
  if(c==='F') return (h%2===k%2)&&(k%2===l%2);
  if(c==='A') return (k+l)%2===0;
  if(c==='B') return (h+l)%2===0;
  if(c==='C') return (h+k)%2===0;
  return true;
}

function structureFactor(atoms: AtomSite[], h:number,k:number,l:number, theta:number) {
  let re=0, im=0;
  const s=Math.sin(theta);
  for(const a of atoms){
    const z=Z[a.element] ?? 10;
    const f=z*Math.exp(-2.0*s*s); // explicit screening approximation, not a tabulated form factor
    const b=a.bIso ?? (a.uIso !== undefined ? 8*Math.PI*Math.PI*a.uIso : 0);
    const dw=Math.exp(-b*s*s);
    const phase=2*Math.PI*(h*a.x+k*a.y+l*a.z);
    const amp=f*a.occupancy*dw;
    re+=amp*Math.cos(phase); im+=amp*Math.sin(phase);
  }
  return re*re+im*im;
}

export function powderPattern(cell: Cell, atoms: AtomSite[], spaceGroup?: string, symOps: string[] = [], wavelength=1.5406, maxTwoTheta=70, maxIndex=7): Reflection[] {
  const expanded=expandAtoms(atoms,symOps,spaceGroup);
  const refs: Reflection[]=[];
  for(let h=0;h<=maxIndex;h++) for(let k=0;k<=maxIndex;k++) for(let l=0;l<=maxIndex;l++){
    if(!h&&!k&&!l) continue;
    if(!allowedByCentering(spaceGroup,h,k,l)) continue;
    const d=dSpacing(cell,h,k,l);
    const arg=wavelength/(2*d);
    if(!(arg>0&&arg<1)) continue;
    const theta=Math.asin(arg), tt=2*theta*180/Math.PI;
    if(tt>maxTwoTheta) continue;
    let intensity=expanded.length?structureFactor(expanded,h,k,l,theta):1/(d*d);
    const lorentz=1/Math.max(.12, Math.sin(2*theta)*Math.sin(theta));
    intensity*=Math.min(8,lorentz);
    if(intensity<1e-8) continue;
    refs.push({h,k,l,d,twoTheta:tt,intensity});
  }
  refs.sort((a,b)=>a.twoTheta-b.twoTheta);
  const grouped: Reflection[]=[];
  for(const r of refs){
    const last=grouped[grouped.length-1];
    if(last && Math.abs(last.twoTheta-r.twoTheta)<0.015){
      last.intensity += r.intensity;
    } else grouped.push({...r});
  }
  const max=Math.max(...grouped.map(r=>r.intensity),1);
  return grouped.map(r=>({...r,intensity:100*r.intensity/max})).filter(r=>r.intensity>.25);
}
