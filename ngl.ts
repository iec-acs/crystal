import type { AtomSite, ParsedCif, Vec3 } from './types';
import { expandAtoms, fractionalToCartesian } from './math';

export type ViewerAssembly = 'AU' | 'UNITCELL' | 'SUPERCELL';

function elementSymbol(raw: string): string {
  const letters = (raw || 'X').replace(/[^A-Za-z]/g, '');
  if (!letters) return 'X';
  return letters.length > 1
    ? letters[0].toUpperCase() + letters[1].toLowerCase()
    : letters[0].toUpperCase();
}

function pdbAtomName(label: string, element: string): string {
  const cleaned = (label || element).replace(/[^A-Za-z0-9]/g, '').slice(0, 4) || element;
  return cleaned.padEnd(4, ' ');
}

function finiteOr(value: number | undefined, fallback: number): number {
  return Number.isFinite(value) ? (value as number) : fallback;
}

type DisplayAtom = AtomSite & { shift?: Vec3 };

export function displayAtomsForAssembly(cif: ParsedCif, assembly: ViewerAssembly): DisplayAtom[] {
  if (assembly === 'AU') return cif.atoms;

  // Generate the unit-cell contents ourselves. This keeps the display consistent
  // with the deterministic app calculations and avoids relying on NGL's internal
  // crystallographic assembly machinery for small-molecule CIFs.
  const unit = expandAtoms(cif.atoms, cif.symOps, cif.spaceGroup);
  if (assembly === 'UNITCELL') return unit;

  // A 2x2x2 neighborhood gives useful packing context while remaining light
  // enough for laptops/phones. Keeping this explicit also avoids accidental
  // large symmetry assemblies that can make WebGL interaction sluggish.
  const out: DisplayAtom[] = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    const shift: Vec3 = [i, j, k];
    for (const atom of unit) out.push({ ...atom, shift });
  }
  return out;
}

/**
 * Convert standard crystallographic CIF fractional sites into a compact PDB
 * stream that NGL renders reliably. CRYST1 preserves the reported cell/space
 * group, while coordinates for unit-cell/supercell modes are expanded locally.
 */
export function cifToNglPdb(cif: ParsedCif, assembly: ViewerAssembly = 'AU'): string | null {
  if (!cif.cell || !cif.atoms.length) return null;

  const cell = cif.cell;
  const sg = (cif.spaceGroup || 'P 1').replace(/[\r\n]/g, ' ').trim().slice(0, 11);
  const z = Math.max(1, Math.min(9999, Math.round(finiteOr(cif.z, 1))));

  const cryst1 =
    'CRYST1' +
    cell.a.toFixed(3).padStart(9) +
    cell.b.toFixed(3).padStart(9) +
    cell.c.toFixed(3).padStart(9) +
    cell.alpha.toFixed(2).padStart(7) +
    cell.beta.toFixed(2).padStart(7) +
    cell.gamma.toFixed(2).padStart(7) +
    ' ' + sg.padEnd(11, ' ') +
    String(z).padStart(4, ' ');

  const atoms = displayAtomsForAssembly(cif, assembly);
  const lines = [
    cryst1,
    `REMARK 950 Crystal AI display mode ${assembly}; coordinates generated locally from CIF fractional sites`,
  ];

  atoms.forEach((atom, index) => {
    const shift = atom.shift || [0, 0, 0] as Vec3;
    const [x, y, zc] = fractionalToCartesian(cell, [atom.x + shift[0], atom.y + shift[1], atom.z + shift[2]]);
    const serial = ((index + 1) % 99999) || 1;
    const element = elementSymbol(atom.element);
    const atomName = pdbAtomName(atom.label, element);
    const occ = Math.max(0, Math.min(1, finiteOr(atom.occupancy, 1)));
    const b = atom.bIso !== undefined
      ? Math.max(0, atom.bIso)
      : atom.uIso !== undefined
        ? Math.max(0, 8 * Math.PI * Math.PI * atom.uIso)
        : 0;

    const line =
      'HETATM' +
      String(serial).padStart(5, ' ') + ' ' +
      atomName + ' ' +
      'XTL' + ' ' +
      'A' +
      String(1).padStart(4, ' ') + '    ' +
      x.toFixed(3).padStart(8, ' ') +
      y.toFixed(3).padStart(8, ' ') +
      zc.toFixed(3).padStart(8, ' ') +
      occ.toFixed(2).padStart(6, ' ') +
      b.toFixed(2).padStart(6, ' ') +
      '          ' +
      element.padStart(2, ' ');
    lines.push(line);
  });

  lines.push('END');
  return lines.join('\n') + '\n';
}
