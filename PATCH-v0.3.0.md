# Crystal AI v0.3.0 patch

Upgrade basis: v0.2.2.

## New files
- `components/MorphologyExplorer.tsx`
- `components/ThermalEllipsoidViewer.tsx`
- `components/AdvancedDiffraction.tsx`
- `components/TeachingMode.tsx`
- `GOOGLE-LOGIN-SETUP.md`

## Changed files
- `components/CrystalWorkbench.tsx`
- `components/PolymorphCompare.tsx`
- `lib/crystal/types.ts`
- `lib/crystal/cif.ts`
- `lib/crystal/compare.ts`
- `lib/crystal/doctor.ts`
- `app/globals.css`
- `app/layout.tsx`
- `app/auth/callback/page.tsx`
- `.env.example`
- `package.json`
- `scripts/science-qa.sh`
- `README.md`
- `ARCHITECTURE.md`
- `DEPLOY.md`

No new npm dependency, Supabase table, Storage bucket, SQL migration or Vercel environment variable is required for the v0.3 science/UI features.

Google OAuth requires provider configuration in Supabase + a Google OAuth Web client. See `GOOGLE-LOGIN-SETUP.md`.
