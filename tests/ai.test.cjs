const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const ai = import('../server/ai.mjs');
const predictions = { icecream: 'up', umbrella: 'down', toy: 'up', bakery: 'down', bicycle: 'down', solar: 'up' };
const providerReply = output => ({ ok: true, json: async () => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(output) }] } }] }) });

test('no key has explicit template provenance; question branches on actual prediction', async () => {
  const { assist } = await ai;
  const news = await assist({ task: 'news', round: 0, level: 'beginner' });
  assert.equal(news.source, 'template');
  assert.equal(news.reason, 'not-configured');
  const correct = await assist({ task: 'question', round: 0, level: 'beginner', predictions });
  const different = await assist({ task: 'question', round: 0, level: 'beginner', predictions: { ...predictions, umbrella: 'up' } });
  assert.match(correct.question, /어떻게|어떤 소식/);
  assert.match(different.question, /우산 가게/);
});

test('Gemini uses header auth and a structured contract; output cannot add price fields', async () => {
  const { assist } = await ai;
  let captured;
  const reply = await assist({ task: 'reflect', round: 0, level: 'beginner', predictions, answer: '더워서 아이스크림을 찾을 것 같아요' }, {
    apiKey: 'test-only-key', model: 'test-model',
    fetchImpl: async (url, options) => { captured = { url, ...options }; return providerReply({ feedback: '날씨와 손님을 연결했구나.', concept: '같은 소식도 영향이 달라요.', level: 'explorer', cash: 999, prices: {} }); },
  });
  assert.equal(reply.source, 'gemini');
  assert.equal(reply.level, 'explorer');
  assert.equal(reply.cash, undefined);
  assert.equal(reply.prices, undefined);
  assert.ok(!captured.url.includes('test-only-key'));
  assert.equal(captured.headers['x-goog-api-key'], 'test-only-key');
  const body = JSON.parse(captured.body);
  assert.equal(body.generationConfig.responseMimeType, 'application/json');
  assert.equal(body.generationConfig.responseSchema.properties.level.enum.length, 2);
  assert.equal(JSON.parse(body.contents[0].parts[0].text).facts.id, 'summer');
});

test('invalid/blocked/failed provider responses fall back without exposing secrets', async () => {
  const { assist } = await ai;
  for (const fetchImpl of [async () => { throw new Error('secret-key'); }, async () => ({ ok: false }), async () => providerReply({ title: 'x' }), async () => providerReply({ feedback: 'x', concept: 'y', level: 'arbitrary' }), async () => ({ ok: true, json: async () => ({ candidates: [{ finishReason: 'SAFETY' }] }) })]) {
    const reply = await assist({ task: 'reflect', round: 1, level: 'beginner', predictions, answer: '비가 왔어요' }, { apiKey: 'secret-key', fetchImpl });
    assert.equal(reply.source, 'template');
    assert.equal(reply.reason, 'unavailable');
    assert.ok(!JSON.stringify(reply).includes('secret-key'));
  }
});

test('validates task, level, round, predictions, and answer bounds before contacting Gemini', async () => {
  const { assist, InputError } = await ai;
  for (const input of [null, { task: 'hack', level: 'beginner' }, { task: 'news', round: 100, level: 'beginner' }, { task: 'news', round: 0.1, level: 'beginner' }, { task: 'news', round: 0, level: 'admin' }, { task: 'question', round: 0, level: 'beginner', predictions: {} }, { task: 'reflect', round: 0, level: 'beginner', predictions, answer: 'x'.repeat(301) }]) await assert.rejects(assist(input), InputError);
});

test('observation reflection accepts partial predictions and bounded real memories without inventing missing choices', async () => {
  const { assist, validateInput, InputError, createAiHandler } = await ai;
  const input = { task: 'reflect', round: 1, level: 'beginner', mode: 'observe', predictions: { umbrella: 'up' }, answer: '비 오는 장면을 보고 생각이 달라졌어.', context: '오늘 직접 남긴 관찰=우산 손님들이 줄을 섰어; 1일째 직접 남긴 생각=맑아서 기다려 볼래' };
  assert.deepEqual(validateInput(input).predictions, { umbrella: 'up' });
  let captured;
  const reply = await assist(input, { apiKey: 'test-key', fetchImpl: async (_, options) => {
    captured = JSON.parse(options.body);
    return providerReply({ feedback: '두 날의 장면을 비교했구나.', concept: '같은 가게도 날씨에 따라 달라져요.', level: 'beginner' });
  } });
  assert.equal(reply.source, 'gemini');
  const sent = JSON.parse(captured.contents[0].parts[0].text);
  assert.deepEqual(sent.predictions, { umbrella: 'up' });
  assert.equal(sent.context, input.context);
  assert.match(captured.systemInstruction.parts[0].text, /빈 예상을 채우지 않는다/);
  const httpReply = await invoke(createAiHandler(), { ...input, predictions: {} });
  assert.equal(httpReply.status, 200); assert.equal(httpReply.data.source, 'template');
  for (const patch of [{ predictions: { fake: 'up' } }, { predictions: { toy: 'flat' } }, { predictions: [] }, { context: 'x'.repeat(601) }, { context: {} }]) await assert.rejects(assist({ ...input, ...patch }), InputError);
  await assert.rejects(assist({ ...input, task: 'question', predictions: {} }), InputError);
  await assert.rejects(assist({ ...input, mode: undefined }), InputError);
});

async function invoke(handler, body, { url = '/api/ai/assist', method = 'POST', origin, host = 'localhost:5173', type = 'application/json', split = false } = {}) {
  const bytes = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
  const req = Readable.from(split ? Array.from(bytes, byte => Buffer.from([byte])) : [bytes]);
  req.url = url; req.method = method; req.headers = { host, 'content-type': type, ...(origin ? { origin } : {}) };
  let status, data;
  const res = { set statusCode(code) { status = code; }, setHeader() {}, end(value) { data = value; } };
  await handler(req, res);
  return { status, data: data ? JSON.parse(data) : null };
}

test('HTTP handler limits bodies, rejects cross-origin/invalid JSON, and decodes split Korean UTF-8', async () => {
  const { createAiHandler } = await ai;
  const handler = createAiHandler();
  assert.equal((await invoke(handler, {}, { origin: 'http://elsewhere.test' })).status, 403);
  assert.equal((await invoke(handler, 'not-json')).status, 400);
  assert.equal((await invoke(handler, 'x'.repeat(9000))).status, 413);
  assert.equal((await invoke(handler, {}, { type: 'text/plain' })).status, 415);
  const reply = await invoke(handler, { task: 'reflect', round: 0, level: 'beginner', predictions, answer: '더워서 시원한 것을 찾아요' }, { split: true });
  assert.equal(reply.status, 200);
  assert.equal(reply.data.source, 'template');
  const status = await invoke(handler, {}, { url: '/api/ai/status', method: 'GET' });
  assert.equal(status.data.configured, false);
  for (let i = 0; i < 40; i++) await invoke(handler, { task: 'assess', level: 'beginner', answer: 'more' });
  assert.equal((await invoke(handler, {})).status, 429);
});
