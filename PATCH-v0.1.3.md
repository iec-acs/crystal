# Crystal AI v0.1.3 — Groq explainer

## What changed
- Replaced the optional Gemini-only explainer with a Groq server route.
- `GROQ_API_KEY` stays server-side; it is never exposed with `NEXT_PUBLIC_`.
- Default model is `openai/gpt-oss-120b`; override with `GROQ_MODEL`.
- The public UI no longer tells visitors to add a Google API key.
- Friendly errors are returned for Groq rate limits and key/model permission failures.

## Vercel
Add `GROQ_API_KEY` as a Secret in Production. Optional Config: `GROQ_MODEL=openai/gpt-oss-120b`. Redeploy.

Supabase is not used for the AI provider.
