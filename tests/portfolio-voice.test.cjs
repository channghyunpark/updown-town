const test = require('node:test');
const assert = require('node:assert/strict');
const voice = import('../server/portfolio-voice.mjs');

const portfolio = {
  round: 2, start: 1000, cash: 800,
  lastRound: { round: 1, before: 1000, after: 1020 },
  shops: [
    { id: 'icecream', floors: 2, price: 110, previousPrice: 100, planned: 3 },
    { id: 'restaurant', floors: 0, price: 108, previousPrice: 100, planned: 0 },
  ],
};

test('portfolio answers keep pending purchases separate from current cash and holdings', async () => {
  const { answerPortfolioVoice } = await voice;
  const summary = await answerPortfolioVoice({ question: 'How are my investments doing?', portfolio });
  assert.match(summary.answer, /1,020 coins.*800 coins.*220 coins/);
  assert.match(summary.answer, /waiting for you to confirm/);
  assert.equal(summary.audio, null);
  const cash = await answerPortfolioVoice({ question: 'How many coins do I have left?', portfolio });
  assert.match(cash.answer, /800 coins in your pocket.*If you confirm your plan, you'll have 690 coins left/);
});

test('voice interpretation carries the last shop and Gemini TTS receives only the game-derived reply', async () => {
  const { answerPortfolioVoice } = await voice;
  const calls = [];
  const audio = Buffer.from('RIFFxxxxxxxxWAVE').toString('base64');
  const reply = await answerPortfolioVoice({
    recording: { mimeType: 'audio/webm', data: 'dGVzdA==' }, portfolio,
    previous: { topic: 'shop', shop: 'icecream' },
  }, {
    apiKey: 'test-key',
    fetchImpl: async (url, options) => {
      calls.push(JSON.parse(options.body));
      const payload = url.endsWith('/interactions')
        ? { steps: [{ type: 'model_output', content: [{ type: 'audio', data: audio }] }] }
        : { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ transcript: 'Why did it go up?', topic: 'why', shop: 'icecream', answer: '999 coins' }) }] } }] };
      return new Response(JSON.stringify(payload));
    },
  });
  assert.deepEqual(JSON.parse(calls[0].contents[0].parts[0].text), { previous: { topic: 'shop', shop: 'icecream' } });
  assert.ok(!calls[0].generationConfig.responseSchema.properties.shop.enum.includes(''));
  assert.equal(calls[1].input[0].content[0].text, reply.answer);
  assert.match(calls[1].input[0].content[0].annotations[0].style, /English/);
  assert.equal(reply.transcript, 'Why did it go up?');
  assert.equal(reply.recognition, 'gemini');
  assert.match(reply.answer, /100 coins before.*110 coins/);
  assert.doesNotMatch(reply.answer, /999 coins/);
  assert.equal(reply.audio, audio);
});
