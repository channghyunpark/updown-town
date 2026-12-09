import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Check, Coins, Moon, Sparkles, Sun, CloudRain } from 'lucide-react';
import { Holdings, Predictions, Prices, Scenario, SHOPS, ShopId, Stage } from '../townGame';

export const VILLAGE_SHOP_LOCATIONS: Record<ShopId, { x: number; y: number }> = {
  icecream: { x: 24, y: 59 }, umbrella: { x: 72, y: 51 }, toy: { x: 53, y: 85 }, bakery: { x: 24, y: 59 }, bicycle: { x: 72, y: 51 }, solar: { x: 53, y: 85 },
};

export function ShopPortrait({ id, className = '' }: { id: ShopId; className?: string }) {
  return <div className={`shop-portrait portrait-${id} ${className}`} role="img" aria-label={`${SHOPS.find(shop => shop.id === id)!.name} 풍경`} />;
}

function Resident({ color, variant = 0 }: { color: string; variant?: number }) {
  return <svg viewBox="0 0 32 48" aria-hidden="true"><ellipse cx="16" cy="44" rx="10" ry="3" fill="#344c332e" /><g className="resident-body"><path d="M12 34v8m8-8v8" stroke="#775941" strokeWidth="4" strokeLinecap="round" /><path d="M8 26q8-10 16 0l1 10H7Z" fill={color} stroke="#7d7960" strokeWidth=".7" /><path d="M8 27l-3 7m19-7 3 7" stroke="#eac8a0" strokeWidth="4" strokeLinecap="round" /><circle cx="16" cy="17" r="9" fill="#f7dab7" stroke="#c8a176" strokeWidth=".7" />{variant % 2 ? <path d="M7 16q0-16 12-10 8 2 6 12l-5-7-5 3-5-1Z" fill="#806347" /> : <><path d="M6 13q10-15 20 0" fill="#e3aa67" /><path d="M4 14q12-6 24 0" stroke="#c28c55" strokeWidth="3" strokeLinecap="round" /></>}<circle cx="13" cy="18" r="1" fill="#4e463d" /><circle cx="20" cy="18" r="1" fill="#4e463d" /><path d="M15 22q2 2 4 0" fill="none" stroke="#b17d69" strokeWidth=".8" /></g></svg>;
}

interface Props {
  selected: ShopId | null; onSelect: (id: ShopId) => void; holdings: Holdings; prices: Prices;
  children?: ReactNode; predictions: Predictions; stage: Stage; scenario: Scenario; round: number;
}

export default function VillageWorld({ selected, onSelect, holdings, prices, predictions, stage, scenario, round, children }: Props) {
  const settled = ['result', 'dividend', 'reflect', 'wrap'].includes(stage);
  const evening = ['reflect', 'wrap'].includes(stage);
  const weather = ['onboard', 'choose'].includes(stage) ? 'morning' : scenario.id;
  const previous = useRef(holdings);
  const [coin, setCoin] = useState<{ id: ShopId; amount: number } | null>(null);
  useEffect(() => {
    const id = SHOPS.find(shop => previous.current[shop.id] !== holdings[shop.id])?.id;
    const amount = id ? holdings[id] - previous.current[id] : 0;
    previous.current = holdings;
    if (!id) return;
    setCoin({ id, amount });
    const timer = window.setTimeout(() => setCoin(null), 1600);
    return () => window.clearTimeout(timer);
  }, [holdings]);
  return <section className={`village-world weather-${weather} ${evening ? 'is-evening' : ''}`} aria-label="구름 아래 업다운 타운">
    <div className="world-artboard">
      <img className="village-art" src="/art/momo-town-village.png" alt="아이스크림 가게, 우산 가게, 장난감 가게가 분수와 산책길로 이어진 파스텔 모듈형 장난감 마을" loading="eager" draggable={false} />
      <div className="world-light" aria-hidden="true" />
      {weather === 'rain' && <div className="rain-layer" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${i * 4.4}%`, animationDelay: `${(i % 6) * -.3}s` }} />)}</div>}
      {weather === 'festival' && <div className="festival-bunting" aria-hidden="true">{Array.from({ length: 11 }, (_, i) => <i key={i} />)}</div>}
      <div className="world-residents" aria-hidden="true">{['#d58f79', '#8ba88a', '#d1b465', '#83a9b2', '#b79bc2'].map((color, i) => <div key={color} className={`walking-resident resident-${i}`}><Resident color={color} variant={i} /></div>)}</div>
      {settled && SHOPS.map(shop => scenario.changes[shop.id] > 0 && <div className={`customer-queue queue-${shop.id}`} key={shop.id} aria-label={`${shop.name}에 늘어난 손님`}><Resident color="#c38975" /><Resident color="#a7b780" variant={1} />{scenario.changes[shop.id] > 1 && <Resident color="#e2bb76" />}</div>)}
      <div className="world-sparkles" aria-hidden="true"><span>✧</span><span>✧</span><span>✧</span></div>
      {SHOPS.map(shop => {
        const { x, y } = VILLAGE_SHOP_LOCATIONS[shop.id];
        const predicted = predictions[shop.id];
        return <button key={shop.id} className={`world-shop ${selected === shop.id ? 'is-selected' : ''}`} style={{ '--shop-x': `${x}%`, '--shop-y': `${y}%` } as CSSProperties} aria-label={`${shop.name} 둘러보기, 보유 ${holdings[shop.id]}주`} aria-pressed={selected === shop.id} onClick={() => onSelect(shop.id)}>
          <span className="shop-marker"><span className="marker-dot" /><strong>{shop.name}</strong><span className="marker-price"><Coins size={12} />{prices[shop.id]}</span>{holdings[shop.id] > 0 && <span className="marker-owned">{holdings[shop.id]}주</span>}{stage === 'predict' && predicted && <span className="marker-prediction">{predicted === 'up' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}<Check size={11} /></span>}</span>
          {settled && <span className={`shop-story ${scenario.changes[shop.id] > 0 ? 'story-up' : 'story-down'}`}>{scenario.changes[shop.id] > 0 ? '손님이 늘었어요' : '조용한 하루예요'} {scenario.changes[shop.id] > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}</span>}
        </button>;
      })}
      {children}
      {coin && stage === 'choose' && <div key={`${coin.id}-${holdings[coin.id]}`} className={`world-coin coin-${coin.id}`} role="status"><Coins size={24} /><strong>{coin.amount > 0 ? '+1주' : '1주 판매'}</strong></div>}
    </div>
  </section>;
}
