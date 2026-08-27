import type { ParsedCif } from './types';
import { cellVolume } from './math';

export type Check = { label:string; state:'ok'|'warn'|'info'; value:string; detail:string };

function symmetryCheck(cif: ParsedCif): Check {
  if (cif.symmetrySource === 'explicit-cif') {
    return {label:'Symmetry ops', state:'ok', value:`${cif.symOps.length} explicit`, detail:'The complete operation list was read directly from the CIF and can be expanded locally.'};
  }
  if (cif.symmetrySource === 'standard-setting') {
    return {label:'Symmetry ops', state:'ok', value:`${cif.symOps.length} standard`, detail:`No explicit loop was present. Crystal AI resolved a locally verified standard-setting operation set${cif.spaceGroupNumber?` for IT #${cif.spaceGroupNumber}`:''}.`};
  }
  return {label:'Symmetry ops', state:'info', value:'Centering only', detail:'No explicit loop or verified standard-setting operation set is available. Packing/XRD use only lattice-centering fallback where applicable.'};
}

export function cifChecks(cif: ParsedCif): Check[] {
  const occIssues=cif.atoms.filter(a=>Math.abs(a.occupancy-1)>.001).length;
  const anisoCount=cif.atoms.filter(a=>a.uAniso!==undefined).length;
  const hasAdp=cif.atoms.some(a=>a.uAniso!==undefined||a.uIso!==undefined||a.bIso!==undefined);
  const checks: Check[]=[
    {label:'Unit cell', state:cif.cell?'ok':'warn', value:cif.cell?`${cellVolume(cif.cell).toFixed(2)} Å³`:'Missing', detail:cif.cell?'Six cell parameters parsed.':'Diffraction geometry requires a complete cell.'},
    {label:'Space group', state:cif.spaceGroup?'ok':'warn', value:cif.spaceGroup||'Missing', detail:cif.spaceGroupNumber?`International Tables number ${cif.spaceGroupNumber}.`:'Hermann–Mauguin symbol if available.'},
    {label:'Atomic sites', state:cif.atoms.length?'ok':'warn', value:`${cif.atoms.length}`, detail:cif.atoms.length?'Fractional-coordinate sites parsed.':'No atom-site fractional coordinates detected.'},
    symmetryCheck(cif),
    {label:'Occupancy', state:occIssues?'warn':'ok', value:occIssues?`${occIssues} non-unit`:'Unit/default', detail:occIssues?'Check partial occupancy/disorder before quantitative interpretation.':'No partial occupancy was detected in parsed sites.'},
    {label:'Displacement', state:hasAdp?'ok':'info', value:anisoCount?`${anisoCount} anisotropic`:hasAdp?'U/B isotropic':'Not found', detail:anisoCount?'Anisotropic Uij/Bij information is available for the v0.3 ellipsoid explorer.':hasAdp?'Isotropic displacement information can attenuate approximate XRD intensities.':'No displacement parameter was parsed.'},
    {label:'R factor', state:cif.rFactor!==undefined?'ok':'info', value:cif.rFactor!==undefined?cif.rFactor.toFixed(4):'Not reported', detail:'A low R factor alone does not establish overall structure quality.'},
    {label:'Temperature', state:cif.temperatureK!==undefined?'ok':'info', value:cif.temperatureK!==undefined?`${cif.temperatureK} K`:'Not reported', detail:'Measurement temperature can matter for cell dimensions and phase identity.'},
  ];
  return checks;
}
