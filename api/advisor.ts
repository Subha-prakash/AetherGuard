import { resolveAdvisorRequest } from '../server/advisorService';

/**
 * Vercel Serverless Function handler for POST /api/advisor.
 */
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const result = await resolveAdvisorRequest(body, process.env.GEMINI_API_KEY);
  return Response.json(result.body, { status: result.status });
}
