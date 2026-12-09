import { createSession, townReducer, SHOPS, ShopId, TownAction, TownSession, Prediction } from './townGame';
import { restoreSession } from './sessionStorage';
import scenarios from '../shared/scenarios.json';
import { isOnboardingStep, isProfileColor, ProfileColor } from './onboardingV3';

export const V3_KEY = 'ver3:town-journey-v1';
export interface Discovery { round: number; shopId: ShopId; observation: string; reason: string }
export type ReflectionStance = 'same' | 'changed' | 'unsure';
export interface ShopReflection { round: number; shopId: ShopId; stance: ReflectionStance | null; answer: string }
export interface JourneyV3 {
  game: TownSession; discoveries: Discovery[]; visited: string[]; name: string;
  reflections: ShopReflection[]; waits: string[]; historyViewed: string[];
  profileColor: ProfileColor; onboardingStep: number;
}
export type ActionV3 = TownAction | { type: 'READ_NEWS' } | { type: 'VISIT'; shopId: ShopId }
  | { type: 'DISCOVERY'; shopId: ShopId; observation: string; reason: string }
  | { type: 'UNPREDICT'; shopId: ShopId } | { type: 'WELCOME'; name: string }
  | { type: 'UPDATE_ONBOARDING'; step: number; name: string; color: ProfileColor }
  | { type: 'COMPLETE_ONBOARDING' }
  | { type: 'OPTIONAL_PREDICTION'; shopId: ShopId; value: Prediction | null }
  | { type: 'TRADE_QUANTITY'; shopId: ShopId; action: 'buy' | 'sell'; quantity: number; expectedVersion: number }
  | { type: 'WAIT'; shopId: ShopId }
  | { type: 'SAVE_SHOP_REFLECTION'; shopId: ShopId; stance: ReflectionStance | null; answer: string }
  | { type: 'VIEW_HISTORY'; shopId: ShopId };
