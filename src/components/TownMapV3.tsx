import { CSSProperties, useEffect, useRef } from 'react';
import { Check, Footprints, Lightbulb, MessageCircle, BookOpen, Search } from 'lucide-react';
import { JourneyV3 } from '../townV3';
import { mapShopState } from '../townLearning';
import { SHOPS, ShopId } from '../townGame';
import { TOWN_ART, TOWN_SHOP_POSITIONS as POSITIONS } from '../townMapScene';

export default function TownMapV3({ journey, selected, onSelect, preview = false, immersive = false }: { journey: JourneyV3; selected: ShopId | null; onSelect: (id: ShopId) => void; preview?: boolean; immersive?: boolean }) {
  const { game } = journey;
  const map = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!immersive) return;
    let frame = 0, nextFrame = 0;
    const resize = () => {
      cancelAnimationFrame(frame); cancelAnimationFrame(nextFrame);
      map.current?.classList.add('v3-map-resizing');
      frame = requestAnimationFrame(() => {
        // Commit the new viewport geometry before enabling panel camera transitions again.
        void map.current?.offsetWidth;
        nextFrame = requestAnimationFrame(() => map.current?.classList.remove('v3-map-resizing'));
      });
    };
    window.addEventListener('resize', resize);
    return () => { window.removeEventListener('resize', resize); cancelAnimationFrame(frame); cancelAnimationFrame(nextFrame); };
  }, [immersive]);
  const focus = selected ? POSITIONS[SHOPS.findIndex(shop => shop.id === selected)] : [50, 50];
  const legend = game.stage === 'reflect' ? '말풍선을 눌러 생각을 돌아봐요' : ['result', 'dividend'].includes(game.stage) ? '가게를 눌러 단서와 변화를 함께 봐요' : game.stage === 'wrap' ? '같은 가게의 여러 날을 펼쳐 봐요' : '궁금한 가게를 눌러 단서를 찾아요';
  const Pin = preview ? 'div' : 'button';
  return <section ref={map} className={`v3-town-map ${selected ? 'has-focus' : ''} ${preview ? 'v3-map-preview' : ''} ${immersive ? 'v3-map-immersive' : ''}`} aria-label="여섯 가게가 있는 우리 마을">
    {immersive && <div className="v3-world-ambient" style={{ backgroundImage: `url(${TOWN_ART})` }} aria-hidden="true" />}
    <div className="v3-map-plane" style={{ transformOrigin: `${focus[0]}% ${focus[1]}%` }}>
      <img className="v3-town-art" src={TOWN_ART} alt="아이스크림, 우산, 장난감, 빵집, 자전거, 태양광이 함께 있는 마을" />
      <div className="v3-weather-wash" />
    {SHOPS.map((shop, index) => {
      const state = mapShopState(journey, shop.id);
      const Icon = state.kind === 'saved' || state.kind === 'reflected' || state.kind === 'traded' ? Check : state.kind === 'visited' ? Footprints : state.kind.startsWith('reflect') ? MessageCircle : state.kind === 'history' ? BookOpen : Lightbulb;
      const owned = game.holdings[shop.id];
      return <Pin key={shop.id} className={`v3-shop-pin is-${state.kind} ${selected === shop.id ? 'is-selected' : ''}`} style={{ left: `${POSITIONS[index][0]}%`, top: `${POSITIONS[index][1]}%`, '--shop-accent': ['#dd8d9b', '#83a99a', '#ae92ca', '#c69a67', '#7eacb4', '#c3a452'][index] } as CSSProperties} onClick={preview ? undefined : () => onSelect(shop.id)} aria-pressed={preview ? undefined : selected === shop.id} aria-controls={preview ? undefined : 'v3-context-panel'} aria-label={preview ? shop.name : `${shop.name} · ${state.label} · ${game.prices[shop.id]}코인 · ${owned}주 보유${state.history ? ' · 이전 날 기록 있음' : ''}`}>
        {!preview && <span className="v3-pin-indicator">{['up', 'down', 'steady'].includes(state.kind) ? state.label : <Icon size={17} />}</span>}
        <span className="v3-pin-name"><strong>{shop.name}</strong><small>{['choose', 'predict'].includes(game.stage) ? `${game.prices[shop.id]}코인 / 1주` : shop.shortName}</small></span>
        {owned > 0 ? <span className="v3-pin-foot">내 주식 {owned}주</span> : state.history && ['choose', 'predict'].includes(game.stage) ? <span className="v3-pin-memory"><BookOpen size={10} />다시 만난 가게</span> : null}
        {!preview && <span className="v3-sr-only">{state.label}</span>}
      </Pin>;
    })}
    </div>
    <span className="v3-map-guide"><Search size={14} />{preview ? '모모와 먼저 마을을 만나 볼까?' : legend}</span>
  </section>;
}
