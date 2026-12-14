const test = require('node:test');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { Script } = require('node:vm');
const voice = import('../server/portfolio-voice.mjs');

function portfolio() {
  const market = { round: 2, mood: 'slow', news: [
    { id: 'icecream', headline: 'Heat wave! 35°C all week', outlook: 'up' },
    { id: 'restaurant', headline: 'Food prices went up', outlook: 'down' },
  ] };
  return {
    round: 2, start: 1000, cash: 800,
    lastRound: { round: 1, before: 1000, after: 1020 },
    shops: [
      { id: 'icecream', floors: 0, price: 110, previousPrice: 100, planned: 0 },
      { id: 'restaurant', floors: 2, price: 110, previousPrice: 100, planned: 3 },
    ],
    market, alert: { kind: 'investment-check', round: 2, market: structuredClone(market) },
  };
}
const response = data => new Response(JSON.stringify(data));
const candidate = data => response({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(data) }] } }] });
const groundedStory = 'You noticed the red glow. Let’s follow the clue at the Restaurant: food prices went up. With the town slowing down, families may be more careful about eating out, so sales could soften. You own 2 floors there, and your unconfirmed plan has 3 floors. Since that plan puts all your building value in one shop, this clue could matter to much of your town. Which part of the story catches your eye?';

test('short alert questions resolve to current game risks without needing a previous conversation', async () => {
  const { answerPortfolioVoice } = await voice;
  for (const question of ['What happen?', 'What happened?', "What's wrong?", 'Why the red light?', 'Why?', '무슨 일이야?']) {
    const reply = await answerPortfolioVoice({ question, portfolio: portfolio() });
    assert.equal(reply.topic, 'risk', question);
    assert.match(reply.answer, /noticed the red glow.*Food prices went up.*own 2 floors.*unconfirmed plan has 3 floors/s);
    assert.match(reply.answer, /slowing down/);
    assert.equal(reply.explanationSource, 'game');
  }
});

test('Gemini receives alert context, prioritizes only real risk facts and speaks the grounded answer', async () => {
  const { answerPortfolioVoice } = await voice;
  const calls = [];
  const wav = Buffer.from('RIFFxxxxxxxxWAVE').toString('base64');
  const reply = await answerPortfolioVoice({ recording: { mimeType: 'audio/webm', data: 'dGVzdA==' }, portfolio: portfolio() }, {
    apiKey: 'test-key', fetchImpl: async (url, options) => {
      const body = JSON.parse(options.body); calls.push(body);
      if (url.endsWith('/interactions')) return response({ steps: [{ type: 'model_output', content: [{ type: 'audio', data: wav }] }] });
      if (body.generationConfig.responseSchema.properties.factIds) return candidate({ factIds: ['news-restaurant', 'market', 'concentration'], story: groundedStory, answer: 'A crash tomorrow!' });
      // The short utterance is resolved even if speech classification mistakes it for a past change.
      return candidate({ transcript: 'What happen?', topic: 'change', shop: 'none' });
    },
  });
  assert.equal(reply.topic, 'risk');
  assert.equal(reply.recognition, 'gemini');
  assert.equal(reply.explanationSource, 'gemini');
  assert.deepEqual(JSON.parse(calls[0].contents[0].parts[0].text).redLightAlert, { round: 2, kind: 'investment-check' });
  const clues = JSON.parse(calls[1].contents[0].parts[0].text);
  assert.equal(clues.manualAlert, true);
  assert.ok(clues.facts.some(f => f.id === 'news-restaurant'));
  assert.ok(!clues.facts.some(f => f.id === 'news-icecream'));
  assert.doesNotMatch(JSON.stringify(clues), /surprise|eff|previousPrice/);
  assert.equal(reply.answer, groundedStory);
  assert.doesNotMatch(reply.answer, /crash tomorrow|own 3 floors/);
  assert.equal(calls[2].input[0].content[0].text, reply.answer);
  assert.match(calls[2].input[0].content[0].annotations[0].style, /neighborhood storyteller.*Read the text exactly/);
  assert.equal(reply.audio, wav);
});

test('unrecognized fact IDs and Gemini outages use a labeled game-fact fallback', async () => {
  const { answerPortfolioVoice } = await voice;
  for (const invalid of [true, false]) {
    const reply = await answerPortfolioVoice({ question: 'What happened?', portfolio: portfolio() }, {
      apiKey: 'test-key', fetchImpl: async (url, options) => {
        const body = JSON.parse(options.body);
        if (url.endsWith('/interactions')) throw new Error('unavailable');
        if (body.generationConfig.responseSchema.properties.factIds) {
          if (invalid) return candidate({ factIds: ['made-up-crash'] });
          throw new Error('unavailable');
        }
        return candidate({ transcript: 'What happened?', topic: 'risk', shop: 'none' });
      },
    });
    assert.equal(reply.explanationSource, 'game');
    assert.match(reply.answer, /Food prices went up/);
    assert.doesNotMatch(reply.answer, /made-up-crash/);
  }
});

