import { google } from '@ai-sdk/google';
import { streamText } from 'ai';

export const runtime = 'nodejs';

const SYSTEM = `You are Crystal AI, a crystallography explainer embedded in a scientific workbench.
Rules:
1. Do not recalculate or silently override crystallographic quantities supplied by the application.
2. Clearly distinguish CIF-reported facts, deterministic app calculations, and your interpretation.
3. If the supplied context is incomplete, say what is missing instead of inventing it.
4. Never claim refinement-grade, Rietveld-grade, or validated quantitative accuracy from approximate XRD intensities.
5. Keep answers concise, educational, and technically precise.
6. When discussing a selected hkl reflection, use the supplied d-spacing and 2theta values.
7. Do not invent literature citations. This v0.1.1 endpoint receives no literature retrieval context.`;

export async function POST(request: Request) {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json(
      { error: 'Crystal AI is not configured. Add GOOGLE_GENERATIVE_AI_API_KEY to enable explanations.' },
      { status: 503 },
    );
  }

  const body = await request.json();
  const question = typeof body?.question === 'string' ? body.question.slice(0, 4000) : '';
  const context = body?.context ?? {};

  if (!question.trim()) {
    return Response.json({ error: 'A question is required.' }, { status: 400 });
  }

  const modelName = process.env.GOOGLE_GENERATIVE_AI_MODEL || 'gemini-2.5-flash';
  const result = streamText({
    model: google(modelName),
    system: SYSTEM,
    prompt: `APPLICATION CONTEXT (JSON):\n${JSON.stringify(context, null, 2).slice(0, 18000)}\n\nUSER QUESTION:\n${question}`,
    temperature: 0.2,
  });

  return result.toTextStreamResponse();
}
