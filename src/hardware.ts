import { SHOPS, Prediction, ShopId, TownAction, TownSession } from './townGame';
export interface HardwareInput {
  id: string; sessionId: string; round: number;
  type: 'trade' | 'prediction' | 'hold' | 'dividend_ack';
  shopId?: ShopId; action?: 'buy' | 'sell'; value?: Prediction;
}
export function hardwareAction(input: unknown, sessionId: string, state: TownSession): TownAction | null {
  if (!input || typeof input !== 'object') return null;
  const event = input as HardwareInput;
  if (typeof event.id !== 'string' || !event.id || event.id.length > 100 || event.sessionId !== sessionId || event.round !== state.round) return null;
  const shopValid = SHOPS.some(shop => shop.id === event.shopId);
  if (event.type === 'trade' && state.stage === 'choose' && shopValid && ['buy', 'sell'].includes(event.action || '')) return { type: 'TRADE', shopId: event.shopId!, action: event.action!, source: 'hardware' };
  if (event.type === 'prediction' && state.stage === 'predict' && shopValid && ['up', 'down'].includes(event.value || '')) return { type: 'PREDICT', shopId: event.shopId!, value: event.value! };
  if (event.type === 'hold' && state.stage === 'choose') return { type: 'HOLD' };
  if (event.type === 'dividend_ack' && state.stage === 'dividend') return { type: 'CLAIM_DIVIDEND' };
  return null;
}
