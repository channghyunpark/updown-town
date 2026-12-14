export const project = new URL('../', import.meta.url);

export function loadDemoEnv(file = new URL('.env.local', project)) {
  try { process.loadEnvFile(file); return true; }
  catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

export function demoPort(value = process.env.MOMO_DEMO_PORT) {
  const port = value === undefined || value === '' ? 5173 : Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('MOMO_DEMO_PORT must be a port number from 1 to 65535.');
  }
  return port;
}
