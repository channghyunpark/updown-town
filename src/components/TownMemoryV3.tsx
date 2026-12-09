import { BookOpen } from 'lucide-react';
import { JourneyV3, learningShopIds } from '../townV3';
import { SHOPS, ShopId, portfolioValue } from '../townGame';
import scenarios from '../../shared/scenarios.json';
import LearningTrace from './LearningTrace';

export function TownAlbumV3({ journey, filter, onFilter }: { journey: JourneyV3; filter: ShopId | 'all'; onFilter: (id: ShopId | 'all') => void }) {
  const rounds = [0, 1, 2].filter(round => journey.game.records.some(r => r.round === round) || journey.visited.some(v => v.startsWith(`${round}:`)) || learningShopIds(journey, round).length);
  return <section className="v3-album"><span className="v3-eyebrow">다시 펼쳐 보는 우리 마을</span><h2>나의 이야기 앨범</h2><p className="v3-muted">그날의 단서와 선택, 그 뒤에 남긴 생각을 함께 봐.</p><label className="v3-field" htmlFor="v3-album-filter">어느 가게의 기록을 볼까?<select id="v3-album-filter" value={filter} onChange={e => onFilter(e.target.value as ShopId | 'all')}><option value="all">마을 전체</option>{SHOPS.map(shop => <option key={shop.id} value={shop.id}>{shop.emoji} {shop.name}</option>)}</select></label>{!rounds.length && <div className="v3-album-empty"><BookOpen size={36} /><p>아직 기록이 없어.<br />궁금한 가게를 둘러보며 시작해 봐.</p></div>}{rounds.map(round => {
    const record = journey.game.records.find(r => r.round === round);
    const ids = SHOPS.filter(shop => (filter === 'all' || filter === shop.id) && (learningShopIds(journey, round).includes(shop.id) || journey.visited.includes(`${round}:${shop.id}`))).map(shop => shop.id);
    if (!ids.length && filter !== 'all') return null;
    return <article className="v3-album-day" key={round}><span className="v3-eyebrow">{round + 1}일째 · {scenarios[round].emoji}</span><h3>{scenarios[round].title}</h3>{ids.map(id => <LearningTrace journey={journey} round={round} shopId={id} key={id} />)}{!ids.length && <p className="v3-muted">이날은 저장한 가게 기록이 없어.</p>}{record?.answer && <div className="v3-memory"><small>이날 전체 마을에 남긴 생각</small><p>{record.answer}</p></div>}{record?.nextPlan && <p className="v3-memory">다음에 해 보고 싶었던 것: {record.nextPlan}</p>}</article>;
  })}</section>;
}

export function TownBoardV3({ journey, onSelect }: { journey: JourneyV3; onSelect: (id: ShopId) => void }) {
  const { game } = journey;
  return <section><span className="v3-eyebrow">코인과 함께한 가게들</span><h2>나의 작은 보드</h2><p className="v3-muted">가게를 누르면 그 가게로 돌아가. 한 층은 주식 한 주야.</p><div className="v3-board">{game.boardSlots.map((id, i) => {
    const shop = SHOPS.find(s => s.id === id);
    return <button className="v3-building" key={i} disabled={!shop} onClick={() => shop && onSelect(shop.id)}><div className="v3-building-stack">{shop ? <><span className="v3-roof">{shop.emoji}</span>{Array.from({ length: Math.min(game.holdings[shop.id], 8) }, (_, floor) => <span className="v3-floor" key={floor}><i /><i /></span>)}</> : <span className="v3-empty-slot">＋</span>}</div><strong>{shop?.name || '빈 자리'}</strong><small>{shop ? `${game.holdings[shop.id]}주 · ${game.prices[shop.id]}코인 / 1주` : '함께할 가게를 기다려'}</small></button>;
  })}</div><div className="v3-asset-row"><span>쓸 수 있는 코인<strong>{game.cash}</strong></span><span>주식의 현재 가치<strong>{portfolioValue(game.holdings, game.prices)}</strong></span></div><p className="v3-muted">주가가 변해도 가진 주식 수는 그대로야. 지금 주식의 가치는 팔기 전까지 쓸 수 있는 코인과 달라.</p><details className="v3-transactions"><summary>사고판 기록 {game.transactions.length}건</summary>{[...game.transactions].reverse().map(t => <p key={t.id}>{t.round + 1}일째 · {SHOPS.find(s => s.id === t.shopId)!.name}<br />1주 {t.action === 'buy' ? '구매' : '판매'} · {t.price}코인 · 남은 코인 {t.balance}개</p>)}</details></section>;
}
