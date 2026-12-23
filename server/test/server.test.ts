/** Runs the real server locally against a stand-in for the AI. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';

import { unstable_startWorker } from 'wrangler';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const SCAN = { name: 'Rice and dhal', foods: [{ name: 'Rice', grams: 200, calories: 260, protein: 5, carbs: 56, fats: 1 }] };

let reply: { status: number; stop_reason: string; text: string };
const requests: any[] = [];

const ai = createServer(async (request, response) => {
  let body = '';
  for await (const chunk of request) body += chunk;
  requests.push({ key: request.headers.authorization, body: JSON.parse(body) });
  response.writeHead(reply.status, { 'content-type': 'application/json' });
  response.end(
    JSON.stringify({
      id: 'msg_1',
      type: 'message',
      role: 'assistant',
      model: 'test',
      content: [{ type: 'text', text: reply.text }],
      stop_reason: reply.stop_reason,
      usage: { input_tokens: 1, output_tokens: 1 },
    })
  );
});

let worker: Awaited<ReturnType<typeof unstable_startWorker>>;

before(async () => {
  await new Promise<void>((resolve) => ai.listen(0, '127.0.0.1', resolve));
  const text = (value: string) => ({ type: 'plain_text' as const, value });
  worker = await unstable_startWorker({
    config: 'wrangler.jsonc',
    bindings: {
      ANTHROPIC_API_KEY: text('test-key'),
      ANTHROPIC_BASE_URL: text(`http://127.0.0.1:${(ai.address() as AddressInfo).port}`),
      DAILY_LIMIT: text('6'),
      DAILY_LIMIT_PER_ADDRESS: text('5'),
    },
    dev: { server: { port: 0 }, inspector: false, persist: false, logLevel: 'none' },
  });
  await worker.ready;
});

after(async () => {
  await worker.dispose();
  ai.close();
});

beforeEach(() => {
  requests.length = 0;
  reply = { status: 200, stop_reason: 'end_turn', text: JSON.stringify(SCAN) };
});

const send = (body: Buffer, address = '1.1.1.1') =>
  worker.fetch('http://scan.test/scan', { method: 'POST', body, headers: { 'CF-Connecting-IP': address } });

test('refuses what is not a photo, without asking the AI', async () => {
  assert.equal((await worker.fetch('http://scan.test/')).status, 404);
  assert.equal((await worker.fetch('http://scan.test/scan')).status, 405);
  assert.equal((await send(Buffer.from('hello'))).status, 400);
  assert.equal((await send(Buffer.concat([JPEG, Buffer.alloc(2_000_000)]))).status, 413);
  assert.equal(requests.length, 0);
});

test('returns the foods and sends the photo with the secret key', async () => {
  const response = await send(JPEG);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), SCAN);
  assert.equal(requests[0].key, 'Bearer test-key');
  assert.equal(requests[0].body.messages[0].content[0].source.data, JPEG.toString('base64'));
});

test('hides AI failures, refusals and broken answers', async () => {
  reply = { status: 400, stop_reason: 'end_turn', text: '' };
  const failed = await send(JPEG);
  assert.equal(failed.status, 502);
  assert.deepEqual(await failed.json(), { error: 'ai_failed' });

  reply = { status: 200, stop_reason: 'refusal', text: JSON.stringify(SCAN) };
  assert.deepEqual(await (await send(JPEG)).json(), { error: 'no_answer' });

  reply = { status: 200, stop_reason: 'max_tokens', text: '{"name":' };
  assert.equal((await send(JPEG)).status, 502);
});

test('stops at the limit for one address, then at the limit for everyone', async () => {
  assert.equal((await send(JPEG)).status, 200);
  assert.equal((await send(JPEG)).status, 429);
  assert.equal((await send(JPEG, '2.2.2.2')).status, 200);
  assert.equal((await send(JPEG, '3.3.3.3')).status, 429);
  assert.equal(requests.length, 2);
});
