# Crystal AI v0.2.2 — COD import UX patch

## What changed

COD search is no longer mixed into the crystallography analysis tabs. It now sits directly below the local CIF upload area inside a dedicated **Get a structure** section.

Formula input is normalized in one shared client/server utility before COD is queried. These all resolve to the same COD formula:

- `Cl Na` -> `Cl Na`
- `NaCl` -> `Cl Na`
- `Na Cl` -> `Cl Na`
- `cl na` -> `Cl Na`
- `nacl` -> `Cl Na`
- `NACL` -> `Cl Na`

The interface displays the normalized query live. Optional metadata, space-group, and IT-number filters are tucked into **Advanced filters**, because COD combines populated filters with AND.

Results are limited to 12 cards initially, with a Show all button for broad searches. Loading a result activates the CIF and scrolls to the active-structure passport.

## Deployment

No new Supabase migration or Vercel environment variable is required. Upload the patch contents to the repository root and commit to `main`; Vercel can deploy automatically.
