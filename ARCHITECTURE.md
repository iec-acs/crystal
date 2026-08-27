# Crystal AI v0.2.0 architecture

## Design rule

**Reported data, deterministic calculations, retrieved external metadata, and AI interpretation are kept distinct.**

AI never replaces CIF parsing or crystallographic math.

## Browser scientific core

```text
CIF text
  -> CIF parser
  -> cell + atom-site model
  -> symmetry resolver
  -> coordinate expansion
  -> Stable 3D / optional NGL
  -> d-spacing + Miller geometry
  -> approximate powder XRD
  -> reciprocal lattice
  -> H-bond geometry
  -> Wyckoff/orbit analysis
  -> structure A/B screening comparison
  -> CIF Doctor
```

The scientific core is client-side so CIF inspection remains useful even without Supabase or Groq.

## External structure retrieval

`/api/cod/search` is a small server proxy around the COD REST search endpoint. It bounds query lengths, response size, time, and displayed records. `/api/cod/cif` retrieves the selected CIF. COD provenance is retained in the workbench and saved metadata.

## Literature retrieval + synthesis

`/api/literature/search` queries Crossref's public bibliographic metadata API and returns a bounded set of titles/authors/journals/DOIs and deposited abstracts when available.

The UI always shows retrieved records first. Groq synthesis is optional and receives only that retrieved set plus the user's question. The AI system prompt requires numbered citations to those records and forbids invented literature citations. This is metadata/abstract RAG, not a full-text corpus.

## AI explainer

`/api/ai` receives a bounded JSON context that separates CIF-reported fields from deterministic app calculations. It calls Groq using server-only `GROQ_API_KEY`.

## Persistence and sharing

Supabase remains optional:

```text
Auth user
  -> private Storage object: crystal-files/<uid>/...
  -> public.structures row
  -> public.projects row
```

v0.2 adds explicit `is_public` flags. A public link is `/p/<project-id>`.

The bucket remains private. Public share access is enforced by RLS:

- anon/authenticated can SELECT only rows marked public;
- an app-private security-definer helper checks whether a Storage object path belongs to an explicitly public structure;
- the Storage policy is operation-scoped to object GET/info, not object listing;
- share/unshare UI changes both structure and project state, with rollback/ordering chosen to fail private when possible.

## v0.2 scientific scope limits

- XRD intensities are approximate and not refinement-grade.
- H bonds are geometric candidates and require explicit H positions.
- Wyckoff letters are never guessed for unsupported settings; orbit multiplicity can still be computed from known operations.
- polymorph comparison is a screening classifier, not proof of phase identity.
- Literature RAG does not retrieve paywalled full text.