test('the alert snapshot survives market changes but ordinary cash questions stay about coins', async () => {
  const { answerPortfolioVoice } = await voice;
  const p = portfolio(); p.market.mood = 'boom';
  const risk = await answerPortfolioVoice({ question: 'What happened?', portfolio: p });
  assert.match(risk.answer, /slowing down/);
  assert.doesNotMatch(risk.answer, /booming/);
  const cash = await answerPortfolioVoice({ question: 'How many coins do I have?', portfolio: p });
  assert.equal(cash.topic, 'cash');
  assert.match(cash.answer, /800 coins.*690 coins/);
  assert.doesNotMatch(cash.answer, /red light/);
});

test('a practice warning on a positive market does not invent a crash or loss', async () => {
  const { answerPortfolioVoice } = await voice;
  const p = portfolio();
  p.alert.market.mood = 'boom';
  p.alert.market.news[1] = { id: 'restaurant', headline: 'Families eat out every weekend', outlook: 'up' };
  for (const s of p.shops) s.floors = s.planned = 0;
  const reply = await answerPortfolioVoice({ question: 'What happened?', portfolio: p });
  assert.match(reply.answer, /noticed the red glow.*do not own any floors.*market clue is positive/s);
  assert.doesNotMatch(reply.answer, /Food prices went up|crash|lost|slowing down/);
});

test('missing context, expired rounds and malformed headlines cannot produce a made-up red-light explanation', async () => {
  const { answerPortfolioVoice, VoiceInputError } = await voice;
  const p = portfolio(); delete p.alert; delete p.market;
  const reply = await answerPortfolioVoice({ question: 'What happened?', portfolio: p });
  assert.notEqual(reply.topic, 'risk');
  assert.doesNotMatch(reply.answer, /red light/);
  const missing = await answerPortfolioVoice({ question: 'Why the red light?', portfolio: p });
  assert.match(missing.answer, /don't have today's market clues/);
  for (const mutate of [p => p.alert.round = 1, p => p.alert.market.news[0].headline = 'x'.repeat(141), p => p.market.news[1].id = 'icecream']) {
    const bad = portfolio(); mutate(bad);
    await assert.rejects(answerPortfolioVoice({ question: 'What happened?', portfolio: bad }), VoiceInputError);
  }
});

test('silence after a red light stays unclear and does not invoke risk summarization', async () => {
  const { answerPortfolioVoice } = await voice;
  let summaries = 0;
  const reply = await answerPortfolioVoice({ recording: { mimeType: 'audio/webm', data: 'dGVzdA==' }, portfolio: portfolio() }, {
    apiKey: 'test-key', fetchImpl: async (url, options) => {
      const body = JSON.parse(options.body);
      if (url.endsWith('/interactions')) throw new Error('no audio');
      if (body.generationConfig.responseSchema.properties.factIds) summaries++;
      return candidate({ transcript: '', topic: 'risk', shop: 'none' });
    },
  });
  assert.equal(reply.topic, 'unclear');
  assert.equal(summaries, 0);
  assert.doesNotMatch(reply.answer, /red light/);
});

test('budget warnings distinguish a pending plan from confirmed holdings', async () => {
  const { answerPortfolioVoice } = await voice;
  const p = portfolio(); p.cash = 50; p.shops[1].planned = 5;
  const reply = await answerPortfolioVoice({ question: 'What happened?', portfolio: p });
  assert.match(reply.answer, /unconfirmed plan needs 280 coins more/);
  assert.match(reply.answer, /own 2 floors.*unconfirmed plan has 5 floors/);
});

test('stories with unsupported quantities, uncited shops or invalid lengths fall back before speech', async () => {
  const { answerPortfolioVoice } = await voice;
  for (const story of [groundedStory.replace('own 2 floors', 'own 999 floors'), groundedStory.replaceAll('Restaurant', 'Theme Park'), '', groundedStory.repeat(4)]) {
    const spoken = [];
    const reply = await answerPortfolioVoice({ question: 'What happened?', portfolio: portfolio() }, {
      apiKey: 'test-key', fetchImpl: async (url, options) => {
        const body = JSON.parse(options.body);
        if (url.endsWith('/interactions')) { spoken.push(body.input[0].content[0].text); throw new Error('test text only'); }
        if (body.generationConfig.responseSchema.properties.factIds) return candidate({ factIds: ['news-restaurant', 'market', 'concentration'], story });
        return candidate({ transcript: 'What happened?', topic: 'risk', shop: 'none' });
      },
    });
    assert.equal(reply.explanationSource, 'game');
    assert.match(reply.answer, /noticed the red glow.*Food prices went up.*own 2 floors/s);
    assert.doesNotMatch(reply.answer, /999|Theme Park/);
    assert.deepEqual(spoken, [reply.answer]);
  }
});

test('standalone and server voice logic stay identical, and embedded scripts parse', async () => {
  const html = await readFile(new URL('../Up-Down-Town_Fidelity-03.html', `file://${__filename}`), 'utf8');
  const module = await readFile(new URL('../server/portfolio-voice.mjs', `file://${__filename}`), 'utf8');
  const start = html.indexOf('const API_BASE =', html.indexOf('<!-- v45-voice:begin -->'));
  const end = html.indexOf('(() => {\n  const dialog =', start);
  assert.equal(html.slice(start, end).trim(), module.replace(/^export /gm, '').trim());
  for (const [, script] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) new Script(script);
});
