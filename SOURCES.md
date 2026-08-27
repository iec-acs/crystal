# Implementation sources and dependency notes

Checked for v0.1.2 on 2026-08-27.

- Next.js 16.3.3: current Active LTS security release referenced by the official Next.js blog.
- React / React DOM 19.2.8: current stable npm release.
- Groq Chat Completions API: the optional context-aware explainer calls `https://api.groq.com/openai/v1/chat/completions` from the server using a server-only `GROQ_API_KEY`. Default model: `openai/gpt-oss-120b`.
- Supabase JS 2.112.4: current npm release. The app uses browser Auth, Postgres inserts, and Storage upload.
- NGL 2.4.0 (MIT): browser molecular/crystal visualization. NGL documents `ball+stick` and `unitcell` representations and crystallographic `UNITCELL` / `SUPERCELL` assemblies.

Primary documentation:

- https://nextjs.org/docs
- https://nextjs.org/blog
- https://ai-sdk.dev/docs/reference/ai-sdk-core/stream-text
- https://ai-sdk.dev/providers/ai-sdk-providers/google-generative-ai
- https://supabase.com/docs/guides/getting-started/quickstarts/nextjs
- https://supabase.com/docs/guides/storage/uploads/standard-uploads
- https://nglviewer.org/ngl/api/manual/
- https://nglviewer.org/ngl/api/classes/unitcellrepresentation.html

The scientific XRD helper in this repository is original screening/teaching code and does not claim parity with a crystallographic refinement package.
