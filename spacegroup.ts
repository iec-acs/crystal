export type SymmetrySource = 'explicit-cif' | 'standard-setting' | 'centering-only';

export type SymmetryResolution = {
  operations: string[];
  source: SymmetrySource;
  note?: string;
};

type Axis = 'x' | 'y' | 'z';
type Shift = 0 | 0.5;

const permutations: Axis[][] = [
  ['x','y','z'],
  ['x','z','y'],
  ['y','x','z'],
  ['y','z','x'],
  ['z','x','y'],
  ['z','y','x'],
];

const signSets: [1|-1,1|-1,1|-1][] = [
  [ 1, 1, 1], [ 1, 1,-1], [ 1,-1, 1], [ 1,-1,-1],
  [-1, 1, 1], [-1, 1,-1], [-1,-1, 1], [-1,-1,-1],
];

function coord(axis: Axis, sign: 1|-1, shift: Shift): string {
  const base = sign === 1 ? axis : `-${axis}`;
  return shift === 0 ? base : `${base}+1/2`;
}

function cubicM3mOperations(centers: [Shift,Shift,Shift][]): string[] {
  const out: string[] = [];
  for (const center of centers) {
    for (const perm of permutations) {
      for (const signs of signSets) {
        out.push([
          coord(perm[0], signs[0], center[0]),
          coord(perm[1], signs[1], center[1]),
          coord(perm[2], signs[2], center[2]),
        ].join(','));
      }
    }
  }
  return Array.from(new Set(out));
}

const P_M3M = cubicM3mOperations([[0,0,0]]);
const F_M3M = cubicM3mOperations([
  [0,0,0],
  [0,0.5,0.5],
  [0.5,0,0.5],
  [0.5,0.5,0],
]);
const I_M3M = cubicM3mOperations([
  [0,0,0],
  [0.5,0.5,0.5],
]);

// International Tables standard setting for No. 113, P -4 21 m.
const P_MINUS4_21_M = [
  'x,y,z',
  '-x,-y,z',
  'y,-x,-z',
  '-y,x,-z',
  '-x+1/2,y+1/2,-z',
  'x+1/2,-y+1/2,-z',
  '-y+1/2,-x+1/2,z',
  'y+1/2,x+1/2,z',
];

function normalizeHm(symbol?: string): string {
  return (symbol || '').toLowerCase().replace(/["']/g,'').replace(/[_\s]+/g,'').replace(/−/g,'-');
}

/**
 * Return a complete operation set only when Crystal AI has a locally verified
 * standard-setting resolver for the reported space group.  We deliberately do
 * not guess operations for arbitrary Hermann-Mauguin symbols: some space-group
 * types have multiple origin/axis settings, and the H-M symbol alone does not
 * always define the origin uniquely.
 */
export function standardSpaceGroupOperations(spaceGroupNumber?: number, spaceGroup?: string): string[] | undefined {
  const hm = normalizeHm(spaceGroup);

  if (spaceGroupNumber === 1 || (!spaceGroupNumber && hm === 'p1')) return ['x,y,z'];
  if (spaceGroupNumber === 2 || (!spaceGroupNumber && hm === 'p-1')) return ['x,y,z','-x,-y,-z'];

  if (spaceGroupNumber === 113 || hm === 'p-421m') return P_MINUS4_21_M;
  if (spaceGroupNumber === 221 || hm === 'pm-3m') return P_M3M;
  if (spaceGroupNumber === 225 || hm === 'fm-3m') return F_M3M;
  if (spaceGroupNumber === 229 || hm === 'im-3m') return I_M3M;

  return undefined;
}

export function resolveSymmetryOperations(
  explicitOperations: string[],
  spaceGroupNumber?: number,
  spaceGroup?: string,
): SymmetryResolution {
  const explicit = Array.from(new Set(explicitOperations.map(op=>op.trim()).filter(Boolean)));
  if (explicit.length) {
    return {
      operations: explicit,
      source: 'explicit-cif',
      note: `${explicit.length} symmetry operations were read directly from the CIF.`,
    };
  }

  const standard = standardSpaceGroupOperations(spaceGroupNumber, spaceGroup);
  if (standard?.length) {
    return {
      operations: standard,
      source: 'standard-setting',
      note: `${standard.length} operations were resolved from Crystal AI's locally verified standard-setting library${spaceGroupNumber ? ` for IT #${spaceGroupNumber}` : ''}.`,
    };
  }

  return {
    operations: [],
    source: 'centering-only',
    note: 'No explicit operation loop or locally verified standard-setting operation set is available; only lattice-centering fallback is used where applicable.',
  };
}
