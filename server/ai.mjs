import { answerPortfolioVoice, MAX_VOICE_REQUEST, VoiceInputError } from './portfolio-voice.mjs';

export function createAiHandler(options = {}) {
  let bucketStart = Date.now(), count = 0;
  return async (req, res, next = () => { res.statusCode = 404; res.end(); }) => {
    const path = req.url?.split('?')[0];
    if (!path?.startsWith('/api/ai/')) return next();
    const send = (status, data) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(data));
    };
    if (req.headers.origin) {
      try { if (new URL(req.headers.origin).host !== req.headers.host) return send(403, { error: '이 앱에서만 요청할 수 있어요.' }); }
      catch { return send(403, { error: '요청 출처를 확인해 주세요.' }); }
    }
    if (path === '/api/ai/status' && req.method === 'GET') {
      return send(200, { configured: Boolean(options.apiKey), model: options.model || 'gemini-3.5-flash-lite' });
    }
    if (path !== '/api/ai/portfolio-voice' || req.method !== 'POST') {
      return send(404, { error: '지원하지 않는 요청이에요.' });
    }
    if (!req.headers['content-type']?.startsWith('application/json')) {
      return send(415, { error: 'JSON 요청이 필요해요.' });
    }
    if (Date.now() - bucketStart > 60000) { bucketStart = Date.now(); count = 0; }
    if (++count > 40) return send(429, { error: '잠시 후 다시 시도해 주세요.' });
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_VOICE_REQUEST) return send(413, { error: '요청이 너무 길어요.' });
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      return send(200, await answerPortfolioVoice(input, options));
    } catch (error) {
      return send(error instanceof VoiceInputError || error instanceof SyntaxError ? 400 : 500, {
        error: '요청을 처리하지 못했어요. 답변을 확인하고 다시 시도해 주세요.',
      });
    }
  };
}
