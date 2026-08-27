# Crystal AI v0.3 architecture

```text
Browser / Next.js client
  |
  |-- Structure acquisition
  |     |-- local CIF
  |     |-- COD search + CIF fetch through Next.js proxy routes
  |     `-- built-in teaching examples
  |
  |-- Deterministic crystallography
  |     |-- CIF/coreCIF parser
  |     |-- symmetry / Wyckoff-orbit handling
  |     |-- direct + reciprocal cell math
  |     |-- stable 3D packing viewer
  |     |-- Miller planes + powder reflections
  |     |-- H-bond geometry
  |     |-- morphology habit sandbox
  |     |-- Uiso/Biso + Uij/Bij displacement parsing/view
  |     |-- advanced educational diffraction profile
  |     `-- structure comparison + periodic pair-distance fingerprint
  |
  |-- Teaching orchestration
  |     `-- deterministic checkpoints -> analysis tabs -> optional Groq prompt
  |
  |-- /api/ai ------------> Groq (optional, server-side key)
  |-- /api/literature ----> Crossref (optional metadata retrieval)
  |-- /api/cod -----------> Crystallography Open Database
  |
  `-- Supabase (optional)
        |-- Auth: Google primary; email fallback
        |-- Postgres: user-owned structures/projects
        `-- private Storage: crystal-files
```

## Interaction design

Every analysis tab has a theme token pair (`--theme`, `--theme2`) selected by `data-theme`. The active navigation button, card borders, labels and lightweight transition effects inherit the tab theme. No animation library is required. Motion respects `prefers-reduced-motion`.

The Stable 3D viewer remains the default. v0.3 does not increase WebGL dependence.

## Scientific design rules

1. Report CIF facts as CIF facts.
2. Label locally resolved symmetry separately from explicit CIF operations.
3. Do not invent H positions, Wyckoff letters or displacement parameters.
4. Label morphology, advanced XRD broadening and ellipsoid projection as educational models where they are not publication/refinement grade.
5. Keep Groq outside deterministic calculations.