export const freshV3 = (): JourneyV3 => ({ game: createSession(), discoveries: [], visited: [], name: '', reflections: [], waits: [], historyViewed: [], profileColor: 'pink', onboardingStep: 0 });
export function reduceV3(state: JourneyV3, action: ActionV3): JourneyV3 {
  const { game } = state;
  const withGame = (next: TownSession) => next === game ? state : { ...state, game: next };
  if (action.type === 'RESET') return freshV3();
  if (action.type === 'UPDATE_ONBOARDING') {
    if (game.stage !== 'onboard' || !isOnboardingStep(action.step) || Math.abs(action.step - state.onboardingStep) > 1 || typeof action.name !== 'string' || !isProfileColor(action.color)) return state;
    return { ...state, name: action.name.slice(0, 16), profileColor: action.color, onboardingStep: action.step };
  }
  // The last guide scene already presents the first day's news. Enter the map without a second gate.
  if (action.type === 'COMPLETE_ONBOARDING') return game.stage === 'onboard' && state.onboardingStep === 3 ? { ...state, name: state.name.trim(), game: { ...game, stage: 'choose', notice: '' } } : state;
  if (action.type === 'WELCOME') return game.stage === 'onboard' ? { ...state, name: action.name.trim().slice(0, 16), game: { ...game, stage: 'news' } } : state;
  if (action.type === 'READ_NEWS') return game.stage === 'news' ? withGame({ ...game, stage: 'choose', notice: '' }) : state;
  if (action.type === 'HOLD') return game.stage === 'choose' ? withGame({ ...game, stage: 'predict', notice: '' }) : state;
  if (action.type === 'TRADE_QUANTITY') {
    if (game.stage !== 'choose' || !SHOPS.some(s => s.id === action.shopId) || !['buy', 'sell'].includes(action.action) || !Number.isSafeInteger(action.quantity) || action.quantity < 1 || action.quantity > 1000) return state;
    if (action.expectedVersion !== game.transactions.length) return withGame({ ...game, notice: '계좌가 바뀌었어. 수량과 코인을 다시 확인해 줘.' });
    const cost = game.prices[action.shopId] * action.quantity;
    if (game.transactions.length + action.quantity > 1000 || (action.action === 'buy' ? cost > game.cash || !game.holdings[action.shopId] && game.boardSlots.every(Boolean) : action.quantity > game.holdings[action.shopId])) return withGame({ ...game, notice: '이 수량으로는 거래할 수 없어. 코인과 가진 주식을 다시 확인해 줘.' });
    let next = game;
    for (let i = 0; i < action.quantity; i++) next = townReducer(next, { type: 'TRADE', shopId: action.shopId, action: action.action, source: 'screen', expectedVersion: next.transactions.length });
    return withGame(next);
  }
  if (action.type === 'WAIT' || action.type === 'VIEW_HISTORY') {
    if (game.stage !== 'choose' || !SHOPS.some(s => s.id === action.shopId)) return state;
    if (action.type === 'VIEW_HISTORY' && !state.visited.some(v => Number(v[0]) < game.round && v.endsWith(`:${action.shopId}`)) && !game.records.some(r => r.round < game.round && learningShopIds(state, r.round).includes(action.shopId))) return state;
    const field = action.type === 'WAIT' ? 'waits' : 'historyViewed';
    const key = `${game.round}:${action.shopId}`;
    return state[field].includes(key) ? state : { ...state, [field]: [...state[field], key] };
  }
  if (action.type === 'SAVE_SHOP_REFLECTION') {
    if (game.stage !== 'reflect' || !SHOPS.some(s => s.id === action.shopId) || action.stance !== null && !['same', 'changed', 'unsure'].includes(action.stance) || typeof action.answer !== 'string') return state;
    const answer = action.answer.trim().slice(0, 300);
    if (!action.stance && !answer) return state;
    const reflection = { round: game.round, shopId: action.shopId, stance: action.stance, answer };
    return { ...state, reflections: [...state.reflections.filter(r => r.round !== game.round || r.shopId !== action.shopId), reflection] };
  }
  if (action.type === 'OPTIONAL_PREDICTION') {
    if (!['choose', 'predict'].includes(game.stage) || !SHOPS.some(s => s.id === action.shopId) || action.value !== null && !['up', 'down'].includes(action.value)) return state;
    const predictions = { ...game.predictions };
    if (action.value === null) delete predictions[action.shopId]; else predictions[action.shopId] = action.value;
    return withGame({ ...game, predictions });
  }
  if (action.type === 'VISIT') {
    if (game.stage !== 'choose' || !SHOPS.some(s => s.id === action.shopId)) return state;
    const key = `${game.round}:${action.shopId}`;
    return state.visited.includes(key) ? state : { ...state, visited: [...state.visited, key] };
  }
  if (action.type === 'DISCOVERY') {
    if (game.stage !== 'choose' || !SHOPS.some(s => s.id === action.shopId)) return state;
    const discovery = { round: game.round, shopId: action.shopId, observation: action.observation.trim().slice(0, 180), reason: action.reason.trim().slice(0, 180) };
    return { ...state, discoveries: [...state.discoveries.filter(d => d.round !== game.round || d.shopId !== action.shopId), discovery] };
  }
  if (action.type === 'UNPREDICT') {
    if (game.stage !== 'predict') return state;
    const predictions = { ...game.predictions }; delete predictions[action.shopId];
    return withGame({ ...game, predictions });
  }
  // Optional predictions are preserved. The shared observe path allows partial or no predictions.
  if (action.type === 'SETTLE' || action.type === 'OBSERVE_MARKET') {
    if (game.stage !== 'predict') return state;
    return withGame(townReducer(game, { type: 'OBSERVE_MARKET', scenario: scenarios[game.round] }));
  }
  if (action.type === 'FINISH_REFLECTION') {
    const next = townReducer(game, { ...action, level: game.level, totalRounds: 3 });
    return withGame(next !== game && next.stage === 'choose' ? { ...next, stage: 'news' } : next);
  }
  if (action.type === 'START' || action.type === 'PREDICT_START') return state;
  return withGame(townReducer(game, action));
}
export function restoreV3(raw: string | null): JourneyV3 {
  try {
    if (!raw || raw.length > 400000) return freshV3();
    const saved = JSON.parse(raw), s = saved.state;
    if (saved.version !== 1 || !s || typeof s.name !== 'string' || s.name.length > 16 || !Array.isArray(s.discoveries) || s.discoveries.length > 18 || !Array.isArray(s.visited) || s.visited.length > 18) return freshV3();
    const validRound = (r: unknown) => Number.isInteger(r) && Number(r) >= 0 && Number(r) < 3;
    if (!s.discoveries.every((d: Discovery) => d && validRound(d.round) && SHOPS.some(shop => shop.id === d.shopId) && typeof d.observation === 'string' && d.observation.length <= 180 && typeof d.reason === 'string' && d.reason.length <= 180)) return freshV3();
    if (new Set(s.discoveries.map((d: Discovery) => `${d.round}:${d.shopId}`)).size !== s.discoveries.length || !s.visited.every((v: unknown) => typeof v === 'string' && /^[0-2]:(icecream|umbrella|toy|bakery|bicycle|solar)$/.test(v))) return freshV3();
    const game = restoreSession(JSON.stringify({ version: 1, state: s.game }));
    const profileColor = isProfileColor(s.profileColor) ? s.profileColor : 'pink';
    const onboardingStep = isOnboardingStep(s.onboardingStep) ? s.onboardingStep : 0;
    if (game.stage === 'onboard') {
      // The shared parser also returns a fresh game on failure. Only restore guide progress
      // when the raw account itself is the untouched starting account.
      const initial = createSession(), rawGame = s.game;
      const pristine = rawGame && rawGame.stage === 'onboard' && rawGame.round === 0 && rawGame.level === initial.level && rawGame.cash === initial.cash
        && SHOPS.every(shop => rawGame.holdings?.[shop.id] === 0 && rawGame.prices?.[shop.id] === initial.prices[shop.id])
        && rawGame.predictions && Object.keys(rawGame.predictions).length === 0
        && Array.isArray(rawGame.boardSlots) && rawGame.boardSlots.length === 4 && rawGame.boardSlots.every((id: unknown) => id === null)
        && Array.isArray(rawGame.transactions) && rawGame.transactions.length === 0 && Array.isArray(rawGame.records) && rawGame.records.length === 0
        && s.discoveries.length === 0 && s.visited.length === 0;
      return pristine ? { ...freshV3(), name: s.name, profileColor, onboardingStep } : freshV3();
    }
    if (s.discoveries.some((d: Discovery) => d.round > Math.min(game.round, 2)) || s.visited.some((v: string) => Number(v[0]) > Math.min(game.round, 2))) return freshV3();
    // Optional additions preserve the original v1 envelope and old saved sessions.
    const extraReflections = s.reflections ?? [], extraWaits = s.waits ?? [], extraHistory = s.historyViewed ?? [];
    const validKeys = (values: unknown): values is string[] => Array.isArray(values) && values.length <= 18 && values.every(v => typeof v === 'string' && /^[0-2]:(icecream|umbrella|toy|bakery|bicycle|solar)$/.test(v) && Number(v[0]) <= Math.min(game.round, 2));
    const reflections: ShopReflection[] = Array.isArray(extraReflections) && extraReflections.length <= 18 && extraReflections.every((r: ShopReflection) => r && validRound(r.round) && game.records.some(record => record.round === r.round) && SHOPS.some(shop => shop.id === r.shopId) && (r.stance === null || ['same', 'changed', 'unsure'].includes(r.stance)) && typeof r.answer === 'string' && r.answer.length <= 300 && (r.stance || r.answer.trim())) && new Set(extraReflections.map((r: ShopReflection) => `${r.round}:${r.shopId}`)).size === extraReflections.length ? extraReflections : [];
    // A damaged optional memory must not discard an otherwise valid account.
    return { game, discoveries: s.discoveries, visited: [...new Set<string>(s.visited)], name: s.name, profileColor, onboardingStep, reflections, waits: validKeys(extraWaits) ? [...new Set(extraWaits)] : [], historyViewed: validKeys(extraHistory) ? [...new Set(extraHistory)] : [] };
  } catch { return freshV3(); }
}
export function loadV3(): JourneyV3 { try { return restoreV3(localStorage.getItem(V3_KEY)); } catch { return freshV3(); } }
export function saveV3(state: JourneyV3): boolean { try { localStorage.setItem(V3_KEY, JSON.stringify({ version: 1, state })); return true; } catch { return false; } }

