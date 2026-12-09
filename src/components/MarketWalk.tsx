import { publishVillageAlert } from '../villageEvents';
import StoryAlbum from './StoryAlbum';
import { useStoryAlbum } from '../useStoryAlbum';
import StoryRoom from './StoryRoom';
import { useStoryJourney } from '../storyJourney';
import { STORY_CHAPTERS, STORY_TITLE } from '../../shared/story.mjs';
import { CSSProperties, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeftRight, BookOpen, Check, Cloud, Coins, Layers, Newspaper, Search, X, HelpCircle, Volume2, VolumeX, Menu } from 'lucide-react';
import { filterCompanies, SectorFilter, sectors } from '../market';
import { portfolioValue, Prediction, Scenario, SHOPS, ShopId, TownSession } from '../townGame';

export const MARKET_WALK_LOCATIONS: Record<ShopId, { x: number; y: number }> = {
  icecream: { x: 22, y: 46 }, umbrella: { x: 50, y: 39 }, toy: { x: 79, y: 46 },
  bakery: { x: 20, y: 76 }, bicycle: { x: 49, y: 85 }, solar: { x: 81, y: 77 },
};
const OBJECT_NAMES: Record<ShopId, string> = { icecream: '아이스크림', umbrella: '우산', toy: '곰 인형', bakery: '크루아상', bicycle: '자전거', solar: '해' };
type WalkDestination = 'market' | 'news' | 'learn' | 'diary';
interface Props {
  onSignal: () => void;
  state: TownSession; scenario: Scenario; compareIds: ShopId[];
  onNavigate: (view: WalkDestination) => void; onInspect: (id: ShopId) => void;
  onCompare: (id: ShopId) => void; onOpenComparison: () => void; onBoard: (id?: ShopId) => void;
  onFinishChoosing: () => void; onSettle: () => void; onStart: () => void; onTicket: (id: ShopId) => void;
  onHelp: () => void; soundEnabled: boolean; onToggleSound: () => void; saveOk: boolean;
  query: string; sector: SectorFilter; onQuery: (query: string) => void; onSector: (sector: SectorFilter) => void;
  onReadGuide: (text: string) => void; canReadGuide: boolean;
  onPredict: (id: ShopId, value: Prediction) => void;
}
export default function MarketWalk({ onSignal, state, scenario, compareIds, onNavigate, onInspect, onCompare, onOpenComparison, onBoard, onFinishChoosing, onSettle, onStart, onTicket, onHelp, soundEnabled, onToggleSound, saveOk, query, sector, onQuery, onSector, onPredict, onReadGuide, canReadGuide }: Props) {
  const [selectedId, setSelectedId] = useState<ShopId | null>(null), [hint, setHint] = useState('');
  const [phase, setPhase] = useState<'map' | 'entering' | 'inside' | 'leaving'>('map');
  const journey = useStoryJourney();
  const album = useStoryAlbum();
  const [albumOpen, setAlbumOpen] = useState(false);
  const story = STORY_CHAPTERS[journey.chapter];
  const [chapterMenu, setChapterMenu] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (menuOpen && !menuRef.current?.open) menuRef.current?.showModal();
    if (!menuOpen && menuRef.current?.open) menuRef.current.close();
  }, [menuOpen]);
  function menuAction(action: () => void) { setMenuOpen(false); action(); }
  const [camera, setCamera] = useState<CSSProperties>({});
  const viewportRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport) viewport.scrollLeft = Math.max(0, (viewport.scrollWidth - viewport.clientWidth) / 2);
  }, []);
  const artboardRef = useRef<HTMLDivElement>(null), roomHeading = useRef<HTMLHeadingElement>(null);
  const returnButton = useRef<HTMLButtonElement | null>(null);
  const priorStage = useRef(state.stage);
  useEffect(() => {
    const justStarted = priorStage.current === 'onboard' && state.stage === 'choose';
    priorStage.current = state.stage;
    if (!justStarted) { setPhase('map'); setSelectedId(null); setHint(''); }
    setMenuOpen(false);
  }, [state.stage]);
  useEffect(() => {
    if (phase !== 'entering' && phase !== 'leaving') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      if (phase === 'entering') setPhase('inside');
      else { setPhase('map'); setSelectedId(null); }
    }, reduced ? 30 : 900);
    return () => window.clearTimeout(timer);
  }, [phase]);
  useEffect(() => {
    if (phase === 'map') returnButton.current?.focus({ preventScroll: true });
    if (phase === 'inside') roomHeading.current?.focus({ preventScroll: true });
    if (phase !== 'inside') return;
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !(event.target instanceof Element && event.target.closest('dialog[open]'))) setPhase('leaving'); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [phase]);
  function enter(id: ShopId, button: HTMLButtonElement) {
    if (phase !== 'map' || !artboardRef.current) return;
    const location = MARKET_WALK_LOCATIONS[id], rect = artboardRef.current.getBoundingClientRect();
    const viewport = artboardRef.current.parentElement!.getBoundingClientRect();
    const x = rect.width * location.x / 100, y = rect.height * (location.y - 16) / 100;
    setCamera({ '--entry-x': `${x}px`, '--entry-y': `${y}px`, '--entry-dx': `${viewport.left + viewport.width / 2 - rect.left - x}px`, '--entry-dy': `${viewport.top + viewport.height / 2 - rect.top - y}px` } as CSSProperties);
    returnButton.current = button; setSelectedId(id); setHint(''); setPhase('entering'); publishVillageAlert('clue', `visit-${id}`);
  }
  const selected = SHOPS.find(company => company.id === selectedId);
  const filtered = filterCompanies(query, sector);
  const phaseLabel = { onboard: '가게에 들어가서 놀아요', choose: '기업을 살펴보고 투자하기', news: '오늘의 시장 소식', predict: '가게의 변화 살펴보기', result: '시장 결과 살펴보기', dividend: '배당이 도착했어요', reflect: '모모와 생각 나누기', wrap: '세 번의 발견을 마쳤어요' }[state.stage];
  const published = !['onboard', 'choose'].includes(state.stage);
  const day = Math.min(state.round + 1, 3);
  const guide = { onboard: '마을에 낯선 계절이 도착했어. 궁금한 그림에서 첫 단서를 찾아볼까?', choose: '여섯 곳에 같은 이야기의 다른 흔적이 있어. 모모와 함께 이어 봐.', news: '오늘의 소식을 듣고 가게에 어떤 일이 생길지 생각해 봐요.', predict: '소식을 들은 뒤 가게가 어떻게 달라졌는지 보러 가자.', result: '가격이 왜 달라졌는지 한 가게씩 살펴봐요.', dividend: '내가 주식을 가진 가게가 코인을 나눠 줘요.', reflect: '가게에서 해 본 일을 남겨도 좋아. 다음 날 바로 놀러 가도 돼.', wrap: '세 번의 하루를 마쳤어요! 어떤 것을 배웠는지 볼까요?' }[state.stage];
  const next = state.stage === 'onboard' ? { label: '가게 놀이 시작', action: onStart } : state.stage === 'choose' ? { label: '이제 소식 듣기', action: onFinishChoosing } : state.stage === 'news' ? { label: '오늘 소식 듣기', action: () => onNavigate('news') } : state.stage === 'wrap' ? { label: '내 기록 보기', action: () => onNavigate('diary') } : { label: state.stage === 'predict' ? '가게 변화 보러 가기' : state.stage === 'result' ? '결과 보러 가기' : state.stage === 'dividend' ? '나눠 준 코인 받기' : '모모와 이야기하기', action: () => state.stage === 'predict' ? onSettle() : onNavigate('learn') };
  function toggle(id: ShopId) {
    if (!compareIds.includes(id) && compareIds.length === 3) { setHint('비교는 가게 3곳까지 할 수 있어요. 먼저 고른 가게 하나를 빼 주세요.'); return; }
    setHint(''); onCompare(id);
  }
  return <section className="walk-shell walk-calm walk-narrative" style={camera} aria-label="이미지 지도에서 전체 시장 둘러보기" data-phase={phase}>
    <div className="walk-map-layer" {...({ inert: phase !== 'map' ? '' : undefined } as Record<string, string | undefined>)}>
    <h1 className="sr-only" tabIndex={-1}>시장 둘러보기 · 그림 속에서 여섯 기업을 만나 보세요</h1>
    <div className="walk-viewport" ref={viewportRef} role="region" tabIndex={0} aria-label="좌우로 움직이며 둘러보는 시장 지도"><div className="walk-artboard" ref={artboardRef}>
      <img className="walk-background" src={story.image} onError={event => { event.currentTarget.onerror = null; event.currentTarget.src = "/art/momo-object-world.png"; }} alt="커다란 아이스크림·우산·곰 인형·크루아상·자전거·해가 산책길로 이어진 파스텔 세상" draggable={false} />
      <div className="walk-light" aria-hidden="true" />

      {filtered.map(company => { const location = MARKET_WALK_LOCATIONS[company.id]; return <button key={company.id} className={`walk-company walk-company-${company.color} ${selectedId === company.id ? 'is-selected' : ''}`} style={{ '--walk-x': `${location.x}%`, '--walk-y': `${location.y}%` } as CSSProperties} onClick={event => enter(company.id, event.currentTarget)} aria-label={`${OBJECT_NAMES[company.id]} 이야기로 들어가기, ${company.name}, 현재 ${state.prices[company.id]}코인`} aria-pressed={selectedId === company.id} >
        <span className="walk-pin"><span className="walk-pin-dot" /><strong>{OBJECT_NAMES[company.id]}</strong>{journey.visited.includes(`${journey.chapter}:${company.id}`) && <em className="story-pin-read">발견</em>}{compareIds.includes(company.id) && <i aria-label="비교 선택됨"><Check size={12} /></i>}</span>
</button>; })}
    </div></div>
    <div className="walk-top-left"><div className="walk-calm-brand"><Cloud size={22} /><strong>업다운 타운</strong><span>이야기 {journey.chapter + 1}장</span></div></div>
    <div className="walk-top-right"><button className="walk-calm-board" onClick={() => setAlbumOpen(true)} aria-label="이야기 앨범 열기"><BookOpen size={17}/><span>이야기 앨범</span></button><button className="walk-calm-board" onClick={() => onBoard()}><Layers size={17} /><span>내 보드</span></button><button className="walk-calm-menu" onClick={() => setMenuOpen(true)} aria-label="시장 메뉴 열기" aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="walk-menu"><Menu size={21} /><span>더 보기</span></button></div>
    <div className="story-map-chapter"><button aria-expanded={chapterMenu} aria-controls="story-chapters" onClick={() => setChapterMenu(!chapterMenu)}><span>{STORY_TITLE} · {journey.visited.filter(key => key.startsWith(`${journey.chapter}:`)).length}/6곳의 흔적 발견</span><strong>{story.title} ▾</strong></button>{chapterMenu && <div className="story-chapters" id="story-chapters" role="group" aria-label="이야기 장 선택">{STORY_CHAPTERS.map((chapter, index) => <button key={chapter.id} aria-pressed={journey.chapter === index} onClick={() => { journey.setChapter(index); setChapterMenu(false); }}>{index + 1}장 · {chapter.title}</button>)}</div>}{!journey.saveOk && <small className="story-map-note" role="status">이야기 위치를 저장하지 못했어요. 이번 화면에서 계속 볼 수 있어요.</small>}</div>
    {!saveOk && <p className="walk-save-warning" role="status">진행을 저장할 수 없어요. 메뉴에서 저장 안내를 확인해 주세요.</p>}
    {(query || sector !== 'all') && <button className="walk-active-filter" onClick={() => { onQuery(''); onSector('all'); }}><Search size={13} />{filtered.length}개 기업 표시 중<X size={13} /><span>전체 보기</span></button>}
    <button className="child-map-pan" onClick={() => {
      const viewport = viewportRef.current;
      if (!viewport) return;
      const atEnd = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 8;
      viewport.scrollTo({ left: atEnd ? 0 : viewport.scrollLeft + viewport.clientWidth * .85, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }}>다른 가게 보기<ArrowRight size={19} /></button>
    <div className="walk-calm-bottom"><p>{story.subtitle}<small className="story-map-note">궁금한 그림을 눌러 장면을 만나고, 모모와 이야기해 봐.</small></p><button className="walk-next" onClick={() => journey.setChapter((journey.chapter + 1) % STORY_CHAPTERS.length)}><span>{journey.chapter < STORY_CHAPTERS.length - 1 ? "다음 장의 풍경" : "첫 장 다시 보기"}</span><ArrowRight size={17} /></button><button className="child-guide-listen" disabled={!canReadGuide} onClick={() => onReadGuide(`${story.title}. ${story.subtitle}`)}><Volume2 size={18} />이야기 듣기</button></div>
    </div>
    <dialog ref={menuRef} id="walk-menu" className="walk-menu-dialog" aria-labelledby="walk-menu-title" onCancel={event => { event.preventDefault(); setMenuOpen(false); }}>
      <header><div><span>모모와 함께</span><h2 id="walk-menu-title">무엇을 해 볼까요?</h2></div><button aria-label="시장 메뉴 닫기" onClick={() => setMenuOpen(false)}><X size={19} /></button></header>
      <button className="story-market-next" onClick={() => menuAction(next.action)}>주식 놀이 · {next.label}<ArrowRight size={16} /></button><div className="walk-menu-account"><span>{day}일째 / 3일 · {phaseLabel}</span><button onClick={() => menuAction(() => onBoard())}><Coins size={16} />{state.cash} 코인<small>전체 가치 {state.cash + portfolioValue(state.holdings, state.prices)}</small><ArrowRight size={15} /></button></div>
      <details className="walk-search-panel"><summary><Search size={15} />가게 찾기 {query || sector !== 'all' ? `· ${filtered.length}곳` : ''}</summary><label><Search size={15} /><input aria-label="지도에서 기업 검색" placeholder="이름이나 하는 일 검색" value={query} onChange={event => onQuery(event.target.value)} />{query && <button aria-label="지도 검색어 지우기" onClick={() => onQuery('')}><X size={14} /></button>}</label><div role="group" aria-label="지도 업종 필터">{sectors.map(item => <button key={item.id} className={sector === item.id ? 'selected' : ''} aria-pressed={sector === item.id} onClick={() => onSector(item.id)}>{item.label}</button>)}</div><p role="status">{filtered.length ? `${filtered.length}개 상징물을 눌러 살펴보세요.` : '검색 결과가 없어요.'}</p>{(query || sector !== 'all') && <button className="walk-filter-reset" onClick={() => { onQuery(''); onSector('all'); }}>전체 기업 다시 보기</button>}</details>
      <nav aria-label="지도 안의 시장 메뉴" className="walk-menu-links"><button onClick={() => menuAction(onSignal)}><Cloud size={19}/><span>마을 신호등 · 아이패드 연결</span></button><button onClick={() => menuAction(() => onNavigate('market'))}><Search size={19} /><span>{state.stage === 'onboard' ? '처음 시작' : '가게 모아 보기'}</span></button><button onClick={() => menuAction(() => onNavigate('news'))}><Newspaper size={19} /><span>시장 소식</span></button><button onClick={() => menuAction(() => onNavigate('learn'))}><Cloud size={19} /><span>{state.stage === 'dividend' ? '배당 받기' : state.stage === 'reflect' ? '생각 나누기' : '가게 변화 보기'}</span></button><button onClick={() => menuAction(() => onNavigate('diary'))}><BookOpen size={19} /><span>내 기록</span></button><button className="walk-compare-tool" disabled={compareIds.length < 2} onClick={() => menuAction(onOpenComparison)}><ArrowLeftRight size={19} /><span>가게 비교 {compareIds.length}/3</span></button><button onClick={() => menuAction(onHelp)}><HelpCircle size={19} /><span>놀이 방법</span></button></nav>
      <footer><button onClick={onToggleSound} aria-pressed={soundEnabled} aria-label={soundEnabled ? '효과음 끄기' : '효과음 켜기'}>{soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}효과음 {soundEnabled ? '켜짐' : '꺼짐'}</button><small role="status">{saveOk ? '진행은 이 브라우저에 저장돼요' : '저장 공간을 사용할 수 없어요. 이번 화면에서만 진행돼요.'}</small></footer>
    </dialog>
    <div className="walk-entry-flash" aria-hidden="true" />
    <span className="sr-only" role="status">{phase === 'entering' && selected ? `${OBJECT_NAMES[selected.id]} 이야기 속으로 들어가고 있어요` : ''}</span>
    {selected && (phase === 'inside' || phase === 'leaving') && <StoryRoom album={album} onAlbum={() => setAlbumOpen(true)} key={`${journey.chapter}:${selected.id}`} company={selected} chapter={journey.chapter} leaving={phase === 'leaving'} onExit={() => setPhase('leaving')} onBoard={() => onBoard(selected.id)} onInspect={() => onInspect(selected.id)} onFollow={id => { setSelectedId(id); publishVillageAlert('clue', `follow-${id}`); }} onChapter={journey.setChapter} onVisit={journey.visit} />}
    <StoryAlbum open={albumOpen} chapter={journey.chapter} album={album} onClose={() => setAlbumOpen(false)} onExplore={id => { setAlbumOpen(false); setSelectedId(id); setPhase('inside'); publishVillageAlert('clue', `revisit-${id}`); }} />
  </section>;
}
