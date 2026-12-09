import type { SignalKind } from '../shared/villageSignal.mjs';
import { createSessionId } from './utils/sessionId';
export function publishVillageAlert(kind: Extract<SignalKind, 'news' | 'clue' | 'reflection'>, source: string) {
  window.dispatchEvent(new CustomEvent('town:output', { detail: {type:'village-alert',kind,id:`${source.slice(0,60)}:${createSessionId().slice(0,59)}`} }));
}
