import { Plus, X } from 'lucide-react';
import { JourneyV3, learningTrace, observations } from '../townV3';
import { SHOPS, ShopId } from '../townGame';
import LearningTrace from './LearningTrace';

export default function ClueCompareV3({ journey, ids, onToggle, onSelect }: { journey: JourneyV3; ids: ShopId[]; onToggle: (id: ShopId) => void; onSelect: (id: ShopId) => void }) {
  const round = Math.min(journey.game.round, 2);
  const settled = journey.game.records.some(r => r.round === round);
  if (journey.game.stage === 'onboard' || journey.game.stage === 'news') return <section><h2>먼저 오늘의 소식을 만나자.</h2><p className="v3-muted">소식을 읽은 뒤 지도의 두 가게를 골라 나란히 볼 수 있어.</p></section>;
  return <section className="v3-comparison" aria-label="두 가게의 단서 비교">
    <span className="v3-eyebrow">같은 소식, 두 개의 풍경</span><h2>나란히 놓고 볼까?</h2><p className="v3-muted">궁금한 두 가게를 골라 봐. 어느 쪽을 고를지는 네 생각이야.</p>
    <div className="v3-compare-picker">{SHOPS.map(shop => <button key={shop.id} onClick={() => onToggle(shop.id)} aria-pressed={ids.includes(shop.id)} disabled={ids.length >= 2 && !ids.includes(shop.id)}>{shop.emoji} {shop.name}{ids.includes(shop.id) ? <X size={13} /> : <Plus size={13} />}</button>)}</div>
    <div className="v3-compare-columns">{ids.map(id => {
      const shop = SHOPS.find(s => s.id === id)!, trace = learningTrace(journey, round, id);
      return <article key={id}><h3>{shop.emoji} {shop.name}</h3><div className="v3-compare-scene"><small>가게의 장면 · 준비된 이야기</small><p>{observations[id][round]}</p></div>{settled ? <LearningTrace journey={journey} round={round} shopId={id} /> : <><dl><div><dt>내가 담은 단서</dt><dd>{trace.observation || '아직 저장한 단서가 없어.'}</dd></div><div><dt>내 생각</dt><dd>{trace.reason || '아직 남긴 생각이 없어.'}</dd></div></dl><p className="v3-compare-price">1주 {journey.game.prices[id]}코인 · {journey.game.holdings[id]}주 보유</p></>}<button className="v3-secondary" onClick={() => onSelect(id)}>이 가게 살펴보기</button></article>;
    })}{ids.length < 2 && <div className="v3-compare-placeholder"><Plus size={25} /><p>{ids.length ? '한 가게를 더 골라 줘.' : '위에서 두 가게를 골라 줘.'}</p></div>}</div>
  </section>;
}
