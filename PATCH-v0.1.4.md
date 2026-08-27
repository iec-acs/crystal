# Crystal AI v0.1.4 — symmetry resolver

This patch fixes the Symmetry tab when a CIF reports a space group but omits the explicit symmetry-operation loop.

## Resolution priority

1. **Explicit CIF operations** (`_space_group_symop_operation_xyz` and supported aliases) — highest confidence.
2. **Locally verified standard-setting operation library** — used only for space groups currently covered by Crystal AI.
3. **Centering-only fallback** — retained for unresolved/ambiguous settings; the UI says so instead of pretending a full operation set is known.

## Standard settings covered in v0.1.4

- IT #1 `P 1`
- IT #2 `P -1`
- IT #113 `P -4 21 m` (8 operations; built-in Urea example)
- IT #221 `P m -3 m` (48 operations)
- IT #225 `F m -3 m` (192 operations; built-in NaCl example)
- IT #229 `I m -3 m` (96 operations)

For `F m -3 m`, the 48 signed-permutation operations of point group `m-3m` are combined with the four F-centering translations, giving 192 operations in the conventional cell.

## UI changes

- The Symmetry tab now distinguishes **CIF-reported** from **standard-setting resolved** operations.
- NaCl now shows `192 standard ops` instead of the old empty-state warning.
- Urea now shows `8 standard ops`.
- Large operation sets show the first 24 and put the remainder behind an expandable section.
- CIF Doctor and Crystal AI context now report the source of the operation set instead of calling inferred operations “explicit.”

## Scientific boundary

Crystal AI does not infer arbitrary space-group settings solely from a Hermann–Mauguin symbol. Some space-group types have alternate settings and/or origin choices. Explicit CIF operations remain the preferred source. The local fallback is deliberately limited to verified standard settings.

## Independent patch files

- `components/CrystalWorkbench.tsx`
- `app/globals.css`
- `lib/crystal/cif.ts`
- `lib/crystal/doctor.ts`
- `lib/crystal/types.ts`
- `lib/crystal/spacegroup.ts` (new)

No Vercel environment variables or Supabase changes are required.
