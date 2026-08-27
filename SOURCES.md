# Crystal AI v0.2.0 implementation sources

Checked/updated 2026-08-27.

## Platform

- Next.js: https://nextjs.org/docs
- Supabase Next.js/Auth/Storage/RLS: https://supabase.com/docs
- NGL viewer: https://nglviewer.org/ngl/api/manual/
- Groq OpenAI-compatible API: https://console.groq.com/docs/openai

## v0.2 data integrations

### Crystallography Open Database (COD)

Official REST documentation:
- https://wiki.crystallography.net/RESTful_API/

The REST API supports `format=json` search plus parameters including `id`, `formula`, `text`, `spacegroup`, and `space_group_number`. A COD entry can be retrieved directly as `<COD-ID>.cif`; the current/newest revision is returned by the normal entry URL.

Crystal AI uses COD as an external open data source and retains the COD identifier/source URL. Users should cite the original structure/publication as appropriate.

### Crossref

Official REST documentation:
- https://www.crossref.org/documentation/retrieve-metadata/rest-api/
- https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/

Crossref's REST API exposes open scholarly metadata and requires no signup for public access. Supplying `mailto` accesses the polite pool. Some records include deposited abstracts; many do not. Crystal AI therefore describes its v0.2 literature feature as metadata/abstract RAG, not full-text RAG.

## Sharing security references

Supabase Storage/RLS documentation:
- https://supabase.com/docs/guides/storage/security/access-control
- https://supabase.com/docs/guides/storage/schema/helper-functions
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/database/functions

The v0.2 migration keeps the bucket private, uses RLS for read-only sharing, narrows anonymous Storage SELECT to authenticated object GET/info operations (not listing), and uses a pinned-search-path security-definer helper for the cross-table public-path test.

## Scientific implementation note

Reciprocal-space calculations, CIF parsing, symmetry-orbit logic, H-bond geometry, comparison scoring, Miller geometry, and the approximate XRD helper in this repository are transparent local code. They are deliberately bounded teaching/screening implementations rather than claims of parity with refinement packages such as GSAS-II, FullProf, SHELX, Olex2, or TOPAS.

## v0.3 auth / Google OAuth

Supabase Google login guidance:
https://supabase.com/docs/guides/auth/social-login/auth-google

Supabase redirect URL guidance:
https://supabase.com/docs/guides/auth/redirect-urls

Crystal AI uses the Supabase-hosted Google OAuth callback and then returns users to the app's allowed `/auth/callback` route.

## v0.3 displacement / morphology / advanced XRD boundaries

The v0.3 displacement parser recognizes common coreCIF anisotropic atom-site displacement fields and treats B/U using the conventional `B = 8*pi^2*U` relationship. The visualization is intentionally labeled as a teaching projection, not publication ORTEP output.

The morphology surface is a habit sandbox. It does not claim a Wulff or attachment-energy morphology because the CIF alone does not contain the face-specific energetic/growth information required for such a prediction.

Advanced XRD adds educational profile broadening on top of the existing approximate reflection intensities. It is not a Rietveld/refinement implementation.
