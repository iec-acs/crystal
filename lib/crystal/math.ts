import type { AtomSite, Cell, Vec3 } from './types';

const rad = (d: number) => d * Math.PI / 180;
export const dot = (a: Vec3, b: Vec3) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
export const scale = (a: Vec3, s: number): Vec3 => [a[0]*s, a[1]*s, a[2]*s];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
export const norm = (a: Vec3) => Math.sqrt(dot(a,a));

export function cellVectors(cell: Cell): [Vec3, Vec3, Vec3] {
  const al = rad(cell.alpha), be = rad(cell.beta), ga = rad(cell.gamma);
  const a: Vec3 = [cell.a, 0, 0];
  const b: Vec3 = [cell.b * Math.cos(ga), cell.b * Math.sin(ga), 0];
  const cx = cell.c * Math.cos(be);
  const cy = cell.c * (Math.cos(al) - Math.cos(be)*Math.cos(ga)) / Math.max(1e-12, Math.sin(ga));
  const cz = Math.sqrt(Math.max(0, cell.c*cell.c - cx*cx - cy*cy));
  const c: Vec3 = [cx, cy, cz];
  return [a,b,c];
}

export function cellVolume(cell: Cell): number {
  const [a,b,c] = cellVectors(cell);
  return Math.abs(dot(a, cross(b,c)));
}

export function reciprocalVectors(cell: Cell): [Vec3, Vec3, Vec3] {
  const [a,b,c] = cellVectors(cell);
  const v = dot(a, cross(b,c));
  return [scale(cross(b,c),1/v), scale(cross(c,a),1/v), scale(cross(a,b),1/v)];
}

export function dSpacing(cell: Cell, h: number, k: number, l: number): number {
  const [as,bs,cs] = reciprocalVectors(cell);
  const g = add(add(scale(as,h), scale(bs,k)), scale(cs,l));
  const gmag = norm(g);
  return gmag > 1e-12 ? 1/gmag : Infinity;
}

export function fractionalToCartesian(cell: Cell, p: Vec3): Vec3 {
  const [a,b,c] = cellVectors(cell);
  return add(add(scale(a,p[0]), scale(b,p[1])), scale(c,p[2]));
}

function parseFraction(s: string): number {
  const t = s.trim();
  if (!t) return 0;
  if (t.includes('/')) {
    const [a,b] = t.split('/').map(Number);
    return b ? a/b : 0;
  }
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
}

function evalCoord(expr: string, xyz: Vec3): number {
  const clean = expr.toLowerCase().replace(/\s+/g,'').replace(/-/g,'+-');
  let v = 0;
  for (let term of clean.split('+').filter(Boolean)) {
    let sign = 1;
    if (term.startsWith('-')) { sign = -1; term = term.slice(1); }
    const variable = ['x','y','z'].find(q => term.includes(q));
    if (variable) {
      const coeffText = term.replace(variable,'');
      const coeff = coeffText ? parseFraction(coeffText) : 1;
      const idx = variable === 'x' ? 0 : variable === 'y' ? 1 : 2;
      v += sign * coeff * xyz[idx];
    } else {
      v += sign * parseFraction(term);
    }
  }
  return ((v % 1) + 1) % 1;
}

export function applySymOp(op: string, p: Vec3): Vec3 | null {
  const parts = op.split(',').map(s => s.trim());
  if (parts.length !== 3) return null;
  try { return [evalCoord(parts[0],p), evalCoord(parts[1],p), evalCoord(parts[2],p)]; }
  catch { return null; }
}

export function centeringTranslations(spaceGroup?: string): Vec3[] {
  const letter = (spaceGroup || 'P').trim().replace(/["']/g,'').charAt(0).toUpperCase();
  const map: Record<string, Vec3[]> = {
    P: [[0,0,0]],
    A: [[0,0,0],[0,.5,.5]],
    B: [[0,0,0],[.5,0,.5]],
    C: [[0,0,0],[.5,.5,0]],
    I: [[0,0,0],[.5,.5,.5]],
    F: [[0,0,0],[0,.5,.5],[.5,0,.5],[.5,.5,0]],
    R: [[0,0,0],[2/3,1/3,1/3],[1/3,2/3,2/3]],
  };
  return map[letter] || map.P;
}

export function expandAtoms(atoms: AtomSite[], symOps: string[], spaceGroup?: string): AtomSite[] {
  const generated: AtomSite[] = [];
  const ops = symOps.length ? symOps : ['x,y,z'];
  const centers = symOps.length ? [[0,0,0] as Vec3] : centeringTranslations(spaceGroup);
  for (const atom of atoms) {
    for (const op of ops) {
      const q = applySymOp(op, [atom.x,atom.y,atom.z]);
      if (!q) continue;
      for (const t of centers) {
        generated.push({...atom, x:(q[0]+t[0])%1, y:(q[1]+t[1])%1, z:(q[2]+t[2])%1});
      }
    }
  }
  const seen = new Set<string>();
  return generated.filter(a => {
    const key = `${a.element}:${Math.round(a.x*10000)}:${Math.round(a.y*10000)}:${Math.round(a.z*10000)}`;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}
