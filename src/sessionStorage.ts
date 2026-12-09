import { readVersionedSave, versionedKey } from './appVersion';
import { createSession, SHOPS, TownSession } from './townGame';

export const SESSION_STORAGE_KEY = 'momo-market-session-v1';
const stages = ['onboard', 'choose', 'news', 'predict', 'result', 'dividend', 'reflect', 'wrap'];
const nonnegative = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0;
const moneyMap = (map: any, positive = false) => map && SHOPS.every(company => nonnegative(map[company.id]) && (!positive || map[company.id] > 0));
const predictionsValid = (map: any, complete = false) => map && typeof map === 'object' && Object.keys(map).every(id => SHOPS.some(company => company.id === id) && ['up', 'down'].includes(map[id])) && (!complete || SHOPS.every(company => map[company.id]));
export function restoreSession(raw: string | null): TownSession {
  try {
    if (!raw || raw.length > 300000) return createSession();
    const saved = JSON.parse(raw), s = saved.state;
    if (saved.version !== 1 || !s || !stages.includes(s.stage) || !['beginner', 'explorer'].includes(s.level) || !nonnegative(s.round) || s.round > 3 || (s.stage === 'wrap' ? s.round !== 3 : s.round >= 3) || !nonnegative(s.cash) || !moneyMap(s.holdings) || !moneyMap(s.prices, true) || !predictionsValid(s.predictions)) return createSession();
    if (!Array.isArray(s.boardSlots) || s.boardSlots.length !== 4 || !s.boardSlots.every((id: unknown) => id === null || SHOPS.some(company => company.id === id)) || new Set(s.boardSlots.filter(Boolean)).size !== s.boardSlots.filter(Boolean).length || !SHOPS.every(company => s.boardSlots.includes(company.id) === (s.holdings[company.id] > 0))) return createSession();
    const settled = ['result', 'dividend', 'reflect'].includes(s.stage);
    if (!Array.isArray(s.records) || s.records.length !== s.round + (settled ? 1 : 0) || s.records.length > 3 || !s.records.every((record: any, i: number) => record.round === i && moneyMap(record.before, true) && moneyMap(record.after, true) && moneyMap(record.holdings) && (record.mode === undefined || record.mode === 'observe') && predictionsValid(record.predictions, record.mode !== 'observe') && nonnegative(record.dividends) && nonnegative(record.correct) && record.correct <= SHOPS.length && typeof record.answer === 'string' && record.answer.length <= 300 && (record.nextPlan === undefined || typeof record.nextPlan === 'string' && record.nextPlan.length <= 180))) return createSession();
    if (!Array.isArray(s.transactions) || s.transactions.length > 1000 || !s.transactions.every((t: any, i: number) => t.id === i + 1 && nonnegative(t.round) && t.round <= Math.min(s.round, 2) && SHOPS.some(company => company.id === t.shopId) && ['buy', 'sell'].includes(t.action) && ['screen', 'hardware'].includes(t.source) && nonnegative(t.price) && t.price > 0 && nonnegative(t.balance))) return createSession();
    if (settled && !predictionsValid(s.predictions, s.records[s.records.length - 1]?.mode !== 'observe')) return createSession();
    if (s.stage === 'dividend' && s.records[s.records.length - 1]?.dividends <= 0) return createSession();
    return { stage: s.stage, round: s.round, level: s.level, cash: s.cash, holdings: s.holdings, prices: s.prices, predictions: s.predictions, records: s.records, boardSlots: s.boardSlots, transactions: s.transactions, notice: '' };
  } catch { return createSession(); }
}
export function loadSession(): TownSession {
  try { return restoreSession(readVersionedSave(SESSION_STORAGE_KEY)); } catch { return createSession(); }
}
export function saveSession(state: TownSession): boolean {
  try { localStorage.setItem(versionedKey(SESSION_STORAGE_KEY), JSON.stringify({ version: 1, state })); return true; } catch { return false; }
}
