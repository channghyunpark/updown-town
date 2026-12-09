let sequence = 0;

// Connection labels are not authentication tokens. LAN HTTP may lack randomUUID.
export function createSessionId(): string {
  const crypto = globalThis.crypto;
  if (typeof crypto?.randomUUID === 'function') return crypto.randomUUID();
  const suffix = typeof crypto?.getRandomValues === 'function'
    ? Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(36)).join('-')
    : `${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  return `town-${Date.now().toString(36)}-${(++sequence).toString(36)}-${suffix}`;
}
