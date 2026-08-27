import type { Cell, Vec3 } from './types';
import { add, dot, norm, reciprocalVectors, scale } from './math';

export type ReciprocalMetrics = {
  aStar: number;
  bStar: number;
  cStar: number;
  alphaStar: number;
  betaStar: number;
  gammaStar: number;
  vectors: [Vec3, Vec3, Vec3];
};

export type ReciprocalPoint = {
  h: number;
  k: number;
  l: number;
  vector: Vec3;
  magnitude: number;
  d: number;
};

const deg = (r:number)=>r*180/Math.PI;
const angle = (a:Vec3,b:Vec3)=>{
  const n=norm(a)*norm(b);
  if(n<1e-12)return 0;
  return deg(Math.acos(Math.max(-1,Math.min(1,dot(a,b)/n))));
};

/**
 * Crystallographic reciprocal basis without 2π.  Therefore |G_hkl| = 1/d_hkl.
 */
export function reciprocalMetrics(cell:Cell):ReciprocalMetrics{
  const [a,b,c]=reciprocalVectors(cell);
  return {
    aStar:norm(a),bStar:norm(b),cStar:norm(c),
    alphaStar:angle(b,c),betaStar:angle(a,c),gammaStar:angle(a,b),
    vectors:[a,b,c],
  };
}

export function reciprocalPoints(cell:Cell,limit=3):ReciprocalPoint[]{
  const [a,b,c]=reciprocalVectors(cell);
  const out:ReciprocalPoint[]=[];
  for(let h=-limit;h<=limit;h++)for(let k=-limit;k<=limit;k++)for(let l=-limit;l<=limit;l++){
    if(h===0&&k===0&&l===0)continue;
    const v=add(add(scale(a,h),scale(b,k)),scale(c,l));
    const magnitude=norm(v);
    out.push({h,k,l,vector:v,magnitude,d:magnitude>1e-12?1/magnitude:Infinity});
  }
  return out.sort((p,q)=>p.magnitude-q.magnitude);
}
