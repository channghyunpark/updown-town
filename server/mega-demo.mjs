import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createAiHandler } from './ai.mjs';
import { createMegaDemoRelay, DEMO_SOCKET_PATH, localAddress } from './mega-demo-relay.mjs';

const project = new URL('../', import.meta.url);
const file = 'Up-Down-Town_Fidelity-03.html';
const script = name => `<script src="${name}" defer></script>`;
const socketScript = script(`${DEMO_SOCKET_PATH}/socket.io.js`);
const demoScripts = `${socketScript}\n${script('/demo-client.js')}`;
const micPage = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Up-Down Town · Mac audio</title>
<style>body{margin:0;background:#eaf3eb;color:#234742;font:17px/1.55 system-ui} main{max-width:560px;margin:8vh auto;padding:28px;border-radius:24px;background:#fffdf7} button{border:0;border-radius:14px;padding:12px 18px;background:#24665d;color:white;font:700 16px system-ui;min-height:46px}button:disabled{opacity:.6} #status{color:#37564f;min-height:3em} @media(max-width:650px){main{margin:18px}}</style>
<main><h1>Mac microphone &amp; speaker</h1><p>Keep this tab open on the Mac. Ask Momo from the iPad or move the board’s joystick up.</p><button id="enable" type="button">Enable microphone &amp; speaker</button><p id="status" role="status">Click Enable to allow the Mac to record and play Momo’s voice.</p></main>${socketScript}${script('/demo-mic.js')}</html>`;

export function createDemoServer({ apiKey, model, ttsModel, board } = {}) {
  const ai = createAiHandler({ apiKey, model, ttsModel });
  const server = createServer((request, response) => ai(request, response, async () => {
    const send = (code, body, type = 'text/plain; charset=utf-8') => {
      response.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      response.end(request.method === 'HEAD' ? undefined : body);
    };
    const path = request.url?.split('?')[0];
    if (!['GET', 'HEAD'].includes(request.method)) return send(405, 'Method not allowed');
    try {
      if (path === '/' || path === `/${file}` || path === '/demo') {
        const html = await readFile(new URL(file, project), 'utf8');
        return send(200, html.replace(/<\/body>(\s*<\/html>\s*)$/i, (_, end) => `${demoScripts}\n</body>${end}`), 'text/html; charset=utf-8');
      }
      if (path === '/mic' || path === '/demo-mic.js') {
        if (!localAddress(request.socket.remoteAddress)) return send(403, 'Open http://localhost on the Mac, not on the iPad.');
        if (path === '/mic') return send(200, micPage, 'text/html; charset=utf-8');
        return send(200, await readFile(new URL('prototypes/mega-demo/mic.js', project)), 'text/javascript; charset=utf-8');
      }
      if (path === '/demo-client.js') return send(200, await readFile(new URL('prototypes/mega-demo/client.js', project)), 'text/javascript; charset=utf-8');
      if (path === '/health') return send(200, JSON.stringify({ demo: 'Fidelity 03', available: true, geminiConfigured: Boolean(apiKey) }), 'application/json');
      return send(404, 'Not found');
    } catch { return send(500, 'Could not load the demo file.'); }
  }));
  return { server, relay: createMegaDemoRelay(server, { board }) };
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.loadEnvFile(new URL('.env.local', project)); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const { server, relay } = createDemoServer({ apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL, ttsModel: process.env.GEMINI_TTS_MODEL });
  const port = Number(process.env.MOMO_DEMO_PORT || 5173);
  server.listen(port, '0.0.0.0', () => {
    const addresses = Object.values(networkInterfaces()).flat().filter(info => info?.family === 'IPv4' && !info.internal && !info.address.startsWith('169.254.'));
    console.log(`Mac preview: http://127.0.0.1:${port}/\nMac microphone & speaker: http://127.0.0.1:${port}/mic`);
    for (const { address } of addresses) console.log(`iPad on the same Wi-Fi: http://${address}:${port}/`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void relay.close(); });
}
