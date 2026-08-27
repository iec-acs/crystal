# Crystal AI v0.1.3 architecture

## Principle

Deterministic crystallography is code. AI is an explanation layer.

## Client-side scientific path

CIF text -> parser -> structured model -> cell/symmetry helpers -> XRD/Miller/CIF Doctor -> UI.

NGL independently receives the original CIF Blob for interactive WebGL rendering and crystallographic UNITCELL/SUPERCELL display.

## AI path

The browser sends only a bounded, structured summary of the active CIF plus calculated values and the user's question to `/api/ai`. The server route calls Groq's OpenAI-compatible Chat Completions API using a server-only `GROQ_API_KEY`. The AI is instructed to distinguish reported facts from app calculations and interpretation.

## Persistence path

Supabase is optional. Auth is email OTP/magic link. A user-triggered Save uploads the original CIF to a private bucket under `<user-id>/...` and inserts a metadata row into `structures`. RLS policies prevent cross-user access.
