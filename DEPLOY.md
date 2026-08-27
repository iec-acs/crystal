# Crystal AI v0.2.0 - Vercel + Supabase deployment

## 1. GitHub / Vercel

Deploy the repository as a Next.js app.

- Build command: `npm run build`
- Node.js: 22+
- Core scientific tabs require no cloud key.

### Vercel variables

Existing/public client configuration:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL
```

Server-only AI configuration:

```text
GROQ_API_KEY                Secret
GROQ_MODEL                  Config, optional (default openai/gpt-oss-120b)
```

Optional Crossref identification:

```text
CROSSREF_MAILTO             Config, optional
```

Do not put `GROQ_API_KEY` in GitHub and do not prefix it with `NEXT_PUBLIC_`.

## 2. Supabase

If upgrading the existing Crystal AI deployment:

1. Keep the existing `crystal-files` bucket **Private**.
2. Do not rerun `001_initial.sql` just for this upgrade.
3. Run `supabase/migrations/002_public_sharing.sql` in SQL Editor.
4. Keep RLS enabled.
5. Keep your current Email auth and redirect URL configuration.

The v0.2 migration adds opt-in `is_public` state and read-only public policies. The bucket itself stays private. The public Storage policy allows only authenticated-object GET/info for a CIF path referenced by an explicitly public structure and does not grant anonymous bucket listing.

## 3. Vercel redeploy

Committing v0.2 to `main` should trigger Vercel automatically. If you changed any Vercel environment variables after the deployment started, redeploy once with the latest Project Settings.

## 4. v0.2 smoke test

Run in this order:

1. **NaCl -> Structure**: Stable 3D rotates/zooms repeatedly without freezing.
2. **NaCl -> Symmetry**: standard-setting operations are shown for Fm-3m.
3. **NaCl -> XRD + planes**: visible peaks appear; selecting a peak updates hkl/Miller plane.
4. **NaCl -> Reciprocal**: a*=b*=c* near 0.17730 A^-1; select a reciprocal point.
5. **NaCl -> Wyckoff**: Na 4a and Cl 4b in the verified #225 setting.
6. **Urea -> H-bonds**: explicit-H geometric N-H...O candidates are shown.
7. **Compare**: compare NaCl with Urea; it must say composition differs/not a polymorph pair.
8. **COD search**: search a formula or COD ID, load one CIF, and verify COD provenance appears in the loaded-project metadata when saved.
9. **Literature RAG**: retrieve records without Groq; if Groq is enabled, run synthesis and verify numbered citations correspond only to displayed records.
10. **Private save**: sign in and save a project.
11. **Share read-only**: share it, open the copied `/p/<id>` link in a private/incognito window, verify structure/XRD/CIF download are readable but there are no edit controls.
12. **Make private**: disable sharing and refresh the incognito link; it should report that the share is unavailable.

## 5. Expected external-service behavior

- COD and Crossref need outbound network access from Vercel but no API key.
- Crossref may rate-limit metadata list searches. Adding `CROSSREF_MAILTO` identifies the deployment and places it in the polite pool.
- Supabase's built-in email service is testing-oriented and rate-limited. If public email login becomes important, configure custom SMTP separately.
