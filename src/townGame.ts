import companyCatalog from '../shared/companies.json';
export type ShopId = 'icecream' | 'umbrella' | 'toy' | 'bakery' | 'bicycle' | 'solar';
export type Prediction = 'up' | 'down';
export type Holdings = Record<ShopId, number>;
export const START_COINS = 100;
export const BUY_PRICE = 10;
export const SHOPS = companyCatalog as Company[];
export interface Company {
  id: ShopId; name: string; shortName: string; emoji: string; sector: 'food' | 'life' | 'energy';
  sectorLabel: string; color: string; owner: string; description: string; business: string;
  drivers: string[]; watch: string; question: string; resultPrice: number; reason: string;
}
export const emptyHoldings = (): Holdings => ({ icecream: 0, umbrella: 0, toy: 0, bakery: 0, bicycle: 0, solar: 0 });
export function trade(cash: number, holdings: Holdings, id: ShopId, action: 'buy' | 'sell') {
  if ((action === 'buy' && cash < BUY_PRICE) || (action === 'sell' && holdings[id] < 1)) return null;
  const change = action === 'buy' ? 1 : -1;
  return { cash: cash - change * BUY_PRICE, holdings: { ...holdings, [id]: holdings[id] + change } };
}
export function getResult(cash: number, holdings: Holdings) {
  const before = SHOPS.reduce((sum, shop) => sum + (holdings[shop.id] || 0) * BUY_PRICE, 0);
  const shopValue = SHOPS.reduce((sum, shop) => sum + (holdings[shop.id] || 0) * shop.resultPrice, 0);
  return { cash, shopValue, total: cash + shopValue, change: shopValue - before };
}

// Learning rules are deterministic. AI never changes balances, prices or payouts.
export type Prices = Record<ShopId, number>;
export type Level = 'beginner' | 'explorer';
export type Stage = 'onboard' | 'choose' | 'news' | 'predict' | 'result' | 'dividend' | 'reflect' | 'wrap';
export type Predictions = Partial<Record<ShopId, Prediction>>;
export interface Scenario {
  id: string; title: string; emoji: string; news: string;
  changes: Prices; dividends: Prices; reasons: Record<ShopId, string>; concept: string;
}
export interface RoundRecord {
  round: number; before: Prices; after: Prices; holdings: Holdings;
  predictions: Predictions; dividends: number; correct: number; answer: string; nextPlan?: string; mode?: 'observe';
}
export interface TownSession {
  stage: Stage; round: number; level: Level; cash: number; holdings: Holdings;
  prices: Prices; predictions: Predictions; records: RoundRecord[]; notice: string;
  boardSlots: (ShopId | null)[]; transactions: Transaction[];
}
export interface Transaction { id: number; round: number; shopId: ShopId; action: 'buy' | 'sell'; price: number; balance: number; source: 'screen' | 'hardware' }
export const BOARD_SLOT_COUNT = 4;
export const initialPrices = (): Prices => ({ icecream: 10, umbrella: 10, toy: 10, bakery: 10, bicycle: 10, solar: 10 });
export const createSession = (): TownSession => ({ stage: 'onboard', round: 0, level: 'beginner', cash: START_COINS, holdings: emptyHoldings(), prices: initialPrices(), predictions: {}, records: [], notice: '', boardSlots: Array(BOARD_SLOT_COUNT).fill(null), transactions: [] });
export const portfolioValue = (holdings: Holdings, prices: Prices) => SHOPS.reduce((sum, shop) => sum + (holdings[shop.id] || 0) * prices[shop.id], 0);
export function settleRound(state: TownSession, scenario: Scenario): RoundRecord {
  const after = { ...state.prices };
  let dividends = 0, correct = 0;
  for (const shop of SHOPS) {
    after[shop.id] = Math.max(1, state.prices[shop.id] + scenario.changes[shop.id]);
    dividends += (state.holdings[shop.id] || 0) * scenario.dividends[shop.id];
    if (state.predictions[shop.id] === (after[shop.id] > state.prices[shop.id] ? 'up' : 'down')) correct++;
  }
  return { round: state.round, before: { ...state.prices }, after, holdings: { ...state.holdings }, predictions: { ...state.predictions }, dividends, correct, answer: '' };
}
export type TownAction =
  | { type: 'START'; level: Level }
  | { type: 'TRADE'; shopId: ShopId; action: 'buy' | 'sell'; source?: 'screen' | 'hardware'; expectedVersion?: number }
  | { type: 'HOLD' } | { type: 'PREDICT_START' }
  | { type: 'PREDICT'; shopId: ShopId; value: Prediction }
  | { type: 'SETTLE'; scenario: Scenario }
  | { type: 'OBSERVE_MARKET'; scenario: Scenario }
  | { type: 'RESULT_NEXT' } | { type: 'CLAIM_DIVIDEND' }
  | { type: 'FINISH_REFLECTION'; answer: string; nextPlan?: string; level: Level; totalRounds: number }
  | { type: 'RESET' };
