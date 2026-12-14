import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createAiHandler } from './ai.mjs';
import { createMegaDemoRelay, DEMO_SOCKET_PATH, localAddress } from './mega-demo-relay.mjs';
import { loadDemoEnv, demoPort } from './environment.mjs';
import { createCardStore, handleCardSetup } from './card-store.mjs';

const project = new URL('../', import.meta.url);
const file = 'Up-Down-Town_Fidelity-03.html';
const script = name => `<script src="${name}" defer></script>`;
const socketScript = script(`${DEMO_SOCKET_PATH}/socket.io.js`);
const demoScripts = `${socketScript}\n${script('/demo-client.js')}`;
const micPage = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Up-Down Town · Mac audio</title>
<style>
:root{color-scheme:light;font-family:ui-rounded,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#403459;background:#f2edff}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100dvh;padding:clamp(24px,7vh,72px) 20px;background:radial-gradient(ellipse at 12% 0%,#fffefd 0,transparent 48%),radial-gradient(ellipse at 100% 100%,#e4ddf5 0,transparent 50%),#f2edff;font-size:16px;line-height:1.65}
main{width:100%;max-width:620px;margin:0 auto}
.brand{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 6px 24px}
.wordmark{font-size:16px;font-weight:900;letter-spacing:-.045em;line-height:1.2}.wordmark span{color:#7864cc}
.companion{font-size:10px;font-weight:800;letter-spacing:.13em;color:#79718e}
.audio-card{padding:clamp(24px,5vw,46px);border:1px solid #e4ddf5;border-radius:32px;background:#fffefd;box-shadow:0 16px 50px #4034590a}
.audio-icon{display:grid;place-items:center;width:78px;height:68px;margin-bottom:24px;border-radius:26px;background:#f2edff;color:#7864cc}
.audio-icon svg{width:42px;height:42px}
.eyebrow{margin:0 0 8px;font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#7864cc}
h1{margin:0;font-size:clamp(29px,5vw,38px);line-height:1.15;font-weight:800;letter-spacing:-.04em}
.help{margin:18px 0 26px;color:#79718e;max-width:440px}
button{display:inline-flex;align-items:center;justify-content:center;min-height:52px;max-width:100%;padding:14px 21px;border:1px solid #7864cc;border-radius:16px;background:#7864cc;color:#fffefd;font:750 15px/1.4 system-ui;cursor:pointer;touch-action:manipulation;transition:background .15s,transform .15s}
button:hover{background:#6855b8}button:active{transform:translateY(1px)}button:focus-visible{outline:3px solid #403459;outline-offset:5px}button:disabled{opacity:.6;cursor:default;transform:none}
#status{min-height:4.5em;margin:24px 0 0;padding:16px 18px;border:1px solid #e4ddf5;border-radius:16px;background:#f2edff;color:#79718e;font-size:13px;line-height:1.65;overflow-wrap:anywhere}
.audio-note{margin:18px 8px 0;font-size:12px;color:#79718e;text-align:center}
@media(max-width:420px){body{padding:24px 16px}.brand{margin-bottom:18px}.companion{font-size:9px}.audio-card{border-radius:25px}button{width:100%}}
@media(prefers-reduced-motion:reduce){button{transition:none}}
</style>
<main><header class="brand"><div class="wordmark">UP<span>–DOWN</span> TOWN</div><span class="companion">MAC AUDIO</span></header>
<section class="audio-card" aria-labelledby="mic-heading"><div class="audio-icon" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="18" y="7" width="12" height="23" rx="6"/><path d="M12 23a12 12 0 0 0 24 0M24 35v7m-7 0h14"/></svg></div><p class="eyebrow">A little help from Momo</p><h1 id="mic-heading">Mac microphone &amp; speaker</h1><p class="help">Keep this tab open on the Mac. Ask Momo from the iPad or move the board’s joystick up.</p><button id="enable" type="button">Enable microphone &amp; speaker</button><p id="status" role="status">Click Enable to allow the Mac to record and play Momo’s voice.</p></section><p class="audio-note">Your town on the iPad. Momo’s voice on the Mac.</p></main>${socketScript}${script('/demo-mic.js')}</html>`;

export function createDemoServer({ apiKey, model, ttsModel, fetchImpl, board, cardStore = createCardStore() } = {}) {
  const ai = createAiHandler({ apiKey, model, ttsModel, fetchImpl });
  const server = createServer((request, response) => ai(request, response, async () => {
    const send = (code, body, type = 'text/plain; charset=utf-8') => {
      response.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      response.end(request.method === 'HEAD' ? undefined : body);
    };
    const path = request.url?.split('?')[0];
    if (path === '/api/board/cards') return handleCardSetup(request, response, cardStore);
    if (!['GET', 'HEAD'].includes(request.method)) return send(405, 'Method not allowed');
    try {
      if (path === '/' || path === `/${file}` || path === '/demo') {
        const html = await readFile(new URL(file, project), 'utf8');
        return send(200, html.replace(/<\/body>(\s*<\/html>\s*)$/i, (_, end) => `${demoScripts}\n</body>${end}`), 'text/html; charset=utf-8');
      }
      if (path === '/mic' || path === '/demo-mic.js') {
        if (!localAddress(request.socket.remoteAddress)) return send(403, 'Open http://localhost on the Mac, not on the iPad.');
        if (path === '/mic') return send(200, micPage, 'text/html; charset=utf-8');
        return send(200, await readFile(new URL('client/mic.js', project)), 'text/javascript; charset=utf-8');
      }
      if (path === '/demo-client.js') return send(200, await readFile(new URL('client/client.js', project)), 'text/javascript; charset=utf-8');
      if (path === '/health') return send(200, JSON.stringify({ demo: 'Fidelity 03', available: true, geminiConfigured: Boolean(apiKey) }), 'application/json');
      return send(404, 'Not found');
    } catch { return send(500, 'Could not load the demo file.'); }
  }));
  return { server, relay: createMegaDemoRelay(server, { board }) };
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  loadDemoEnv();
  const port = demoPort();
  const { server, relay } = createDemoServer({ apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL, ttsModel: process.env.GEMINI_TTS_MODEL });
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} is already in use. Stop the existing server or set MOMO_DEMO_PORT to another port.` : error.message);
    process.exitCode = 1;
    void relay.close();
  });
  server.listen(port, '0.0.0.0', () => {
    const addresses = Object.values(networkInterfaces()).flat().filter(info => info?.family === 'IPv4' && !info.internal && !info.address.startsWith('169.254.'));
    console.log(`Mac preview: http://127.0.0.1:${port}/\nMac microphone & speaker: http://127.0.0.1:${port}/mic`);
    for (const { address } of addresses) console.log(`iPad on the same Wi-Fi: http://${address}:${port}/`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void relay.close(); });
}
