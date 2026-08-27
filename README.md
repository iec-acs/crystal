# Crystal AI v0.2.0

Crystal AI is a browser-first crystallography workbench for teaching, structure inspection, screening, and community use. Deterministic crystallography stays in code; AI is an optional explanation/synthesis layer.

## v0.2.0 feature map

### Core v0.1 workflow retained and strengthened

- Local CIF upload / drag-and-drop; files stay local until the user explicitly saves.
- Stable Canvas 3D viewer for asymmetric unit, unit cell, and 2x2x2 packing; NGL WebGL remains optional.
- Crystal passport: formula, cell, space group, IT number, temperature, volume, site count.
- Symmetry explorer with explicit-CIF operations or verified standard-setting operations where supported.
- Miller-plane explorer.
- Approximate powder XRD with visible peak sticks/cards and peak -> hkl -> Miller-plane linking.
- CIF Doctor.
- Context-aware Crystal AI using Groq from a server route.
- Supabase email sign-in, private save, and v0.2 opt-in read-only share links.

### New in v0.2

- **COD search/import**: search the Crystallography Open Database by formula, metadata text, space group, IT number, or COD ID, then load the selected CIF with source provenance.
- **Polymorph comparison**: compare the active structure against a local CIF or COD CIF using composition, symmetry/cell descriptors, V/Z when available, and an approximate XRD-overlap score. It is a screening aid, not a polymorph assignment.
- **Reciprocal lattice**: reciprocal metrics plus an interactive projected hkl lattice; selecting a reciprocal point updates the hkl context.
- **Hydrogen-bond explorer**: conservative geometry-based D-H...A candidates using explicit H atoms only; no invented hydrogens.
- **Wyckoff/orbit explorer**: reports CIF Wyckoff labels when present, verified local labels where implemented, and otherwise deterministic symmetry-orbit multiplicity/site-symmetry order without inventing a letter.
- **Literature RAG**: searches open Crossref bibliographic metadata/available deposited abstracts, displays the retrieved records, and can ask Groq to synthesize only from that retrieved set with numbered citations.
- **Read-only project sharing**: a signed-in owner can explicitly publish a saved project, copy `/p/<project-id>`, and make it private again. The Storage bucket remains private; RLS allows GET only for the exact CIF path linked to an explicitly public structure.

## Scientific boundary

Crystal AI v0.2.0 is a teaching/workbench application, not a structure-refinement or publication-validation package.

The powder XRD module uses CIF coordinates/occupancies plus a simple atomic-number scattering proxy and optional isotropic displacement attenuation. It is useful for reflection positions, teaching, quick pattern comparison, and qualitative screening, but it is not a substitute for full X-ray form factors, refinement-grade extinction/multiplicity handling, preferred orientation, instrumental broadening, microstrain, or Rietveld refinement.

The H-bond explorer is geometry-only and needs explicit H coordinates. The polymorph comparator does not prove polymorphism. Wyckoff letters are shown only when they are reported or locally verified for that setting. Literature RAG is metadata/abstract retrieval, not paywalled full-text RAG.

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

The same Groq route powers the Crystal AI explainer and the optional synthesis step in Literature RAG. The literature prompt is instructed to use only the retrieved records and to cite them as `[1]`, `[2]`, and so on.

## Optional Supabase

1. Create a Supabase project.
2. Run `supabase/migrations/001_initial.sql` once.
3. Create a **private** Storage bucket named exactly `crystal-files`.
4. For v0.2 sharing, run `supabase/migrations/002_public_sharing.sql` once.
5. Enable Email auth and configure your production/localhost redirect URLs.
6. Add:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
NEXT_PUBLIC_SITE_URL=https://YOUR_PRODUCTION_DOMAIN
```

The v0.2 sharing migration leaves `crystal-files` private. Anonymous access is read-only and restricted by RLS to an explicitly shared structure's exact object path; object listing is not enabled by the public-share policy.

## COD and Crossref

COD search and CIF retrieval use the COD public REST interface and require no API key.

Crossref metadata search requires no API key. Optionally set a contact email so requests use Crossref's polite pool:

```env
CROSSREF_MAILTO=you@example.org
```

This address stays server-side in this app. It is identification for Crossref, not a secret credential.

## Architecture

```text
Browser
  |-- CIF parser + cell/symmetry math
  |-- Stable 3D / optional NGL
  |-- Miller + reciprocal lattice
  |-- approximate XRD
  |-- H-bond geometry
  |-- Wyckoff/orbit analysis
  |-- polymorph screening comparison
  |-- CIF Doctor
  |
  |-- /api/cod/* ---------> Crystallography Open Database
  |-- /api/literature/* --> Crossref metadata
  |-- /api/ai ------------> Groq (optional)
  `-- Supabase -----------> Auth + Postgres + private Storage (optional)
```

See `ARCHITECTURE.md`, `DEPLOY.md`, and `PATCH-v0.2.0.md` for implementation/deployment details.

## Roadmap: v0.3

- morphology explorer
- thermal ellipsoids / anisotropic displacement visualization
- advanced diffraction
- coordinate-level structure comparison/alignment
- AI-guided teaching mode
