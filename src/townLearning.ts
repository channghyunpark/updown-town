import { JourneyV3, learningShopIds, learningTrace } from './townV3';
import { portfolioValue, SHOPS, ShopId } from './townGame';
import scenarios from '../shared/scenarios.json';

export function shopHistoryRounds(journey: JourneyV3, shopId: ShopId, beforeRound = Math.min(journey.game.round + 1, 3)) {
  return [0, 1, 2].filter(round => round < beforeRound && (
    journey.visited.includes(`${round}:${shopId}`) || learningShopIds(journey, round).includes(shopId)
  ));
}

export function mapShopState(journey: JourneyV3, shopId: ShopId) {
  const { game } = journey;
  const round = Math.min(game.round, 2);
  const trace = learningTrace(journey, round, shopId);
  const visited = journey.visited.includes(`${round}:${shopId}`);
  const history = shopHistoryRounds(journey, shopId, round).length > 0;
  const traded = game.transactions.some(t => t.round === round && t.shopId === shopId);
  const change = trace.after !== undefined && trace.before !== undefined ? trace.after - trace.before : undefined;
  if (game.stage === 'wrap') return { kind: 'history', label: shopHistoryRounds(journey, shopId).length ? '기록 펼치기' : '다시 둘러보기', visited, history, change };
  if (game.stage === 'reflect') return { kind: trace.reflection ? 'reflected' : learningShopIds(journey, round).includes(shopId) ? 'reflect-ready' : 'reflect', label: trace.reflection ? '생각 남김' : learningShopIds(journey, round).includes(shopId) ? '내 기록과 돌아보기' : '함께 돌아보기', visited, history, change };
  if (['result', 'dividend'].includes(game.stage) && change !== undefined) return { kind: change > 0 ? 'up' : change < 0 ? 'down' : 'steady', label: `${change > 0 ? '↑ +' : change < 0 ? '↓ ' : ''}${change}코인`, visited, history, change };
  if (['choose', 'predict'].includes(game.stage)) return { kind: traded ? 'traded' : trace.observation ? 'saved' : visited ? 'visited' : 'clue', label: traded ? '오늘 사고판 가게' : trace.observation ? '단서 담음' : visited ? '둘러봄' : '단서 찾아보기', visited, history, change: undefined };
  return { kind: 'quiet', label: '오늘의 소식부터', visited, history, change: undefined };
}

export function coachMessage(journey: JourneyV3, shopId: ShopId) {
  const round = Math.min(journey.game.round, 2);
  const shop = SHOPS.find(s => s.id === shopId)!;
  const trace = learningTrace(journey, round, shopId);
  if (trace.after !== undefined && trace.before !== undefined) {
    if (trace.prediction) {
      const actual = trace.after > trace.before ? 'up' : trace.after < trace.before ? 'down' : null;
      return actual === trace.prediction
        ? { moment: 'expected', text: '예상했던 방향으로 바뀌었네. 어떤 단서가 그 생각에 도움이 됐어?' }
        : { moment: 'unexpected', text: '예상과 다른 변화가 생겼네. 네가 본 단서와 결과에서 어떤 점이 달랐어?' };
    }
    return { moment: 'outcome', text: trace.observation || trace.reason ? '네가 남긴 기록과 가게의 변화를 함께 보면 어떤 연결이 보여?' : '이 가게의 장면과 변화를 보니 어떤 점이 궁금해? 예상하지 않았어도 함께 볼 수 있어.' };
  }
  const invested = journey.game.holdings[shopId] * journey.game.prices[shopId];
  const total = journey.game.cash + portfolioValue(journey.game.holdings, journey.game.prices);
  if (invested > 0 && invested >= total * 0.6) return { moment: 'concentrated', text: `${shop.name}에 코인을 많이 담았네. 어떤 점을 보고 이 가게를 골랐어?` };
  if (journey.game.transactions.some(t => t.round === round && t.shopId === shopId)) return { moment: 'decision', text: '방금 고른 행동과 네가 본 장면은 어떻게 이어질까? 글을 쓰지 않고 생각해 봐도 좋아.' };
  if (journey.visited.filter(v => v.startsWith(`${round}:`)).length >= 2) return { moment: 'comparison', text: '둘러본 가게들은 같은 소식을 어떻게 다르게 맞이하고 있을까? 두 가게를 나란히 놓아 봐도 좋아.' };
  return null;
}

export function tutorConcept(journey: JourneyV3, round: number) {
  if (!journey.reflections.some(r => r.round === round)) return null;
  const record = journey.game.records.find(r => r.round === round);
  if (!record) return null;
  if (SHOPS.filter(s => record.holdings[s.id] > 0).length >= 2) return { title: '여러 곳에 나누어 담기', text: '여러 가게에 나누어 투자하는 것을 분산 투자라고 해. 가게마다 변화가 달라서 함께 담은 주식의 가치도 다르게 움직일 수 있어. 나누어 담아도 손실이 없어지는 것은 아니야.' };
  return { title: '같은 소식, 서로 다른 변화', text: scenarios[round].concept };
}
