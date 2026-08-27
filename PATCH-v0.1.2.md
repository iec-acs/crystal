# Crystal AI v0.1.2 stability/auth patch

## Viewer stability
- Creates one NGL Stage/WebGL context per mounted viewer instead of rebuilding the Stage when display controls change.
- Uses ResizeObserver instead of a global resize listener.
- Expands AU/unit-cell/2x2x2 packing coordinates deterministically in the browser, then sends a compact PDB coordinate stream to NGL.
- Changes molecular representation without reloading the WebGL Stage.
- Adds Reset view.
- Uses a 2x2x2 packing neighborhood rather than NGL's internal supercell assembly to reduce WebGL/symmetry overhead.

## Supabase auth
- Adds a dedicated `/auth/callback` page.
- Supports implicit magic-link sessions and authorization-code callbacks.
- Adds `NEXT_PUBLIC_SITE_URL` so sign-in always returns to the stable production domain rather than an ephemeral Vercel deployment URL.
- Shows actual Supabase auth errors in the UI.
- Notes the Supabase Free built-in SMTP restriction: only authorized project-team email addresses receive mail unless custom SMTP is configured.

## Required Vercel variable
Add as Config, Production (and Preview if desired):

`NEXT_PUBLIC_SITE_URL=https://crystal-ecru.vercel.app`

## Stable fallback renderer
- Stable 3D Canvas is now the default renderer.
- It uses the actual CIF fractional coordinates and the same deterministic unit-cell/packing expansion as the scientific core.
- Drag rotates; wheel zooms; no WebGL context is required.
- NGL WebGL remains selectable for users whose browsers/GPUs handle it reliably.