// Reconstruct a day's choices from that day's records, never from today's account.
export function learningTrace(state: JourneyV3, round: number, shopId: ShopId) {
  const discovery = state.discoveries.find(d => d.round === round && d.shopId === shopId);
  const record = state.game.records.find(r => r.round === round);
  const trades = state.game.transactions.filter(t => t.round === round && t.shopId === shopId);
  const bought = trades.filter(t => t.action === 'buy').length;
  const sold = trades.filter(t => t.action === 'sell').length;
  const holding = record?.holdings[shopId] ?? (round === state.game.round ? state.game.holdings[shopId] : 0);
  const waited = state.waits.includes(`${round}:${shopId}`);
  const choice = trades.length
    ? [bought ? `${bought}주 구매` : '', sold ? `${sold}주 판매` : ''].filter(Boolean).join(' · ')
    : waited ? '이번에는 기다리기로 했어.' : holding > 0 ? '오늘 거래 없이 가지고 있던 주식을 유지했어.' : '오늘 이 가게의 주식은 사지 않았어.';
  return { observation: discovery?.observation || '', reason: discovery?.reason || '', choice, holding, bought, sold,
    prediction: record?.predictions[shopId] ?? (round === state.game.round ? state.game.predictions[shopId] : undefined),
    before: record?.before[shopId], after: record?.after[shopId], waited,
    reflection: state.reflections.find(r => r.round === round && r.shopId === shopId) };
}

