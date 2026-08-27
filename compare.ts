import type { ParsedCif, Reflection } from './types';
import { cellVolume, expandAtoms, fractionalToCartesian } from './math';
import { powderPattern } from './xrd';

function formulaMap(formula?:string):Map<string,number>|undefined{
  if(!formula)return undefined;
  const clean=formula.replace(/[()\[\],]/g,' ').replace(/·/g,' ');
  const re=/([A-Z][a-z]?)(?:\s*([0-9]+(?:\.[0-9]+)?))?/g;
  const m=new Map<string,number>();let hit=false;let x:RegExpExecArray|null;
  while((x=re.exec(clean))){hit=true;const el=x[1],n=x[2]?Number(x[2]):1;m.set(el,(m.get(el)||0)+n);}
  return hit?m:undefined;
}

function gcd2(a:number,b:number):number{while(Math.abs(b)>1e-9){const t=b;b=a%b;a=t;}return Math.abs(a);}

export function normalizedFormula(formula?:string):string|undefined{
  const m=formulaMap(formula);if(!m)return undefined;
  const vals=[...m.values()].filter(v=>Number.isFinite(v)&&v>0);
  if(!vals.length)return undefined;
  const ints=vals.every(v=>Math.abs(v-Math.round(v))<1e-8);
  let divisor=1;
  if(ints){divisor=vals.map(Math.round).reduce((a,b)=>gcd2(a,b));if(!Number.isFinite(divisor)||divisor<=0)divisor=1;}
  return [...m.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([el,n])=>`${el}${Math.abs(n/divisor-1)<1e-8?'':Number((n/divisor).toFixed(6))}`).join('');
}

export function formulasEquivalent(a?:string,b?:string):boolean|undefined{
  const aa=normalizedFormula(a),bb=normalizedFormula(b);return aa&&bb?aa===bb:undefined;
}

export function xrdSimilarity(a:Reflection[],b:Reflection[],tolerance=.35):number{
  if(!a.length||!b.length)return 0;
  const aa=a.map(r=>({...r,w:r.intensity/100}));
  const bb=b.map(r=>({...r,w:r.intensity/100}));
  let matched=0,totalA=aa.reduce((s,r)=>s+r.w,0),totalB=bb.reduce((s,r)=>s+r.w,0);
  const used=new Set<number>();
  for(const r of aa){
    let best=-1,bestDelta=Infinity;
    for(let i=0;i<bb.length;i++)if(!used.has(i)){
      const d=Math.abs(bb[i].twoTheta-r.twoTheta);
      if(d<=tolerance&&d<bestDelta){best=i;bestDelta=d;}
    }
    if(best>=0){used.add(best);matched+=Math.min(r.w,bb[best].w)*(1-bestDelta/tolerance*.35);}
  }
  return Math.max(0,Math.min(1,(2*matched)/(totalA+totalB)))*100;
}

export type ComparisonSummary={
  sameFormula?:boolean;
  normalizedA?:string;
  normalizedB?:string;
  volumeA?:number;
  volumeB?:number;
  volumePerZA?:number;
  volumePerZB?:number;
  xrdScore?:number;
  packingScore?:number;
  classification:string;
};

export function compareStructures(a:ParsedCif,b:ParsedCif):ComparisonSummary{
  const sameFormula=formulasEquivalent(a.formula,b.formula);
  const volumeA=a.cell?cellVolume(a.cell):undefined,volumeB=b.cell?cellVolume(b.cell):undefined;
  const pa=a.cell?powderPattern(a.cell,a.atoms,a.spaceGroup,a.symOps,1.5406,70):[];
  const pb=b.cell?powderPattern(b.cell,b.atoms,b.spaceGroup,b.symOps,1.5406,70):[];
  const xrdScore=pa.length&&pb.length?xrdSimilarity(pa,pb):undefined;
  const packingScore=packingFingerprintSimilarity(a,b);
  let classification='Insufficient formula information for a polymorph screen.';
  if(sameFormula===false)classification='Different empirical compositions: these are not polymorphs by formula.';
  else if(sameFormula===true){
    if((a.spaceGroup||'')!==(b.spaceGroup||''))classification='Same reduced formula but different reported space groups: plausible polymorph candidates; verify composition, Z/Z′, disorder and experimental provenance.';
    else if(xrdScore!==undefined&&xrdScore>85)classification='Same reduced formula with similar reported symmetry and simulated peak positions: likely closely related/same form, but experimental conditions and full coordinates still matter.';
    else classification='Same reduced formula: polymorphism is possible. Compare packing, symmetry, cell/Z and experimental provenance before assigning forms.';
  }
  return {sameFormula,normalizedA:normalizedFormula(a.formula),normalizedB:normalizedFormula(b.formula),volumeA,volumeB,volumePerZA:volumeA&&a.z?volumeA/a.z:undefined,volumePerZB:volumeB&&b.z?volumeB/b.z:undefined,xrdScore,packingScore,classification};
}

function periodicDistance(a:ParsedCif['atoms'][number],b:ParsedCif['atoms'][number],cell:NonNullable<ParsedCif['cell']>):number{
  let best=Infinity;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
    const pa=fractionalToCartesian(cell,[a.x,a.y,a.z]);
    const pb=fractionalToCartesian(cell,[b.x+i,b.y+j,b.z+k]);
    const d=Math.hypot(pa[0]-pb[0],pa[1]-pb[1],pa[2]-pb[2]);if(d<best)best=d;
  }
  return best;
}

function pairDistanceFingerprint(c:ParsedCif,maxDistance=8,bin=.12):Float64Array|undefined{
  if(!c.cell||c.atoms.length<2)return undefined;
  const atoms=expandAtoms(c.atoms,c.symOps,c.spaceGroup).slice(0,120);
  if(atoms.length<2)return undefined;
  const n=Math.ceil(maxDistance/bin),hist=new Float64Array(n);
  for(let i=0;i<atoms.length;i++)for(let j=i+1;j<atoms.length;j++){
    const d=periodicDistance(atoms[i],atoms[j],c.cell);if(d>0&&d<maxDistance)hist[Math.min(n-1,Math.floor(d/bin))]+=1;
  }
  const norm=Math.hypot(...hist);if(!norm)return hist;for(let i=0;i<hist.length;i++)hist[i]/=norm;return hist;
}

export function packingFingerprintSimilarity(a:ParsedCif,b:ParsedCif):number|undefined{
  const aa=pairDistanceFingerprint(a),bb=pairDistanceFingerprint(b);if(!aa||!bb)return undefined;
  let dot=0;for(let i=0;i<Math.min(aa.length,bb.length);i++)dot+=aa[i]*bb[i];return Math.max(0,Math.min(1,dot))*100;
}
