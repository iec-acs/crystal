# Crystal AI v0.3.0

Crystal AI is a colorful, browser-first crystallography workbench for teaching, structure inspection, screening and community use. Deterministic crystallography stays in code. Groq is optional and is used only for explanation/synthesis.

## v0.3 at a glance

### Structure acquisition
- Local CIF upload / drag-and-drop. Nothing is uploaded until the user explicitly saves.
- First-class Crystallography Open Database (COD) search/import with forgiving formula normalization (`NaCl`, `Na Cl`, `Cl Na`, `nacl`, `cl na` -> `Cl Na`).
- Built-in NaCl and urea teaching CIFs.

### Core crystallography
- Stable Canvas 3D viewer plus optional NGL WebGL.
- Crystal passport.
- Symmetry explorer with explicit-CIF operations or locally verified standard-setting operations where implemented.
- Miller-plane explorer.
- Powder XRD with clickable peak <-> plane linking.
- Reciprocal lattice explorer.
- Hydrogen-bond geometry screen using explicit H atoms only.
- Wyckoff/orbit explorer.
- CIF Doctor.

### New in v0.3
- **Morphology habit sandbox**: animated faceted habit proxy using the actual unit-cell basis and adjustable face persistence. It is intentionally not presented as a surface-energy morphology prediction.
- **Thermal ellipsoid / ADP explorer**: parses common anisotropic `_atom_site_aniso_U_ij` loops and `_atom_site_aniso_B_ij` loops (B converted to U with `B=8*pi^2*U`), plus isotropic U/B when available. The compact projection is a teaching visualization, not publication ORTEP output.
- **Advanced diffraction**: dynamic broadened profile with Cu Kalpha1/Kalpha2 splitting, Scherrer-style crystallite-size broadening, simple strain broadening and instrumental FWHM controls. Still not a Rietveld/refinement engine.
- **Coordinate-level structure comparison**: existing formula/cell/XRD polymorph screen now also includes a periodic pair-distance packing fingerprint similarity. It is not an atom-mapped RMSD or a polymorph assignment.
- **AI-guided teaching mode**: six deterministic checkpoints that open the relevant analysis tab and can optionally hand a grounded teaching prompt to Crystal AI/Groq.
- **Color/motion system**: every analysis tab has its own accent palette, animated active state, themed cards and lightweight entry transitions. `prefers-reduced-motion` is respected.
- **Google-first Supabase sign-in**: Google OAuth is the primary cloud sign-in button. Email magic link remains available as an optional fallback.

## Scientific boundary

Crystal AI v0.3 is a teaching/workbench application, not a structure-refinement, publication-validation or crystal-growth prediction package.

- Powder XRD uses CIF coordinates/occupancies plus a simple atomic-number scattering proxy and optional isotropic displacement attenuation.
- Advanced XRD broadening is educational: Scherrer-style size and simplified strain/instrument terms are not a refinement model.
- Morphology controls teach the relation between relative face persistence and external habit; real morphology needs face-specific surface/attachment energetics and growth conditions.
- The thermal-ellipsoid view reads reported displacement parameters but is not publication-grade ORTEP output.
- H-bond analysis is geometric and requires explicit H coordinates.
- Structure comparison is a screening fingerprint, not a proof of polymorphism or atom-mapped structural equivalence.
- Literature RAG is based on retrieved Crossref metadata/available abstracts, not paywalled full text.

## Run locally

Requirements: Node.js 22+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

No Supabase or AI key is required for the local crystallography tabs.

## Optional Groq AI

In `.env.local` or Vercel server environment variables:

```env
GROQ_API_KEY=your_key
GROQ_MODEL=openai/gpt-oss-120b
```

`GROQ_API_KEY` is server-only. Never prefix it with `NEXT_PUBLIC_` and never commit it to GitHub.

## Optional Supabase cloud save/share

1. Create a Supabase project.
2. Run `supabase/migrations/001_initial.sql` once.
3. Create a **private** Storage bucket named exactly `crystal-files`.
4. Run `supabase/migrations/002_public_sharing.sql` once for opt-in read-only share links.
5. Configure auth. v0.3 recommends Google; email may remain enabled as fallback.
6. Add to Vercel:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SITE_URL=https://YOUR_PRODUCTION_DOMAIN
```

Google OAuth client ID/secret belong in **Supabase Auth provider settings**, not Vercel and not GitHub. See `GOOGLE-LOGIN-SETUP.md`.

The `crystal-files` bucket stays private. Public project sharing is explicit and RLS-restricted.

## COD and Crossref

COD search/CIF retrieval requires no API key.

Crossref metadata search requires no API key. `CROSSREF_MAILTO` is optional:

```env
CROSSREF_MAILTO=you@example.org
```

## QA

```bash
npm run qa:science
```

The deterministic QA covers NaCl d-spacing/Bragg angle, standard symmetry operation count, reciprocal metrics, Wyckoff labels, urea H-bond candidate screening, self-XRD comparison, packing fingerprint self-similarity, anisotropic ADP parsing and COD formula normalization.
