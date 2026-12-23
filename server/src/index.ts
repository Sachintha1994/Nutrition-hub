/**
 * The scan server. The app sends a food photo, and gets back the foods in it.
 * It keeps the AI key off people's phones and caps what the AI can cost in a day.
 * Photos are passed on and never stored or logged here.
 */
import Anthropic from '@anthropic-ai/sdk';

import { scanPhoto } from './scan.ts';
import type { Usage } from './usage.ts';

export { Usage } from './usage.ts';

interface Env {
  ANTHROPIC_API_KEY: string;
  MODEL: string;
  DAILY_LIMIT: string;
  DAILY_LIMIT_PER_ADDRESS: string;
  USAGE: DurableObjectNamespace<Usage>;
}

/** The app sends about 0.3 MB. */
const MAX_BYTES = 2_000_000;

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** The body, or null once it is over the limit, whatever its Content-Length says. */
async function readBody(request: Request): Promise<Buffer | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/scan') return fail(404, 'not_found');
    if (request.method !== 'POST') return fail(405, 'post_only');

    const photo = await readBody(request);
    if (!photo) return fail(413, 'too_large');
    // Every JPEG starts with these bytes.
    if (photo[0] !== 0xff || photo[1] !== 0xd8 || photo[2] !== 0xff) return fail(400, 'not_a_jpeg');

    const today = new Date().toISOString().slice(0, 10);
    const allowed = await env.USAGE.getByName(today).take(
      request.headers.get('CF-Connecting-IP') ?? 'unknown',
      Number(env.DAILY_LIMIT),
      Number(env.DAILY_LIMIT_PER_ADDRESS)
    );
    if (!allowed) return fail(429, 'daily_limit');

    try {
      const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 40_000, maxRetries: 1 });
      const { scan, stopReason, usage } = await scanPhoto(client, env.MODEL, photo.toString('base64'));
      console.log('scan', { stopReason, foods: scan?.foods.length, in: usage.input_tokens, out: usage.output_tokens });
      return scan ? Response.json(scan) : fail(502, 'no_answer');
    } catch (error) {
      if (error instanceof Anthropic.APIError) console.error('AI request failed', error.status, error.requestID);
      else console.error('Scan failed', error instanceof Error ? error.name : 'unknown');
      return fail(502, 'ai_failed');
    }
  },
} satisfies ExportedHandler<Env>;
