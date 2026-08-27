#!/usr/bin/env bash
set -euo pipefail
TMP="${TMPDIR:-/tmp}/crystal-ai-science-qa"
rm -rf "$TMP" && mkdir -p "$TMP"
npx tsc --target ES2022 --module commonjs --moduleResolution node --strict --esModuleInterop --outDir "$TMP" lib/crystal/types.ts lib/crystal/cif.ts lib/crystal/math.ts lib/crystal/xrd.ts lib/crystal/doctor.ts
node - "$TMP" <<'NODE'
const fs=require('fs'); const path=require('path'); const base=process.argv[2];
const {parseCif}=require(path.join(base,'cif.js'));
const {dSpacing}=require(path.join(base,'math.js'));
const {powderPattern}=require(path.join(base,'xrd.js'));
const cif=parseCif(fs.readFileSync('public/examples/nacl.cif','utf8'));
if(!cif.cell) throw new Error('NaCl cell missing');
const d=dSpacing(cif.cell,1,1,1); const tt=2*Math.asin(1.5406/(2*d))*180/Math.PI;
if(Math.abs(d-3.25637)>0.002) throw new Error(`d111 failed: ${d}`);
if(Math.abs(tt-27.37)>0.08) throw new Error(`Bragg failed: ${tt}`);
if(cif.crystalSystem!=='cubic') throw new Error('space-group crystal-system inference failed');
if(!powderPattern(cif.cell,cif.atoms,cif.spaceGroup,cif.symOps).length) throw new Error('XRD empty');
console.log('science QA passed:', {d111:d, twoTheta111:tt, crystalSystem:cif.crystalSystem});
NODE
