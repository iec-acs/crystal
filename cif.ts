import type { AtomSite, Cell, ParsedCif } from './types';
import { resolveSymmetryOperations } from './spacegroup';

const unquote = (s: string) => {
  const t = s.trim();
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) return t.slice(1, -1);
  return t;
};

export function cifNumber(value?: string): number | undefined {
  if (!value || value === '?' || value === '.') return undefined;
  const m = unquote(value).match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?)/);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

export function tokenizeCifLine(line: string): string[] {
  const out: string[] = [];
  let token = '';
  let quote = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      token += ch;
      if (ch === quote) quote = '';
    } else if (ch === "'" || ch === '"') {
      quote = ch;
      token += ch;
    } else if (/\s/.test(ch)) {
      if (token) { out.push(token); token = ''; }
    } else if (ch === '#') {
      break;
    } else {
      token += ch;
    }
  }
  if (token) out.push(token);
  return out;
}

function pick(tags: Record<string, string>, ...keys: string[]) {
  for (const key of keys) if (tags[key] !== undefined) return unquote(tags[key]);
  return undefined;
}

export function parseCif(text: string): ParsedCif {
  const lines = text.replace(/\r/g, '').split('\n');
  const tags: Record<string, string> = {};
  const loops: Array<{ headers: string[]; rows: string[][] }> = [];
  let dataName: string | undefined;
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line || line.startsWith('#')) { i++; continue; }
    if (line.toLowerCase().startsWith('data_')) { dataName = line.slice(5).trim(); i++; continue; }

    if (line.toLowerCase() === 'loop_') {
      i++;
      const headers: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('_')) {
        headers.push(lines[i].trim().split(/\s+/)[0].toLowerCase());
        i++;
      }
      const tokens: string[] = [];
      while (i < lines.length) {
        const next = lines[i].trim();
        if (!next || next.startsWith('#')) { i++; continue; }
        if (next.startsWith('_') || next.toLowerCase() === 'loop_' || next.toLowerCase().startsWith('data_')) break;
        tokens.push(...tokenizeCifLine(lines[i]));
        i++;
      }
      const rows: string[][] = [];
      for (let j = 0; headers.length && j + headers.length <= tokens.length; j += headers.length) {
        rows.push(tokens.slice(j, j + headers.length));
      }
      loops.push({ headers, rows });
      continue;
    }

    if (line.startsWith('_')) {
      const toks = tokenizeCifLine(raw);
      const key = toks[0].toLowerCase();
      if (toks.length > 1) {
        tags[key] = toks.slice(1).join(' ');
        i++;
      } else {
        i++;
        while (i < lines.length && !lines[i].trim()) i++;
        if (i < lines.length) {
          if (lines[i].startsWith(';')) {
            const multi: string[] = [lines[i].slice(1)];
            i++;
            while (i < lines.length && !lines[i].startsWith(';')) { multi.push(lines[i]); i++; }
            if (i < lines.length) i++;
            tags[key] = multi.join('\n');
          } else {
            tags[key] = lines[i].trim();
            i++;
          }
        }
      }
      continue;
    }
    i++;
  }

  const cellVals = {
    a: cifNumber(tags['_cell_length_a']), b: cifNumber(tags['_cell_length_b']), c: cifNumber(tags['_cell_length_c']),
    alpha: cifNumber(tags['_cell_angle_alpha']), beta: cifNumber(tags['_cell_angle_beta']), gamma: cifNumber(tags['_cell_angle_gamma']),
  };
  const cell: Cell | undefined = Object.values(cellVals).every(v => typeof v === 'number') ? cellVals as Cell : undefined;

  const atoms: AtomSite[] = [];
  const symOps: string[] = [];
  for (const loop of loops) {
    const idx = (names: string[]) => names.map(n => loop.headers.indexOf(n)).find(v => v >= 0) ?? -1;
    const xI = idx(['_atom_site_fract_x']);
    const yI = idx(['_atom_site_fract_y']);
    const zI = idx(['_atom_site_fract_z']);
    if (xI >= 0 && yI >= 0 && zI >= 0) {
      const labelI = idx(['_atom_site_label']);
      const elemI = idx(['_atom_site_type_symbol']);
      const occI = idx(['_atom_site_occupancy']);
      const uI = idx(['_atom_site_u_iso_or_equiv']);
      const bI = idx(['_atom_site_b_iso_or_equiv']);
      const wyI = idx(['_atom_site_wyckoff_symbol', '_atom_site_wyckoff_label']);
      const multI = idx(['_atom_site_symmetry_multiplicity']);
      const siteSymI = idx(['_atom_site_site_symmetry', '_atom_site_site_symmetry_symbol']);
      for (const row of loop.rows) {
        const x = cifNumber(row[xI]), y = cifNumber(row[yI]), zc = cifNumber(row[zI]);
        if (x === undefined || y === undefined || zc === undefined) continue;
        const label = labelI >= 0 ? unquote(row[labelI]) : `A${atoms.length + 1}`;
        const inferred = label.replace(/[^A-Za-z]/g, '').match(/^[A-Z][a-z]?/)?.[0] || 'X';
        atoms.push({
          label,
          element: elemI >= 0 ? unquote(row[elemI]).replace(/[^A-Za-z]/g, '') || inferred : inferred,
          x, y, z: zc,
          occupancy: occI >= 0 ? (cifNumber(row[occI]) ?? 1) : 1,
          uIso: uI >= 0 ? cifNumber(row[uI]) : undefined,
          bIso: bI >= 0 ? cifNumber(row[bI]) : undefined,
          wyckoff: wyI >= 0 ? unquote(row[wyI]) : undefined,
          multiplicity: multI >= 0 ? cifNumber(row[multI]) : undefined,
          siteSymmetry: siteSymI >= 0 ? unquote(row[siteSymI]) : undefined,
        });
      }
    }

    const symI = idx([
      '_space_group_symop_operation_xyz',
      '_space_group_symop.operation_xyz',
      '_symmetry_equiv_pos_as_xyz',
      '_symmetry_equiv.pos_as_xyz',
    ]);
    if (symI >= 0) for (const row of loop.rows) if (row[symI]) symOps.push(unquote(row[symI]));
  }

  // Attach anisotropic displacement parameters from the common atom_site_aniso loop.
  // CIF B_ij values are converted to U_ij with B = 8*pi^2*U.
  const atomByLabel = new Map(atoms.map(a => [a.label, a]));
  const bToU = 1 / (8 * Math.PI * Math.PI);
  for (const loop of loops) {
    const index = (names: string[]) => names.map(n => loop.headers.indexOf(n)).find(v => v >= 0) ?? -1;
    const labelI = index(['_atom_site_aniso_label']);
    if (labelI < 0) continue;
    const uIdx = [
      index(['_atom_site_aniso_u_11', '_atom_site_aniso.u_11']),
      index(['_atom_site_aniso_u_22', '_atom_site_aniso.u_22']),
      index(['_atom_site_aniso_u_33', '_atom_site_aniso.u_33']),
      index(['_atom_site_aniso_u_12', '_atom_site_aniso.u_12']),
      index(['_atom_site_aniso_u_13', '_atom_site_aniso.u_13']),
      index(['_atom_site_aniso_u_23', '_atom_site_aniso.u_23']),
    ];
    const bIdx = [
      index(['_atom_site_aniso_b_11', '_atom_site_aniso.b_11']),
      index(['_atom_site_aniso_b_22', '_atom_site_aniso.b_22']),
      index(['_atom_site_aniso_b_33', '_atom_site_aniso.b_33']),
      index(['_atom_site_aniso_b_12', '_atom_site_aniso.b_12']),
      index(['_atom_site_aniso_b_13', '_atom_site_aniso.b_13']),
      index(['_atom_site_aniso_b_23', '_atom_site_aniso.b_23']),
    ];
    const useU = uIdx.every(v => v >= 0);
    const useB = !useU && bIdx.every(v => v >= 0);
    if (!useU && !useB) continue;
    const ids = useU ? uIdx : bIdx;
    for (const row of loop.rows) {
      const label = unquote(row[labelI] || '');
      const atom = atomByLabel.get(label);
      if (!atom) continue;
      const values = ids.map(j => cifNumber(row[j]));
      if (values.some(v => v === undefined)) continue;
      const f = useB ? bToU : 1;
      atom.uAniso = {
        u11: values[0]! * f, u22: values[1]! * f, u33: values[2]! * f,
        u12: values[3]! * f, u13: values[4]! * f, u23: values[5]! * f,
      };
    }
  }

  const sgNumber = cifNumber(pick(tags, '_space_group_it_number', '_symmetry_int_tables_number'));
  const spaceGroup = pick(tags, '_space_group_name_h-m_alt', '_symmetry_space_group_name_h-m', '_space_group.name_h-m_alt');
  const resolvedSymmetry = resolveSymmetryOperations(symOps, sgNumber, spaceGroup);

  const warnings: string[] = [];
  if (!cell) warnings.push('Complete unit-cell parameters were not found.');
  if (!atoms.length) warnings.push('No fractional atomic sites were found.');
  if (resolvedSymmetry.source === 'standard-setting') warnings.push(`No explicit symmetry-operation loop was found; ${resolvedSymmetry.note}`);
  if (resolvedSymmetry.source === 'centering-only') warnings.push('No explicit symmetry-operation loop or locally verified standard-setting operation set was found; lattice-centering fallback is used for some calculations.');

  const explicitSystem = pick(tags, '_space_group_crystal_system', '_symmetry_cell_setting');
  const inferredSystem = sgNumber === undefined ? undefined : sgNumber <= 2 ? 'triclinic' : sgNumber <= 15 ? 'monoclinic' : sgNumber <= 74 ? 'orthorhombic' : sgNumber <= 142 ? 'tetragonal' : sgNumber <= 167 ? 'trigonal' : sgNumber <= 194 ? 'hexagonal' : sgNumber <= 230 ? 'cubic' : undefined;

  return {
    dataName,
    name: pick(tags, '_chemical_name_common', '_chemical_name_systematic'),
    formula: pick(tags, '_chemical_formula_sum', '_chemical_formula_structural'),
    cell,
    spaceGroup,
    spaceGroupNumber: sgNumber,
    crystalSystem: explicitSystem || inferredSystem,
    temperatureK: cifNumber(pick(tags, '_diffrn_ambient_temperature', '_cell_measurement_temperature')),
    density: cifNumber(pick(tags, '_exptl_crystal_density_diffrn', '_exptl_crystal_density_meas')),
    z: cifNumber(pick(tags, '_cell_formula_units_z')),
    rFactor: cifNumber(pick(tags, '_refine_ls_r_factor_gt', '_refine_ls_r_factor_all')),
    atoms,
    symOps: resolvedSymmetry.operations,
    symmetrySource: resolvedSymmetry.source,
    rawTags: tags,
    warnings,
  };
}
