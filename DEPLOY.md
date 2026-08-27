# Vercel + Supabase deployment checklist

## Vercel

- Framework: Next.js
- Build command: `npm run build`
- Node.js: 22+
- Required env vars: none for local scientific core
- Optional AI env: `GOOGLE_GENERATIVE_AI_API_KEY`, `GOOGLE_GENERATIVE_AI_MODEL`
- Optional cloud env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

## Supabase

- Run `supabase/migrations/001_initial.sql`.
- Create a private Storage bucket named `crystal-files`.
- Enable Email auth.
- Add localhost and your Vercel production URL to Auth redirect URLs.
- Keep Row Level Security enabled.

## Smoke test after deployment

1. Home page opens with NaCl example.
2. 3D viewer renders.
3. Switch Unit cell -> Supercell.
4. XRD tab shows peaks.
5. Click a peak; hkl and Miller plane update.
6. CIF Doctor loads checks.
7. Upload a local CIF and verify the passport changes.
8. If AI key is configured, ask “Explain this unit cell.”
9. If Supabase is configured, magic-link sign in and Save project.
