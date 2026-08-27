# Crystal AI v0.3.1 COD resilience hotfix

This hotfix keeps the v0.3 science/UI feature set and makes COD search safer for broad metadata queries.

## What changed

- COD search now uses a two-stage preview:
  1. retrieve matching COD IDs with `format=lst`;
  2. retrieve JSON metadata only for the first 40 exact IDs.
- Broad text searches no longer ask Vercel to download an unbounded JSON result body.
- UI reports the total COD match count separately from the bounded metadata preview.
- Formula normalization remains tolerant of `NaCl`, `Na Cl`, `Cl Na`, `nacl`, and `cl na`.
- No Supabase, Google OAuth, Groq, or Vercel environment-variable changes are required.
