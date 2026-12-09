import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { createVillageRelay, shareUrls } from './village-relay.mjs';
import { createAiHandler } from './ai.mjs';

// Node 22 loads server-side environment variables without a client-side bundle.
try { process.loadEnvFile('.env.local'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const root = resolve('dist');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const handler = createAiHandler({ apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL, ttsModel: process.env.GEMINI_TTS_MODEL });
const server = createServer((req, res) => handler(req, res, () => {
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return; }
  let file;
  try { file = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname)); }
  catch { res.writeHead(400); res.end(); return; }
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403); res.end(); return; }
  if (!existsSync(file) || !statSync(file).isFile()) file = resolve(root, 'index.html');
  if (!existsSync(file)) { res.writeHead(503); res.end('Run npm run build first.'); return; }
  res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream');
  if (req.method === 'HEAD') res.end(); else createReadStream(file).pipe(res);
}));
const port = Number(process.env.PORT || 3001);
const relay = createVillageRelay(server, {port});
server.once('close', () => { void relay.dispose() });
server.listen(port, '0.0.0.0', () => console.log(`Little Town: http://localhost:${port} · iPad: ${shareUrls(port).join(', ')}`));
