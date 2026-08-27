# Upload to GitHub

Unzip this patch. In the `crystal` GitHub repository, upload/replace the files while preserving their folders:

```text
app/globals.css
components/CrystalWorkbench.tsx
lib/crystal/cif.ts
lib/crystal/doctor.ts
lib/crystal/types.ts
lib/crystal/spacegroup.ts   <-- new
```

Commit to `main`. Vercel should deploy automatically.

No Supabase or Vercel environment-variable changes are needed for this symmetry patch.

After deployment, open NaCl -> Symmetry. Expected: `F m -3 m`, `192 standard ops`, with the first 24 shown and the remaining 168 expandable.
