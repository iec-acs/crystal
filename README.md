# Crystal AI v0.1.3

A browser-first crystallography workbench designed for deployment on Vercel with optional Supabase persistence and optional Gemini explanations.

## v0.1.3 features

- Local CIF upload / drag-and-drop (the file is not uploaded automatically)
- NGL 3D viewer with asymmetric-unit, unit-cell, and supercell modes
- Ball-and-stick, space-fill, and licorice representations
- Crystal passport (formula, cell, space group, IT number, temperature, volume)
- CIF atom-site and explicit symmetry-operation inspection
- General triclinic d-spacing calculation
- Linked Miller-plane teaching view
- Approximate powder XRD; click a peak to activate its hkl plane
- CIF Doctor presence/completeness dashboard
- Optional context-aware Crystal AI route using Vercel AI SDK + Google Generative AI
- Optional Supabase email magic-link sign-in + private CIF save
- NaCl and urea example CIFs

## Scientific boundary

Crystal AI v0.1.3 is a teaching/workbench MVP, not a refinement package. The XRD intensities use CIF coordinates/occupancies plus a simple atomic-number-based scattering proxy and optional isotropic displacement attenuation. Full form factors, complete space-group extinction logic, multiplicity treatment, preferred orientation, microstrain, instrumental broadening, and refinement are outside v0.1.3.

If a CIF does not contain an explicit symmetry-operation loop, the local XRD helper uses lattice-centering rules only. NGL can still use crystallographic metadata for its own UNITCELL/SUPERCELL rendering.

## Run locally

Requirements: Node.js 22+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

Neither Supabase nor an AI key is required for the crystallography tabs.

## Optional Crystal AI

In `.env.local`:

```env
GROQ_API_KEY=your_key
GROQ_MODEL=openai/gpt-oss-120b
```

The API route sends a bounded JSON summary of the loaded CIF and deterministic app calculations to Groq from the server. The Groq key never goes to the browser. The prompt instructs the model not to recalculate or invent missing crystallographic facts.

## Optional Supabase

1. Create a Supabase project.
2. Run `supabase/migrations/001_initial.sql` in the SQL editor.
3. In Storage, create a **private** bucket named `crystal-files`.
4. Put these values in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

5. Enable Email auth. For production, add the Vercel domain to Supabase Auth redirect URLs.

The migration enables RLS so authenticated users can access only their own structure metadata and their own path inside the `crystal-files` bucket.

## Deploy to Vercel

1. Push this folder to GitHub/GitLab/Bitbucket or import the directory into Vercel.
2. Set the optional environment variables in Vercel Project Settings.
3. Deploy.
4. If Supabase Auth is enabled, add the production domain as an allowed redirect URL in Supabase.

## Architecture

```text
Browser
  ├─ CIF parser
  ├─ NGL 3D viewer
  ├─ unit-cell / reciprocal math
  ├─ Miller geometry
  ├─ approximate XRD
  └─ CIF Doctor
        │
        ├─ optional POST /api/ai -> Groq Chat Completions API
        └─ optional Supabase -> Auth + Postgres + private CIF Storage
```

The compute-heavy interactive crystallography stays client-side to keep the cloud footprint small.

## Recommended v0.2

- COD lookup/import with source provenance
- proper full space-group symmetry expansion (Gemmi WASM or equivalent)
- richer reciprocal lattice
- polymorph A/B comparison
- short-contact / H-bond explorer
- literature RAG with pgvector and citations
- better X-ray atomic form factors

## v0.1.3 deployment note
For stable Supabase magic-link callbacks on Vercel, also set:

```env
NEXT_PUBLIC_SITE_URL=https://crystal-ecru.vercel.app
```

Supabase Free's built-in SMTP is for testing: it sends only to authorized project-team addresses unless custom SMTP is configured, and it is rate-limited. v0.1.3 surfaces these errors instead of silently appearing to fail.