export function townReducer(state: TownSession, action: TownAction): TownSession {
  switch (action.type) {
    case 'START': return state.stage === 'onboard' ? { ...state, level: action.level, stage: 'choose' } : state;
    case 'TRADE': {
      if (state.stage !== 'choose' || !SHOPS.some(shop => shop.id === action.shopId) || !['buy', 'sell'].includes(action.action)) return state;
      if (state.transactions.length >= 1000) return { ...state, notice: '이번 체험의 거래 기록이 가득 찼어요. 기록을 돌아본 뒤 새 체험을 시작해 주세요.' };
      if (action.expectedVersion !== undefined && action.expectedVersion !== state.transactions.length) return { ...state, notice: '계좌 상태가 바뀌었어요. 거래를 다시 확인해 주세요.' };
      const id = action.shopId, price = state.prices[id];
      if (action.action === 'buy' && state.cash < price) return { ...state, notice: '코인이 부족해요. 다른 주식을 팔거나 이번에는 기다릴 수 있어요.' };
      if (action.action === 'sell' && state.holdings[id] < 1) return { ...state, notice: '이 가게의 주식은 아직 가지고 있지 않아요.' };
      const slots = [...state.boardSlots];
      if (action.action === 'buy' && state.holdings[id] === 0) {
        const freeSlot = slots.indexOf(null);
        if (freeSlot < 0) return { ...state, notice: '내 보드의 네 자리가 모두 찼어요. 한 기업의 주식을 모두 판매하면 새 기업을 담을 수 있어요.' };
        slots[freeSlot] = id;
      }
      const n = action.action === 'buy' ? 1 : -1;
      const holdings = { ...state.holdings, [id]: state.holdings[id] + n };
      if (holdings[id] === 0) slots[slots.indexOf(id)] = null;
      const cash = state.cash - n * price;
      const transaction: Transaction = { id: state.transactions.length + 1, round: state.round, shopId: id, action: action.action, price, balance: cash, source: action.source || 'screen' };
      return { ...state, cash, holdings, boardSlots: slots, transactions: [...state.transactions, transaction], notice: `${SHOPS.find(s => s.id === id)!.name} 주식 1주를 ${n === 1 ? '구매' : '판매'}했어요.` };
    }
    case 'HOLD': return state.stage === 'choose' ? { ...state, stage: 'news', notice: '' } : state;
    case 'PREDICT_START': return state.stage === 'news' ? { ...state, stage: 'predict' } : state;
    case 'PREDICT': return state.stage === 'predict' && SHOPS.some(s => s.id === action.shopId) && ['up', 'down'].includes(action.value) ? { ...state, predictions: { ...state.predictions, [action.shopId]: action.value } } : state;
    case 'SETTLE': {
      if (state.stage !== 'predict' || !SHOPS.every(shop => state.predictions[shop.id])) return state;
      const record = settleRound(state, action.scenario);
      return { ...state, prices: record.after, records: [...state.records, record], stage: 'result' };
    }
    case 'OBSERVE_MARKET': {
      if (state.stage !== 'news' && state.stage !== 'predict') return state;
      const record: RoundRecord = { ...settleRound(state, action.scenario), mode: 'observe' };
      return { ...state, prices: record.after, records: [...state.records, record], stage: 'result' };
    }
    case 'RESULT_NEXT': return state.stage === 'result' ? { ...state, stage: state.records[state.records.length - 1]!.dividends > 0 ? 'dividend' : 'reflect' } : state;
    case 'CLAIM_DIVIDEND': return state.stage === 'dividend' ? { ...state, cash: state.cash + state.records[state.records.length - 1]!.dividends, stage: 'reflect' } : state;
    case 'FINISH_REFLECTION': {
      if (state.stage !== 'reflect') return state;
      const records = state.records.map(record => record.round === state.round ? { ...record, answer: action.answer.trim().slice(0, 300), nextPlan: (action.nextPlan || '').trim().slice(0, 180) } : record);
      return { ...state, records, level: action.level, stage: state.round + 1 >= action.totalRounds ? 'wrap' : 'choose', round: state.round + 1, predictions: {}, notice: '' };
    }
    case 'RESET': return createSession();
    default: return state;
  }
}
