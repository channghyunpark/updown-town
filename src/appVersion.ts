export type AppVersion = 'ver1' | 'ver2' | 'ver3';
export function getAppVersion(pathname = typeof window === 'undefined' ? '/' : window.location.pathname): AppVersion {
  if (/^\/ver1(?:\/|$)/.test(pathname)) return 'ver1';
  if (/^\/ver2(?:\/|$)/.test(pathname)) return 'ver2';
  if (/^\/ver3(?:\/|$)/.test(pathname)) return 'ver3';
  const configured = typeof document === 'undefined' ? null : document.documentElement.dataset.appVersion;
  return configured === 'ver1' || configured === 'ver3' ? configured : 'ver2';
}
export function versionedKey(key: string): string {
  return `${getAppVersion()}:${key}`;
}
// Copy earlier shared saves once. Keep the original as a non-destructive backup.
export function readVersionedSave(key: string): string | null {
  const scopedKey = versionedKey(key);
  const current = localStorage.getItem(scopedKey);
  if (current !== null) return current;
  if (getAppVersion() === 'ver3') return null;
  const legacy = localStorage.getItem(key);
  if (legacy !== null) localStorage.setItem(scopedKey, legacy);
  return legacy;
}
