export const runtime = 'nodejs';
export const maxDuration = 30;

const SYSTEM = `You are Crystal AI, a crystallography explainer embedded in a scientific workbench.
Rules:
1. Do not recalculate or silently override crystallographic quantities supplied by the application.
2. Clearly distinguish CIF-reported facts, deterministic app calculations, and your interpretation.
3. If the supplied context is incomplete, say what is missing instead of inventing it.
4. Never claim refinement-grade, Rietveld-grade, or validated quantitative accuracy from approximate XRD intensities.
5. Keep answers concise, educational, and technically precise.
6. When discussing a selected hkl reflection, use the supplied d-spacing and 2theta values.
7. Do not invent literature citations. When context.literatureRetrieved is present, cite only those supplied records using their provided [index] numbers. When it is absent, do not cite literature.
8. In literature-RAG mode, distinguish metadata/abstract evidence from inference and say when the retrieved set is insufficient.`;

function publicError(status: number, detail?: string) {
  if (status === 429) return 'Crystal AI is temporarily rate-limited. Please try again shortly.';
  if (status === 401 || status === 403) return 'Crystal AI could not authenticate with the configured AI provider. The site owner should check the Groq key and model permissions.';
  return detail ? `Crystal AI request failed: ${detail}` : 'Crystal AI request failed. Please try again.';
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: 'Crystal AI is not configured on this deployment.' },
      { status: 503 },
    );
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const question = typeof body?.question === 'string' ? body.question.slice(0, 4000) : '';
  const context = body?.context ?? {};

  if (!question.trim()) {
    return Response.json({ error: 'A question is required.' }, { status: 400 });
  }

  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
  const contextJson = JSON.stringify(context, null, 2).slice(0, 14000);

  try {
    const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM },
          {
            role: 'user',
            content: `APPLICATION CONTEXT (JSON):\n${contextJson}\n\nUSER QUESTION:\n${question}`,
          },
        ],
        temperature: 0.2,
        max_completion_tokens: 900,
      }),
      cache: 'no-store',
    });

    const payload = await upstream.json().catch(() => null);
    if (!upstream.ok) {
      const detail = typeof payload?.error?.message === 'string' ? payload.error.message : undefined;
      console.error('Groq API error', upstream.status, detail || payload);
      return Response.json({ error: publicError(upstream.status, detail) }, { status: upstream.status });
    }

    const text = payload?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      console.error('Groq API returned no text', payload);
      return Response.json({ error: 'Crystal AI received an empty response from Groq.' }, { status: 502 });
    }

    return new Response(text, {
      status: 200,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Crystal AI Groq request failed', error);
    return Response.json({ error: 'Crystal AI could not reach Groq. Please try again.' }, { status: 502 });
  }
}
