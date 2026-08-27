# Crystal AI v0.2.0 patch

Upgrade target: the deployed v0.1.x Crystal AI repository.

## New capability

- COD search/import
- polymorph screening comparison
- reciprocal lattice explorer
- explicit-H hydrogen-bond explorer
- Wyckoff/symmetry-orbit explorer
- Crossref metadata/abstract literature RAG + optional Groq synthesis
- opt-in read-only project sharing
- cumulative v0.1 fixes retained: Stable 3D, visible XRD peaks, Groq explainer, expanded NaCl/Urea symmetry handling

## Required deployment action

After committing the v0.2 files, run:

```text
supabase/migrations/002_public_sharing.sql
```

once in Supabase SQL Editor if you want share links.

Do not make `crystal-files` public.

## New environment variables

None are required for COD/Crossref search.

Optional:

```text
CROSSREF_MAILTO=<contact email for Crossref polite pool>
```

Keep the existing Groq and Supabase variables.
