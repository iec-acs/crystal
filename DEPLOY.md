# Crystal AI v0.3 deployment

## GitHub -> Vercel

Upload the cumulative v0.3 patch to the root of the existing `crystal` repository and commit to `main`. Vercel should deploy automatically.

## Vercel variables

Required only for the optional Supabase cloud layer:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=https://crystal-ecru.vercel.app
```

Optional AI:

```text
GROQ_API_KEY          Secret
GROQ_MODEL            Config (optional)
```

Optional Crossref identification:

```text
CROSSREF_MAILTO       Config (optional)
```

No Google Client Secret belongs in Vercel for this Supabase OAuth design.

## Supabase

Existing v0.2 database/storage setup remains valid. No v0.3 migration is required.

For Google login, configure **Authentication -> Sign In / Providers -> Google** and follow `GOOGLE-LOGIN-SETUP.md`.

## Smoke test after deployment

1. Header shows `v0.3.0`.
2. COD search accepts `NaCl`, `Na Cl`, `Cl Na`, `nacl` and `cl na`.
3. Every analysis tab has a distinct active color.
4. Structure -> Stable 3D remains responsive after repeated rotation/zoom.
5. Morphology -> animated habit sandbox responds to Block/Plate/Needle controls.
6. Ellipsoids -> built-in examples correctly report no ADP if none is in their CIF; an uploaded CIF with Uij activates ellipsoid glyphs.
7. Advanced XRD -> size/strain/FWHM sliders alter the broadened profile.
8. Structure compare -> self comparison gives approximately 100% XRD and packing fingerprint similarity.
9. Teaching -> checkpoint navigation opens the intended tab and can hand a prompt to Crystal AI.
10. Continue with Google -> Google -> Supabase -> `/auth/callback` -> signed-in Crystal AI.
11. Save private / share read-only still work.
