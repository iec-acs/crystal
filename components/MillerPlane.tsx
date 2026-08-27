'use client';

import type { Cell, Vec3 } from '@/lib/crystal/types';
import { fractionalToCartesian } from '@/lib/crystal/math';

const edges: [Vec3, Vec3][] = [
  [[0,0,0],[1,0,0]],[[0,0,0],[0,1,0]],[[0,0,0],[0,0,1]],
  [[1,1,1],[0,1,1]],[[1,1,1],[1,0,1]],[[1,1,1],[1,1,0]],
  [[1,0,0],[1,1,0]],[[1,0,0],[1,0,1]],[[0,1,0],[1,1,0]],[[0,1,0],[0,1,1]],[[0,0,1],[1,0,1]],[[0,0,1],[0,1,1]],
];

function planeIntersections(h:number,k:number,l:number):Vec3[]{
  const pts:Vec3[]=[];
  const f=(p:Vec3)=>h*p[0]+k*p[1]+l*p[2]-1;
  for(const [a,b] of edges){
    const fa=f(a),fb=f(b);
    if(Math.abs(fa)<1e-9) pts.push(a);
    if(fa*fb<0){const t=fa/(fa-fb);pts.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])]);}
  }
  const seen=new Set<string>();
  return pts.filter(p=>{const key=p.map(v=>Math.round(v*1000)).join(':');if(seen.has(key))return false;seen.add(key);return true;});
}
function project(p:Vec3):[number,number]{
  const ry=.65,rx=-.48;
  let [x,y,z]=p;
  const x1=x*Math.cos(ry)+z*Math.sin(ry), z1=-x*Math.sin(ry)+z*Math.cos(ry);
  const y1=y*Math.cos(rx)-z1*Math.sin(rx);
  return [x1,y1];
}
function hull(points:[number,number][]):[number,number][]{
  if(points.length<3)return points;
  const cx=points.reduce((s,p)=>s+p[0],0)/points.length,cy=points.reduce((s,p)=>s+p[1],0)/points.length;
  return [...points].sort((a,b)=>Math.atan2(a[1]-cy,a[0]-cx)-Math.atan2(b[1]-cy,b[0]-cx));
}
export function MillerPlane({cell,h,k,l}: {cell:Cell;h:number;k:number;l:number}){
  const corners:Vec3[]=[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1],[1,1,1]];
  const cart=corners.map(p=>fractionalToCartesian(cell,p));
  const pc=cart.map(project);
  const all=[...pc,...planeIntersections(h,k,l).map(p=>project(fractionalToCartesian(cell,p)))];
  const minx=Math.min(...all.map(p=>p[0])),maxx=Math.max(...all.map(p=>p[0])),miny=Math.min(...all.map(p=>p[1])),maxy=Math.max(...all.map(p=>p[1]));
  const sx=(v:number)=>45+(v-minx)/(maxx-minx||1)*410, sy=(v:number)=>275-(v-miny)/(maxy-miny||1)*230;
  const linePairs=[[0,1],[0,2],[0,3],[1,4],[1,5],[2,4],[2,6],[3,5],[3,6],[4,7],[5,7],[6,7]];
  const plane=hull(planeIntersections(h,k,l).map(p=>project(fractionalToCartesian(cell,p))));
  return <div className="planeFrame"><svg viewBox="0 0 500 310">
    <defs><linearGradient id="planeG" x1="0" x2="1"><stop stopColor="#f472b6" stopOpacity=".72"/><stop offset="1" stopColor="#fbbf24" stopOpacity=".65"/></linearGradient></defs>
    {linePairs.map(([a,b],i)=><line key={i} x1={sx(pc[a][0])} y1={sy(pc[a][1])} x2={sx(pc[b][0])} y2={sy(pc[b][1])} stroke="#7dd3fc" strokeWidth="2" opacity=".7"/>)}
    {plane.length>=3&&<polygon points={plane.map(p=>`${sx(p[0])},${sy(p[1])}`).join(' ')} fill="url(#planeG)" stroke="#fde68a" strokeWidth="2"/>}
    <text x="250" y="297" textAnchor="middle" className="axisTitle">({h} {k} {l}) plane in the unit cell</text>
    {plane.length<3&&<text x="250" y="155" textAnchor="middle" fill="#fca5a5" fontSize="14">Plane does not intersect this displayed cell cleanly.</text>}
  </svg></div>;
}
