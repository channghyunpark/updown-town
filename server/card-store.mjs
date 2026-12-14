import { mkdir, readFile, rename, writeFile, unlink } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

export function validateCards(value) {
  if (!Array.isArray(value) || value.length !== 4 || value.some(uid => uid !== null &&
    (typeof uid !== 'string' || !/^(?:[0-9A-F]{8}|SIM-[1-4])$/i.test(uid)))) throw new Error('Register four card slots with valid card IDs.');
  const uids = value.map(uid => uid?.toUpperCase() ?? null);
  const registered = uids.filter(Boolean);
  if (new Set(registered).size !== registered.length) throw new Error('Each shop needs a different card.');
  return uids;
}

export function createCardStore(file = new URL('../.local-state/cards.json', import.meta.url)) {
  const path = file instanceof URL ? fileURLToPath(file) : file;
  let pending = Promise.resolve();
  async function read() {
    await pending;
    try { return { uids: validateCards(JSON.parse(await readFile(path, 'utf8')).uids) }; }
    catch (error) { if (error.code === 'ENOENT') return { uids: null }; throw error; }
  }
  function save(value) {
    const uids = validateCards(value);
    const operation = pending.then(async () => {
      await mkdir(dirname(path), { recursive: true });
      const temporary = `${path}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, JSON.stringify({ version: 1, uids }) + '\n', { flag: 'wx', mode: 0o600 });
        await rename(temporary, path);
      } finally { await unlink(temporary).catch(() => {}); }
      return { uids };
    });
    pending = operation.catch(() => {});
    return operation;
  }
  return { read, save };
}

export async function handleCardSetup(request, response, store) {
  const send = (status, value) => { response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); response.end(JSON.stringify(value)); };
  try {
    if (request.method === 'GET') return send(200, await store.read());
    if (request.method !== 'PUT') return send(405, { error: 'Use GET or PUT.' });
    try { if (new URL(request.headers.origin).host !== request.headers.host) return send(403, { error: 'Save cards from the game screen.' }); }
    catch { return send(403, { error: 'Save cards from the game screen.' }); }
    if (!request.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Use JSON.' });
    let body = '';
    for await (const chunk of request) { body += chunk; if (Buffer.byteLength(body) > 2048) return send(413, { error: 'Card setup is too large.' }); }
    let uids;
    try { uids = validateCards(JSON.parse(body).uids); }
    catch { return send(400, { error: 'Use four unique card IDs or empty slots.' }); }
    return send(200, await store.save(uids));
  } catch { return send(500, { error: 'Card setup could not be read or saved on the Mac. Retry before closing this screen.' }); }
}
