const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const ai = import('../server/ai.mjs');
const voice = import('../server/portfolio-voice.mjs');

const request = {
  question: 'How many coins do I have left? 모모',
  portfolio: {
    round: 2, start: 1000, cash: 800,
    lastRound: { round: 1, before: 1000, after: 1020 },
    shops: [
      { id: 'icecream', floors: 2, price: 110, previousPrice: 100, planned: 3 },
      { id: 'restaurant', floors: 0, price: 108, previousPrice: 100, planned: 0 },
    ],
  },
};

async function invoke(handler, body, {
  url = '/api/ai/portfolio-voice', method = 'POST', origin,
  type = 'application/json', split = false,
} = {}) {
  const bytes = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  const req = Readable.from(split ? Array.from(bytes, byte => Buffer.from([byte])) : [bytes]);
  req.url = url;
  req.method = method;
  req.headers = { host: 'localhost:5173', 'content-type': type, ...(origin ? { origin } : {}) };
  let status, data;
  const headers = {};
  const res = {
    set statusCode(code) { status = code; },
    setHeader(name, value) { headers[name] = value; },
    end(value) { data = value; },
  };
  await handler(req, res);
  return { status, headers, data: data ? JSON.parse(data) : null };
}

test('configuration status reports availability without exposing the API key', async () => {
  const { createAiHandler } = await ai;
  const reply = await invoke(createAiHandler({ apiKey: 'test-secret', model: 'test-model' }), {}, {
    url: '/api/ai/status', method: 'GET',
  });
  assert.equal(reply.status, 200);
  assert.deepEqual(reply.data, { configured: true, model: 'test-model' });
  assert.equal(reply.headers['Cache-Control'], 'no-store');
  assert.ok(!JSON.stringify(reply).includes('test-secret'));
});

test('split UTF-8 questions retain the real cash and unconfirmed purchase amounts', async () => {
  const { createAiHandler } = await ai;
  const reply = await invoke(createAiHandler(), request, { split: true, origin: 'http://localhost:5173' });
  assert.equal(reply.status, 200);
  assert.match(reply.data.answer, /800 coins in your pocket/);
  assert.match(reply.data.answer, /If you confirm your plan, you'll have 690 coins left/);
  assert.equal(reply.data.audio, null);
});

test('voice HTTP requests reject foreign origins, malformed data and oversized recordings', async () => {
  const { createAiHandler } = await ai;
  const { MAX_VOICE_REQUEST } = await voice;
  const handler = createAiHandler();
  assert.equal((await invoke(handler, request, { origin: 'http://elsewhere.test' })).status, 403);
  assert.equal((await invoke(handler, request, { type: 'text/plain' })).status, 415);
  assert.equal((await invoke(handler, 'not-json')).status, 400);
  assert.equal((await invoke(handler, {})).status, 400);
  assert.equal((await invoke(handler, 'x'.repeat(MAX_VOICE_REQUEST + 1))).status, 413);
  assert.equal((await invoke(handler, request, { url: '/api/ai/unknown' })).status, 404);
});

test('provider failures preserve a prepared portfolio answer and do not return secrets', async () => {
  const { createAiHandler } = await ai;
  const reply = await invoke(createAiHandler({
    apiKey: 'test-secret',
    fetchImpl: async () => { throw new Error('private provider error'); },
  }), request);
  assert.equal(reply.status, 200);
  assert.match(reply.data.answer, /800 coins in your pocket/);
  assert.equal(reply.data.audio, null);
  assert.doesNotMatch(JSON.stringify(reply), /test-secret|private provider error/);
});

test('a burst of portfolio requests is limited before another provider call', async () => {
  const { createAiHandler } = await ai;
  const handler = createAiHandler();
  for (let i = 0; i < 40; i++) assert.equal((await invoke(handler, request)).status, 200);
  assert.equal((await invoke(handler, request)).status, 429);
});
