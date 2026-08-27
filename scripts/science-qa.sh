#!/usr/bin/env bash
set -euo pipefail
TMP="${TMPDIR:-/tmp}/crystal-ai-science-qa"
rm -rf "$TMP" && mkdir -p "$TMP"
tsc --target ES2022 --module commonjs --moduleResolution node --strict --esModuleInterop --outDir "$TMP" \
  lib/crystal/types.ts lib/crystal/cif.ts lib/crystal/math.ts lib/crystal/spacegroup.ts \
  lib/crystal/xrd.ts lib/crystal/doctor.ts lib/crystal/reciprocal.ts lib/crystal/wyckoff.ts \
  lib/crystal/hbond.ts lib/crystal/compare.ts lib/crystal/codFormula.ts
node - "$TMP" <<'NODE'
const fs=require('fs'); const path=require('path'); const base=process.argv[2];
const {parseCif}=require(path.join(base,'cif.js'));
const {dSpacing}=require(path.join(base,'math.js'));
const {powderPattern}=require(path.join(base,'xrd.js'));
const {reciprocalMetrics}=require(path.join(base,'reciprocal.js'));
const {wyckoffSites}=require(path.join(base,'wyckoff.js'));
const {hydrogenBonds}=require(path.join(base,'hbond.js'));
const {compareStructures}=require(path.join(base,'compare.js'));

const nacl=parseCif(fs.readFileSync('public/examples/nacl.cif','utf8'));
const urea=parseCif(fs.readFileSync('public/examples/urea.cif','utf8'));
if(!nacl.cell||!urea.cell) throw new Error('example cell missing');

const d=dSpacing(nacl.cell,1,1,1); const tt=2*Math.asin(1.5406/(2*d))*180/Math.PI;
if(Math.abs(d-3.25637)>0.002) throw new Error(`d111 failed: ${d}`);
if(Math.abs(tt-27.37)>0.08) throw new Error(`Bragg failed: ${tt}`);
if(nacl.crystalSystem!=='cubic') throw new Error('NaCl crystal-system inference failed');
if(nacl.symOps.length!==192) throw new Error(`NaCl symmetry count failed: ${nacl.symOps.length}`);
const xrd=powderPattern(nacl.cell,nacl.atoms,nacl.spaceGroup,nacl.symOps,1.5406,70);
if(xrd.length<6) throw new Error('NaCl XRD unexpectedly short');
const recip=reciprocalMetrics(nacl.cell);
if(Math.abs(recip.aStar-1/5.6402)>1e-6) throw new Error('reciprocal metric failed');
const wy=wyckoffSites(nacl);
if(wy[0]?.resolvedLetter!=='a'||wy[1]?.resolvedLetter!=='b') throw new Error('NaCl Wyckoff labels failed');
const hb=hydrogenBonds(urea);
if(!hb.some(x=>x.donorElement==='N'&&x.acceptorElement==='O'&&x.angle>=120)) throw new Error('Urea H-bond candidate missing');
const unlike=compareStructures(nacl,urea);
if(unlike.sameFormula!==false) throw new Error('comparison formula mismatch failed');
const same=compareStructures(nacl,nacl);
if(same.sameFormula!==true||Math.abs((same.xrdScore||0)-100)>1e-6||Math.abs((same.packingScore||0)-100)>1e-6) throw new Error('self-comparison failed');

const adp=parseCif(`data_adp\n_cell_length_a 5\n_cell_length_b 5\n_cell_length_c 5\n_cell_angle_alpha 90\n_cell_angle_beta 90\n_cell_angle_gamma 90\nloop_\n_atom_site_label\n_atom_site_type_symbol\n_atom_site_fract_x\n_atom_site_fract_y\n_atom_site_fract_z\nC1 C 0 0 0\nloop_\n_atom_site_aniso_label\n_atom_site_aniso_U_11\n_atom_site_aniso_U_22\n_atom_site_aniso_U_33\n_atom_site_aniso_U_12\n_atom_site_aniso_U_13\n_atom_site_aniso_U_23\nC1 .010 .020 .030 0 0 0`);
if(!adp.atoms[0]?.uAniso||Math.abs(adp.atoms[0].uAniso.u33-.03)>1e-10) throw new Error('anisotropic ADP parser failed');
const {normalizeCodFormula}=require(path.join(base,'codFormula.js'));
for(const q of ['NaCl','Na Cl','Cl Na','nacl','cl na']) if(normalizeCodFormula(q)!=='Cl Na') throw new Error(`COD normalization failed: ${q}`);

console.log('science QA passed:', {
  d111:d,
  twoTheta111:tt,
  NaClSymmetry:nacl.symOps.length,
  reciprocalAStar:recip.aStar,
  NaClWyckoff:wy.map(x=>`${x.multiplicity}${x.resolvedLetter||'?'}`),
  ureaHBonds:hb.length,
  selfXrdOverlap:same.xrdScore,
  selfPackingFingerprint:same.packingScore,
  anisotropicParser:adp.atoms[0].uAniso,
});
NODE
