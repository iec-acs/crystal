import type { ParsedCif } from './types';
import { fractionalToCartesian } from './math';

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

/**
 * NGL's CIF parser is mmCIF-oriented and expects Cartesian _atom_site.Cartn_*
 * fields. Many small-molecule crystallographic CIFs instead contain fractional
 * _atom_site_fract_* coordinates. We already parse those deterministically, so
 * this adapter emits a minimal crystallographic PDB stream for NGL display.
 *
 * CRYST1 preserves the unit cell + Hermann-Mauguin symbol, which allows NGL to
 * build UNITCELL and SUPERCELL crystallographic assemblies. HETATM records use
 * Cartesian coordinates derived from the exact CIF cell geometry.
 */
export function cifToNglPdb(cif: ParsedCif): string | null {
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

  const lines = [cryst1, 'REMARK 950 Generated locally by Crystal AI from CIF fractional coordinates'];

  cif.atoms.forEach((atom, index) => {
    const [x, y, zc] = fractionalToCartesian(cell, [atom.x, atom.y, atom.z]);
    const serial = (index + 1) % 100000;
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