export function learningShopIds(state: JourneyV3, round: number): ShopId[] {
  const record = state.game.records.find(r => r.round === round);
  const holdings = record?.holdings ?? (round === state.game.round ? state.game.holdings : undefined);
  return SHOPS.filter(shop => holdings?.[shop.id] || state.discoveries.some(d => d.round === round && d.shopId === shop.id && (d.observation || d.reason)) || state.game.transactions.some(t => t.round === round && t.shopId === shop.id) || state.waits.includes(`${round}:${shop.id}`) || state.reflections.some(r => r.round === round && r.shopId === shop.id)).map(shop => shop.id);
}

export const stanceLabels: Record<ReflectionStance, string> = { same: '지금도 같은 생각이야', changed: '생각이 달라졌어', unsure: '아직 잘 모르겠어' };

export const observations: Record<ShopId, string[]> = {
  icecream: ['가게 앞에 부채를 든 손님들이 모였어.', '비 때문에 산책길이 한산해졌어.', '축제에서 아이스크림을 먹는 가족들이 보여.'],
  umbrella: ['우산 진열대 앞을 그냥 지나가는 사람이 많아.', '우산을 사려는 손님들이 줄을 섰어.', '맑은 광장에서 우산을 접어 들고 다녀.'],
  toy: ['시원한 실내에서 장난감을 가지고 놀고 있어.', '창밖에는 비가 오고, 안에서는 장난감 놀이를 해.', '축제의 장난감 놀이 부스에 아이들이 모였어.'],
  bakery: ['더운 오후, 따뜻한 빵 진열대가 한산해.', '이웃들이 집에서 먹을 빵을 사 가고 있어.', '축제에 가져갈 간식을 포장하는 손님들이 보여.'],
  bicycle: ['햇볕이 뜨거워 자전거 길이 조용해.', '젖은 자전거 길에는 이용객이 적어.', '광장으로 가는 가족들이 자전거를 빌리고 있어.'],
  solar: ['구름 없이 밝은 햇살이 발전판에 닿고 있어.', '두꺼운 비구름이 해를 가리고 있어.', '맑은 광장 옆 발전판에 햇빛이 비쳐.'],
};
export const predictionLabel = (prediction?: Prediction) => prediction === 'up' ? '오를 것 같아' : prediction === 'down' ? '내릴 것 같아' : '아직 모르겠어';
