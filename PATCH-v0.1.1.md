# Crystal AI v0.1.1 patch

## Fixes

- Fixes 3D rendering of ordinary small-molecule crystallographic CIF files that use `_atom_site_fract_x/y/z` coordinates.
- Converts parsed fractional coordinates to Cartesian coordinates locally and emits a minimal crystallographic PDB stream for NGL.
- Preserves unit-cell dimensions and Hermann-Mauguin space-group symbol through the PDB `CRYST1` record, allowing NGL `UNITCELL` and `SUPERCELL` assemblies to remain available.
- Preserves site occupancy and isotropic U/B information where present.
- Shows the underlying viewer error message instead of only a generic NGL failure.
- Makes `001_initial.sql` safe to rerun by dropping the named RLS policies before recreating them.

## Why

NGL's native CIF reader is mmCIF-oriented and documents Cartesian `_atom_site.Cartn_x/y/z` fields. Standard small-molecule CIFs commonly provide fractional `_atom_site_fract_x/y/z` fields instead. Crystal AI already parses those fractional coordinates, so v0.1.1 adapts them for NGL rather than requiring users to convert files manually.
