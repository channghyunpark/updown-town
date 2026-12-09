import { publishVillageAlert } from './villageEvents';
import { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowRight, Check, X, Search, SlidersHorizontal, Store, Newspaper, BookOpen, Cloud, Layers, ArrowLeftRight, Mic, Volume2, RotateCcw, Link2, ChevronRight, Sun, Map } from 'lucide-react';
import { Company, portfolioValue, Scenario, SHOPS, ShopId, Stage, TownSession, townReducer } from './townGame';
import { AiReply, AiRequest, requestAi } from './ai';
import { HardwareInput, hardwareAction } from './hardware';
import { companyHistory, filterCompanies, marketChange, SectorFilter, sectors } from './market';
import { loadSession, saveSession } from './sessionStorage';
import { useVoice } from './useVoice';
import { useGameSound } from './useGameSound';
import RoundReview from './components/RoundReview';
import MarketWalk from './components/MarketWalk';
import MomoJourney from './components/MomoJourney';
import VillageSignalPanel from './components/VillageSignalPanel';
import { ResultActivity } from './components/CompanyLearning';
import scenarioData from '../shared/scenarios.json';
import './market.css';
import './market-walk.css';
import './child-ux.css';
import './journey.css';

const SCENARIOS = scenarioData as Scenario[];
type View = 'market' | 'explore' | 'news' | 'learn' | 'diary';
type Modal = 'detail' | 'compare' | 'board' | 'help' | null;
const makeId = () => `market-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
const sign = (n: number) => `${n > 0 ? '+' : ''}${n}`;
const defaultView = (stage: Stage): View => stage === 'choose' || stage === 'predict' ? 'explore' : stage === 'news' ? 'news' : stage === 'wrap' ? 'diary' : ['predict', 'result', 'dividend', 'reflect'].includes(stage) ? 'learn' : 'market';
function AiBadge({ reply }: { reply: AiReply | null }) { return reply ? <span className="market-ai-badge">{reply.source === 'gemini' ? '✧ Gemini와 함께 만든 이야기' : '준비된 학습 이야기'}</span> : null; }
function CompanyArt({ company }: { company: Company }) {
  return <div className={`company-art art-${company.color}`} aria-hidden="true"><span className="art-orbit" /><div className="toy-building"><span className="toy-roof" /><span className="toy-emblem">{company.emoji}</span><div className="toy-awning" /><div className="toy-windows"><i /><i /><i /></div><span className="toy-base" /></div><span className="art-sparkle">✧</span></div>;
}
function HistoryChart({ state, id }: { state: TownSession; id: ShopId }) {
  const history = companyHistory(state, id), low = Math.min(...history) - 1, high = Math.max(...history) + 1;
  const points = history.map((price, i) => `${history.length === 1 ? 15 : 15 + i / (history.length - 1) * 270},${70 - (price - low) / (high - low) * 50}`).join(' ');
  return <div className="history-chart"><svg viewBox="0 0 300 90" role="img" aria-label={`공개된 주가 기록: ${history.join(' → ')}코인`}><path d="M15 70H285M15 45H285M15 20H285" stroke="#ece6f3" strokeDasharray="4 5" /><polyline points={points} fill="none" stroke="#a38acc" strokeWidth="3" strokeLinejoin="round" />{history.map((price, i) => <circle key={i} cx={history.length === 1 ? 15 : 15 + i / (history.length - 1) * 270} cy={70 - (price - low) / (high - low) * 50} r="4" fill="#aa8bd0" />)}</svg><span>{history.length === 1 ? '시작 가격만 공개됐어요. 결과가 나오면 기록이 쌓여요.' : history.map((p, i) => `${i === 0 ? '시작' : `${i}일차`} ${p}`).join(' · ')}</span></div>;
}
export default function App() {
  const [state, dispatch] = useReducer(townReducer, undefined, loadSession);
  const { stage, cash, holdings, predictions } = state;
  const [signalOpen, setSignalOpen] = useState(false);
  const [storyMode, setStoryMode] = useState(false);
  const [view, setView] = useState<View>('explore');
  const [query, setQuery] = useState(''), [sector, setSector] = useState<SectorFilter>('all');
  const [selectedId, setSelectedId] = useState<ShopId>('icecream'), [compareIds, setCompareIds] = useState<ShopId[]>([]);
  const [modal, setModal] = useState<Modal>(null), [busy, setBusy] = useState('');
  const [news, setNews] = useState<AiReply | null>(null), [question, setQuestion] = useState<AiReply | null>(null), [feedback, setFeedback] = useState<AiReply | null>(null);
  const [reflection, setReflection] = useState(''), [nextPlan, setNextPlan] = useState(''), [retry, setRetry] = useState(0);
  const [saveOk, setSaveOk] = useState(true), [configured, setConfigured] = useState<boolean | null>(null);
  const [sessionId, setSessionId] = useState(makeId), [hardwareNotice, setHardwareNotice] = useState('화면 시뮬레이터로 시험할 수 있어요.');
  const signalStage = useRef(stage);
  useEffect(() => {
    const previous = signalStage.current; signalStage.current = stage;
    if (stage === 'news' && previous !== 'news') publishVillageAlert('news', `market-${sessionId.slice(0,20)}-${state.round}`);
  }, [stage, sessionId, state.round]);
  const [pending, setPending] = useState<{ shopId: ShopId; action: 'buy' | 'sell'; price: number; balance: number; version: number } | null>(null);
  const [tradeNotice, setTradeNotice] = useState(''), [compareNotice, setCompareNotice] = useState(''), [resetConfirm, setResetConfirm] = useState(false);
  const panel = useRef<HTMLDialogElement>(null), previousStage = useRef(stage);
  const dialog = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null), liveState = useRef(state), liveSession = useRef(sessionId), seen = useRef(new Set<string>()), version = useRef(0);
  liveState.current = state; liveSession.current = sessionId;
  const voice = useVoice(`${stage}:${view}`), sound = useGameSound(), lastSound = useRef({ stage, cash });
  const scenario = SCENARIOS[Math.min(state.round, SCENARIOS.length - 1)], record = state.records[state.records.length - 1];
  const selected = SHOPS.find(company => company.id === selectedId)!;
  const filtered = filterCompanies(query, sector), occupied = state.boardSlots.filter(Boolean).length;
  const totalAssets = cash + portfolioValue(holdings, state.prices), day = Math.min(state.round + 1, 3);
  useEffect(() => { setSaveOk(saveSession(state)); }, [state]);
  useEffect(() => {
    if (previousStage.current === stage) return;
    previousStage.current = stage;
    setView(storyMode ? defaultView(stage) : 'explore'); setModal(null); setPending(null); setTradeNotice('');
  }, [stage]);
  useEffect(() => {
    if (view !== 'explore' && !panel.current?.open) panel.current?.showModal();
    if (view === 'explore' && panel.current?.open) panel.current.close();
    if (panel.current?.open) panel.current.scrollTop = 0;
  }, [view, stage]);
  useEffect(() => { title.current?.focus(); }, [view, stage]);
  useEffect(() => {
    if (modal && !dialog.current?.open) dialog.current?.showModal();
    if (!modal && dialog.current?.open) dialog.current.close();
  }, [modal]);
  useEffect(() => {
    const previous = lastSound.current;
    if (previous.cash !== cash) sound.play(stage === 'reflect' ? 'dividend' : 'trade');
    else if (previous.stage !== stage) sound.play('step');
    lastSound.current = { stage, cash };
  }, [stage, cash, sound.play]);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/ai/status', { signal: controller.signal }).then(r => r.ok ? r.json() : null).then(data => setConfigured(data ? data.configured === true : null)).catch(() => {});
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (stage !== 'news' && stage !== 'reflect') return;
    const controller = new AbortController(), task = stage === 'news' ? 'news' : 'question';
    setBusy(task);
    if (task === 'news') setNews(null); else { setQuestion(null); setFeedback(null); setReflection(''); setNextPlan(''); }
    if (task === 'question' && record?.mode === 'observe') {
      setQuestion({ source: 'template', question: '오늘 가게에서 해 본 일을 남겨도 좋아. 바로 다음 날로 놀러 가도 돼.' });
      setBusy('');
      return () => controller.abort();
    }
    requestAi({ task, round: state.round, level: state.level, ...(task === 'question' ? { predictions: state.predictions } : {}) }, controller.signal).then(reply => {
      if (controller.signal.aborted) return;
      if (task === 'news') setNews(reply); else setQuestion(reply);
      setBusy('');
    }).catch(() => {});
    return () => controller.abort();
  }, [stage, state.round, retry]);
  useEffect(() => {
    const listener = (e: Event) => {
      const input = (e as CustomEvent<unknown>).detail, action = hardwareAction(input, liveSession.current, liveState.current);
      if (!action) { setHardwareNotice('단계·세션·입력 형식을 확인해 주세요.'); return; }
      const id = (input as HardwareInput).id;
      if (seen.current.has(id)) { setHardwareNotice('같은 입력은 한 번만 처리해요.'); return; }
      if (seen.current.size >= 2000) { setHardwareNotice('입력 한도에 도달했어요. 새 체험을 시작해 주세요.'); return; }
      seen.current.add(id); dispatch(action); setHardwareNotice(`처리한 입력: ${(input as HardwareInput).type}`);
    };
    window.addEventListener('town:input', listener);
    return () => window.removeEventListener('town:input', listener);
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('town:output', { detail: { type: 'state', sessionId, round: state.round, stage, cash, holdings, prices: state.prices, boardSlots: state.boardSlots, transactionVersion: state.transactions.length } }));
    if (stage === 'dividend' && record) window.dispatchEvent(new CustomEvent('town:output', { detail: { type: 'dividend', id: `${sessionId}:dividend:${state.round}`, sessionId, round: state.round, coins: record.dividends } }));
  }, [state, sessionId]);
  useEffect(() => {
    if (stage === 'result' && record) window.dispatchEvent(new CustomEvent('town:output', { detail: { type: 'prices', id: `${sessionId}:prices:${state.round}`, sessionId, round: state.round, before: record.before, after: record.after } }));
  }, [stage, state.round, sessionId]);
  useEffect(() => {
    const text = stage === 'news' && news ? `${news.title}. ${news.body}. ${news.question}` : stage === 'reflect' && question ? question.question : null;
    if (text) window.dispatchEvent(new CustomEvent('town:output', { detail: { type: 'speak', id: `${sessionId}:speak:${stage}:${state.round}`, sessionId, round: state.round, text } }));
  }, [stage, state.round, sessionId, news, question]);
  useEffect(() => () => { version.current++; }, []);
  function closeModal() { setModal(null); setPending(null); setTradeNotice(''); setResetConfirm(false); }
  function navigate(next: View) { setView(next); closeModal(); }
  function inspect(id: ShopId) { setSelectedId(id); setModal('detail'); }
  function openBoard(id?: ShopId) { if (id) setSelectedId(id); setPending(null); setTradeNotice(''); setModal('board'); }
  function openTicket(id: ShopId) {
    if (stage === 'onboard') { dispatch({ type: 'START', level: 'beginner' }); return; }
    openBoard(id);
    if (stage === 'choose') prepareTrade('buy', id);
  }
  function toggleCompare(id: ShopId) {
    setCompareNotice('');
    if (compareIds.includes(id)) setCompareIds(ids => ids.filter(item => item !== id));
    else if (compareIds.length < 3) setCompareIds(ids => [...ids, id]);
    else setCompareNotice('비교는 가게 3곳까지 할 수 있어요. 먼저 고른 가게 하나를 빼 주세요.');
  }
  async function manualAi(input: AiRequest, apply: (reply: AiReply) => void) {
    const current = ++version.current; setBusy(input.task);
    const reply = await requestAi(input);
    if (current !== version.current) return;
    setBusy(''); apply(reply);
  }
  function prepareTrade(action: 'buy' | 'sell', targetId: ShopId = selectedId) {
    setTradeNotice('');
    if (stage !== 'choose') { setTradeNotice('가게를 고르는 시간에 주식을 사고팔 수 있어요.'); return; }
    if (action === 'buy' && cash < state.prices[targetId]) { setTradeNotice('코인이 모자라요. 다른 가게를 고르거나, 가진 주식을 팔아 보세요.'); return; }
    if (action === 'sell' && !holdings[targetId]) { setTradeNotice('판매할 주식이 없어요.'); return; }
    if (action === 'buy' && !holdings[targetId] && occupied === 4) { setTradeNotice('가게 4곳을 모두 담았어요. 한 가게의 주식을 전부 팔면 새 가게를 담을 수 있어요.'); return; }
    setPending({ shopId: targetId, action, price: state.prices[targetId], balance: cash, version: state.transactions.length });
  }
  function confirmTrade() {
    if (!pending) return;
    if (stage !== 'choose' || pending.version !== state.transactions.length || pending.balance !== cash || pending.price !== state.prices[pending.shopId]) { setPending(null); setTradeNotice('코인이나 가격이 바뀌었어요. 다시 눌러서 확인해 주세요.'); return; }
    dispatch({ type: 'TRADE', shopId: pending.shopId, action: pending.action, source: 'screen', expectedVersion: pending.version });
    setPending(null);
  }
  function finishReflection() { dispatch({ type: 'FINISH_REFLECTION', answer: reflection, nextPlan, level: feedback?.level || state.level, totalRounds: 3 }); setFeedback(null); setNews(null); setQuestion(null); setReflection(''); setNextPlan(''); }
  function restart() {
    version.current++; seen.current.clear(); setSessionId(makeId()); setNews(null); setQuestion(null); setFeedback(null); setBusy(''); setReflection(''); setNextPlan(''); setCompareIds([]); setQuery(''); setSector('all'); setView('explore'); closeModal(); dispatch({ type: 'RESET' });
  }
  function simulate(type: HardwareInput['type'], extra: Partial<HardwareInput> = {}) { window.dispatchEvent(new CustomEvent('town:input', { detail: { ...extra, id: makeId(), sessionId, round: state.round, type } })); }
  const navItems = [{ id: 'market' as View, title: '전체 시장', en: 'Market', icon: Store }, { id: 'explore' as View, title: '시장 둘러보기', en: 'Market Walk', icon: Map }, { id: 'news' as View, title: '시장 소식', en: 'Town News', icon: Newspaper }, { id: 'learn' as View, title: '가게의 변화', en: 'Learn with Momo', icon: Cloud }, { id: 'diary' as View, title: '나의 배움 기록', en: 'Learning Diary', icon: BookOpen }];
  const phaseLabels: Record<Stage, string> = { onboard: '처음 만나는 시장', choose: '탐색하고 선택하기', news: '시장의 소식 듣기', predict: '가게에 생긴 변화 보기', result: '시장 전체 변화 보기', dividend: '내 보드의 배당 확인', reflect: '나의 생각 돌아보기', wrap: '세 번의 하루를 마쳤어요' };
  return <div className="market-app is-exploring map-hub">
    <main className="map-hub-main">
      {storyMode ? <><button className="journey-return" onClick={() => setStoryMode(false)}>← 투자 마을로 돌아가기</button><MarketWalk onSignal={() => setSignalOpen(true)} state={state} scenario={scenario} compareIds={compareIds} onNavigate={navigate} onInspect={inspect} onCompare={toggleCompare} onOpenComparison={() => setModal('compare')} onBoard={openBoard} onFinishChoosing={() => dispatch({ type: 'HOLD' })} onSettle={() => dispatch({ type: 'OBSERVE_MARKET', scenario })} onStart={() => dispatch({ type: 'START', level: 'beginner' })} onTicket={openTicket} onHelp={() => setModal('help')} soundEnabled={sound.enabled} onToggleSound={sound.toggle} saveOk={saveOk} onReadGuide={voice.read} canReadGuide={voice.canSpeak} query={query} sector={sector} onQuery={setQuery} onSector={setSector} onPredict={(shopId, value) => dispatch({ type: 'PREDICT', shopId, value })} /></> : <MomoJourney state={state} dispatch={dispatch} scenario={scenario} onStory={() => setStoryMode(true)} onHelp={() => setModal('help')} onSignal={() => setSignalOpen(true)} onInspect={inspect} onDiary={() => navigate('diary')} saveOk={saveOk} onRead={voice.read} canRead={voice.canSpeak} soundEnabled={sound.enabled} onSound={sound.toggle} />}
    </main>
    <dialog ref={panel} className={`market-dialog map-hub-panel hub-panel-${view}`} aria-label={navItems.find(item => item.id === view)?.title || '시장 활동'} onCancel={event => { event.preventDefault(); navigate('explore'); }}>
      <div className="hub-panel-toolbar"><button className="hub-return" onClick={() => navigate('explore')}><Map size={17} />지도로 돌아가기</button><span>{day}일째 / 3일 · {phaseLabels[stage]}</span><button className="hub-panel-close" aria-label="활동 닫고 지도로 돌아가기" onClick={() => navigate('explore')}><X size={20} /></button></div>
      <div className="hub-panel-content" key={view}>
    {view === 'market' && <>
      <div className="page-heading"><span className="market-eyebrow">EXPLORE UP DOWN TOWN</span><h1 ref={title} tabIndex={-1}>{stage === 'onboard' ? '모모와 시장 여행을 시작해요.' : '어떤 가게가 궁금해요?'}</h1><p>상징물에 담긴 기업을 찾아보고, 비교하고, 나의 선택을 만들어 봐요.</p></div>
      {stage === 'onboard' && <section className="market-welcome"><div><h2>물건을 움직이면<br />가게가 살아나요.</h2><p>자전거를 보내고, 빵을 굽고, 손님을 만나 봐요.<br />내 보드에는 놀이에 쓸 100코인이 있어요.</p></div><div className="welcome-right"><button className="market-primary" onClick={() => dispatch({ type: 'START', level: 'beginner' })}>가게 놀이 시작 <ArrowRight size={18} /></button><small>실제 돈을 쓰지 않는 가게와 주식 놀이예요.</small></div></section>}
      {stage === 'choose' && <div className="market-action-strip"><span><Layers size={20} /><span><strong>마음에 드는 기업은 내 보드에서 투자해요.</strong><small>보드에는 최대 4개 기업을 담을 수 있어요. 기다리는 선택도 좋아요.</small></span></span><button className="market-primary" onClick={() => dispatch({ type: 'HOLD' })}>선택 마치고 뉴스 보기 <ArrowRight size={17} /></button></div>}
      {stage !== 'choose' && stage !== 'onboard' && <div className="market-action-strip"><span><Cloud size={22} /><span><strong>{phaseLabels[stage]}</strong><small>{stage === 'wrap' ? '기록에서 발견을 돌아보고, 새로운 선택으로 다시 시작할 수 있어요.' : '지금은 탐색할 수 있어요. 거래는 다음 투자 선택 시간에 이어가요.'}</small></span></span><button className="market-secondary" onClick={() => navigate(defaultView(stage) === 'market' ? 'learn' : defaultView(stage))}>{stage === 'wrap' ? '배움 기록 돌아보기' : '현재 이야기 이어가기'} <ArrowRight size={16} /></button></div>}
      {state.round > 0 && state.records[state.round - 1]?.nextPlan && <div className="previous-thought"><BookOpen size={17} /><span>지난번 나의 다음 선택 <strong>{state.records[state.round - 1].nextPlan}</strong></span></div>}
      {stage !== 'onboard' && <section className="company-directory" aria-label="전체 기업 탐색"><div className="section-title"><div><span className="market-eyebrow">MEET THE COMPANIES</span><h2>가게들을 만나 봐요 <small>{filtered.length}</small></h2></div><button className="market-map-entry" onClick={() => navigate('explore')}><Map size={16} />지도로 둘러보기 <ArrowRight size={14} /></button><label className="market-search"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="기업 이름이나 하는 일 검색" aria-label="기업 검색" />{query && <button onClick={() => setQuery('')} aria-label="검색어 지우기"><X size={14} /></button>}</label></div><div className="filter-line"><div className="market-filters" role="group" aria-label="업종 필터">{sectors.map(item => <button key={item.id} className={sector === item.id ? 'active' : ''} aria-pressed={sector === item.id} onClick={() => setSector(item.id)}>{item.label}</button>)}</div><span><SlidersHorizontal size={13} />기업 2~3곳을 골라 비교해 보세요</span></div><div className="market-company-grid">{filtered.map(company => { const change = marketChange(state, company.id); return <article className={`market-company-card company-${company.color}`} key={company.id}><button className="company-open" onClick={() => inspect(company.id)} aria-label={`${company.name} 기업 알아보기`}><div className="company-visual"><span className="sector-badge">{company.sectorLabel}</span><CompanyArt company={company} />{holdings[company.id] > 0 && <span className="on-board-tag"><Layers size={11} />내 보드</span>}</div><div className="company-card-copy"><span className="company-nickname">{company.shortName}</span><h3>{company.name}<ChevronRight size={16} /></h3><p>{company.description}</p><div className="company-price"><span><b>{state.prices[company.id]}</b><small> 코인 / 1주</small></span><span className={change === null ? 'price-new' : change >= 0 ? 'price-up' : 'price-down'}>{change === null ? '시작 가격' : `${sign(change)}%`}<small>{change !== null ? '최근 공개 결과' : '변화 전'}</small></span></div></div></button><button className={`compare-toggle ${compareIds.includes(company.id) ? 'selected' : ''}`} aria-pressed={compareIds.includes(company.id)} aria-label={`${company.name} 비교 ${compareIds.includes(company.id) ? '해제' : '선택'}`} onClick={() => toggleCompare(company.id)}><span>{compareIds.includes(company.id) && <Check size={12} />}</span>비교에 담기<ArrowLeftRight size={13} /></button></article>; })}</div>{!filtered.length && <div className="market-empty"><Search size={30} /><h3>아직 찾는 기업이 없어요</h3><p>다른 이름이나 업종으로 살펴볼까요?</p><button className="market-secondary" onClick={() => { setQuery(''); setSector('all'); }}>전체 기업 보기</button></div>}</section>}
    </>}
    {view === 'news' && <><div className="page-heading"><span className="market-eyebrow">TOWN NEWSROOM</span><h1 ref={title} tabIndex={-1}>오늘은 무슨 일이 생겼을까?</h1><p>소식을 듣고, 가게에 어떤 일이 생길지 생각해 봐요.</p></div>{stage === 'news' ? <section className="market-news-sheet"><div className={`news-cover cover-${scenario.id}`}><span>제 {day}호 · UP DOWN TOWN POST</span><b>{scenario.emoji}</b><small>도시 전체의 오늘 이야기</small></div><div className="news-sheet-copy"><span className="market-eyebrow">TODAY'S NEWS</span><h2>{news?.title || '모모가 새 소식을 준비하고 있어요…'}</h2><p>{news?.body}</p><AiBadge reply={news} /><div className="market-inline"><button className="market-secondary" disabled={!news || Boolean(busy) || !voice.canSpeak} onClick={() => voice.read(`${news?.title}. ${news?.body}`)}><Volume2 size={16} />{voice.speaking ? '읽기 멈추기' : '소식 듣기'}</button>{news?.source === 'template' && <button className="market-text-button" disabled={Boolean(busy)} onClick={() => setRetry(n => n + 1)}>다시 불러오기</button>}<button className="market-primary" disabled={!news || Boolean(busy)} onClick={() => dispatch({ type: 'OBSERVE_MARKET', scenario })}>가게 변화 보러 가기 <ArrowRight size={17} /></button></div></div></section> : <section className="market-locked"><Newspaper size={35} /><h2>{stage === 'choose' || stage === 'onboard' ? '투자 선택을 마치면 새 소식이 도착해요' : '오늘 들은 소식이에요'}</h2><p>{stage === 'choose' || stage === 'onboard' ? '아직 듣지 않은 미래의 사건은 공개하지 않아요. 먼저 기업을 둘러보세요.' : scenario.news}</p><button className="market-secondary" onClick={() => navigate(stage === 'choose' ? 'explore' : stage === 'onboard' ? 'market' : 'learn')}>{stage === 'choose' || stage === 'onboard' ? '전체 시장 둘러보기' : '가게의 변화 이어가기'}<ArrowRight size={16} /></button></section>}<div className="news-archive"><h2>우리가 함께 읽은 소식</h2>{state.records.length ? state.records.map(item => <article key={item.round}><span>{SCENARIOS[item.round].emoji}</span><div><small>DAY {item.round + 1}</small><h3>{SCENARIOS[item.round].title}</h3><p>{SCENARIOS[item.round].news}</p></div></article>) : <p>첫 소식을 읽고 결과를 확인하면 여기에 쌓여요.</p>}</div></>}
    {view === 'learn' && <><div className="page-heading"><span className="market-eyebrow">WONDER, NOTICE, GROW</span><h1 ref={title} tabIndex={-1}>{stage === 'reflect' ? '모모에게 내 생각을 들려줘요.' : stage === 'result' ? '가게 가격이 어떻게 달라졌을까?' : stage === 'dividend' ? '가게가 코인을 나눠 줘요.' : '가게에서 생긴 일'}</h1><p>소식을 듣고 가게에 생긴 변화를 구경해요.</p></div>
      {stage === 'predict' && <section className="market-locked"><h2>들었던 소식이 가게에 찾아왔어요.</h2><p>{scenario.news}</p><button className="market-primary" onClick={() => dispatch({ type: 'OBSERVE_MARKET', scenario })}>가게 변화 보러 가기 <ArrowRight size={18} /></button></section>}
      {stage === 'result' && record && <><div className="market-result-banner"><Sun size={25} /><span><strong>{scenario.title}</strong><small>{SHOPS.length}개 기업에 생긴 변화를 함께 살펴봐요.</small></span></div><ResultActivity key={state.round} record={record} scenario={scenario} /><details className="board-impact"><summary><Layers size={18} />이 변화가 내 보드에는 어떤 영향을 줬을까?</summary><div><span>가진 주식의 가격이 달라진 만큼 <b>{sign(portfolioValue(record.holdings, record.after) - portfolioValue(record.holdings, record.before))} 코인</b></span><span>가게가 나눠 줄 코인 <b>{record.dividends} 코인</b></span><p>주식 가격이 올라도 내 코인이 바로 늘지는 않아요. 주식을 팔아야 코인으로 바뀌어요.</p></div></details><div className="learning-next"><p>실제 가격에는 여러 이유가 작용해요. 이 시장은 정해진 학습 규칙을 사용해요.</p><button className="market-primary" onClick={() => dispatch({ type: 'RESULT_NEXT' })}>{record.dividends > 0 ? '나눠 준 코인 받기' : '모모와 이야기하기'}<ArrowRight size={17} /></button></div></>}
      {stage === 'dividend' && record && <section className="market-dividend"><span>🪙</span><h2>가게가 번 코인을 나눠 줘요!</h2><p>내가 주식을 가진 가게가 번 코인을 나눠 주는 것을 ‘배당’이라고 해요.</p><div>{SHOPS.filter(company => record.holdings[company.id] * scenario.dividends[company.id] > 0).map(company => <p key={company.id}><span>{company.emoji} {company.name}<small>{record.holdings[company.id]}주 × {scenario.dividends[company.id]}코인</small></span><b>+{record.holdings[company.id] * scenario.dividends[company.id]}</b></p>)}</div><strong>+{record.dividends}<small> 코인</small></strong><button className="market-primary" onClick={() => dispatch({ type: 'CLAIM_DIVIDEND' })}>나눠 준 코인 받기 <Check size={17} /></button><small>누르면 내 코인에 더해져요. 한 번만 받을 수 있어요.</small></section>}
      {stage === 'reflect' && <div className="market-reflection-layout"><section className="market-reflection"><div className="reflection-momo"><img src="/art/momo-cloud.png" alt="생각을 들어주는 모모" /><span>모모의 작은 질문</span></div><h2>{question?.question || '네 생각이 궁금해. 잠깐만 기다려 줘…'}</h2><AiBadge reply={question} /><div className="market-inline"><button className="market-secondary" disabled={!question || Boolean(busy) || !voice.canSpeak} onClick={() => voice.read(question?.question || '')}><Volume2 size={16} />{voice.speaking ? '읽기 멈추기' : '질문 듣기'}</button><button className="market-secondary" disabled={!voice.canListen || Boolean(busy) || Boolean(feedback) || !question} onClick={() => voice.listen(setReflection)}><Mic size={16} />{voice.listening ? '듣기 멈추기' : '말로 답하기'}</button></div><label htmlFor="market-reflection">남기고 싶은 놀이 이야기</label><textarea id="market-reflection" value={reflection} maxLength={300} disabled={!question || Boolean(feedback) || Boolean(busy)} onChange={e => setReflection(e.target.value)} placeholder="예: 비 오는 날에는 자전거를 고쳐 줬어." /><small className="reflection-count">{reflection.length} / 300</small>{voice.error && <p role="status">{voice.error}</p>}<p className="market-fine-print">{voice.canListen ? '음성은 브라우저의 인식 서비스를 사용해요. 인식된 글을 확인한 다음 보내 주세요.' : '이 브라우저에서는 글로 답할 수 있어요.'}</p>{feedback ? <div className="market-feedback"><strong>네 생각을 듣고</strong><p>{feedback.feedback}</p><strong>오늘 배운 말</strong><p>{feedback.concept}</p><button className="market-text-button" disabled={!voice.canSpeak} onClick={() => voice.read(`${feedback.feedback}. ${feedback.concept}`)}><Volume2 size={14} />피드백 듣기</button><AiBadge reply={feedback} /></div> : <button className="market-primary" disabled={!reflection.trim() || Boolean(busy) || voice.listening || !question} onClick={() => manualAi({ task: 'reflect', round: state.round, level: state.level, predictions, answer: reflection }, setFeedback)}>{busy === 'reflect' ? '네 생각을 읽고 있어요…' : '모모에게 생각 들려주기'}<ArrowRight size={17} /></button>}<label htmlFor="market-next-plan">다음에는 무엇이 궁금해요? <small>선택</small></label><textarea id="market-next-plan" disabled={!question || busy === 'question'} value={nextPlan} maxLength={180} onChange={e => setNextPlan(e.target.value)} placeholder="다음 선택을 위한 메모. 이 메모는 Gemini에 보내지 않아요." /><button className="market-secondary continue-reflection" disabled={Boolean(busy) || voice.listening} onClick={finishReflection}>{state.round < 2 ? reflection.trim() || nextPlan.trim() ? '생각 남기고 다음 하루로' : '이번에는 건너뛰고 다음 하루로' : '세 번의 발견 마무리하기'}<ArrowRight size={17} /></button></section><aside className="reflection-reference"><span className="market-eyebrow">LOOK BACK AT THE MARKET</span><h2>우리가 관찰한 변화</h2><p>보드에 담은 기업과 전체 시장을 함께 비교해 보세요.</p>{record && <RoundReview record={record} scenario={scenario} />}</aside></div>}
      {!['predict', 'result', 'dividend', 'reflect'].includes(stage) && <section className="market-locked"><Cloud size={38} /><h2>{stage === 'wrap' ? '세 번의 하루를 함께 보냈어요' : '소식을 들으면 생각의 시간이 시작돼요'}</h2><p>{stage === 'wrap' ? '기록에서 나의 선택과 발견을 돌아보세요.' : '기업을 먼저 둘러보고 새 소식을 기다려 주세요.'}</p><button className="market-primary" onClick={() => navigate(stage === 'wrap' ? 'diary' : stage === 'onboard' ? 'market' : 'explore')}>{stage === 'wrap' ? '배움 기록 보기' : '기업 둘러보기'}<ArrowRight size={17} /></button></section>}
    </>}
    {view === 'diary' && <><div className="page-heading"><span className="market-eyebrow">MY LEARNING DIARY</span><h1 ref={title} tabIndex={-1}>내가 고른 것과 배운 것</h1><p>놀면서 발견한 것을 모아 뒀어요.</p></div>{stage === 'wrap' && <section className="market-wrap"><img src="/art/momo-cloud.png" alt="함께한 배움을 축하하는 모모" /><div><span className="market-eyebrow">THREE LITTLE DAYS, MANY DISCOVERIES</span><h2>세 번의 하루, 넓어진 생각.</h2><p>수익의 크기보다 소식과 기업을 연결해 본 경험이 중요해요.</p><button className="market-secondary" onClick={() => { setModal('help'); setResetConfirm(true); }}><RotateCcw size={15} />새로운 선택으로 시작하기</button></div></section>}{state.records.length ? <div className="market-diary">{state.records.map(item => <article key={item.round}><div className="diary-day"><span>하루</span><b>0{item.round + 1}</b><span>{SCENARIOS[item.round].emoji}</span></div><div><h2>{SCENARIOS[item.round].title}</h2><p>{SCENARIOS[item.round].news}</p><div className="diary-changes">{SHOPS.map(company => <span key={company.id}>{company.emoji} {company.name}<b className={item.after[company.id] > item.before[company.id] ? 'price-up' : 'price-down'}>{item.before[company.id]} → {item.after[company.id]}</b></span>)}</div><strong>나의 발견</strong><p className="diary-answer">{item.answer || (item.round === state.round && stage !== 'wrap' ? '이번 하루를 돌아본 뒤 생각을 남길 수 있어요.' : '이번 생각은 마음속에 남겨 두었어요.')}</p>{item.nextPlan && <><strong>다음에 살펴볼 것</strong><p>{item.nextPlan}</p></>}</div></article>)}</div> : <section className="market-locked"><BookOpen size={38} /><h2>아직 첫 장을 쓰고 있어요</h2><p>시장의 소식과 결과를 살펴보면 나의 기록이 쌓여요.</p><button className="market-secondary" onClick={() => navigate('explore')}>시장 둘러보기 <ArrowRight size={16} /></button></section>}</>}
    {compareIds.length > 0 && view === 'market' && <div className="market-compare-shelf"><span><ArrowLeftRight size={19} /><b>{compareIds.length}개</b> 기업을 골랐어요</span><div>{compareIds.map(id => <button key={id} onClick={() => toggleCompare(id)} aria-label={`${SHOPS.find(c => c.id === id)!.name} 비교에서 빼기`}>{SHOPS.find(c => c.id === id)!.emoji}<X size={12} /></button>)}</div><button className="market-primary" disabled={compareIds.length < 2} onClick={() => setModal('compare')}>나란히 비교하기 <ArrowRight size={16} /></button><button className="market-icon-button" aria-label="비교 선택 모두 지우기" onClick={() => { setCompareIds([]); setCompareNotice(''); }}><X size={17} /></button></div>}
    <p className="hub-notice" role="status">{view === 'market' ? compareNotice : ''}</p></div>
    </dialog>
    <dialog ref={dialog} className={`market-dialog dialog-${modal || 'closed'}`} onCancel={() => closeModal()} onClose={() => { setModal(null); setPending(null); }}><button className="dialog-close" aria-label="창 닫기" onClick={closeModal}><X size={20} /></button>
      {modal === 'detail' && <><div className="company-detail-top"><CompanyArt company={selected} /><div><span className="market-eyebrow">{selected.sectorLabel} · COMPANY STORY</span><h2>{selected.name}</h2><p>{selected.shortName}</p><strong>{state.prices[selectedId]}<small> 코인 / 1주</small></strong></div></div><div className="company-detail-body"><section><h3>무엇을 하는 기업일까요?</h3><p>{selected.business}</p><h3>이런 변화를 살펴봐요</h3><div className="driver-tags">{selected.drivers.map(driver => <span key={driver}>{driver}</span>)}</div><h3>한 번 더 생각해 볼 점</h3><p>{selected.watch}</p></section><section><h3>지금까지 공개된 주가</h3><HistoryChart state={state} id={selectedId} /><p className="market-fine-print">정해진 학습 규칙에 따른 가상 가격이에요. 다음 결과를 보장하지 않아요.</p><div className="detail-board-reminder"><Layers size={19} /><span>투자는 내 보드에서 확인해요.<small>시장은 모든 기업을 살펴보는 곳이에요.</small></span></div><button className="market-primary" disabled={stage !== 'choose'} onClick={() => openBoard(selectedId)}>내 보드에서 투자하기 <ArrowRight size={17} /></button>{stage !== 'choose' && <p className="market-fine-print">{stage === 'onboard' ? '가게 놀이를 시작하면 주식을 살 수 있어요.' : '다음 투자 선택 시간에 거래할 수 있어요.'}</p>}</section></div></>}
      {modal === 'compare' && <><span className="market-eyebrow">SIDE BY SIDE</span><h2>가게들을 나란히 살펴봐요.</h2><p>무엇을 팔고, 어떤 일이 생기면 달라지는지 비교해 봐요.</p><div className="hub-compare-selection">{compareIds.map(id => <button key={id} onClick={() => toggleCompare(id)} aria-label={`${SHOPS.find(c => c.id === id)!.name} 비교에서 빼기`}>{SHOPS.find(c => c.id === id)!.emoji} {SHOPS.find(c => c.id === id)!.name}<X size={14} /></button>)}<button onClick={() => { closeModal(); navigate('market'); }}>기업 더 고르기</button></div><div className="comparison-scroll"><table className="comparison-table"><caption className="sr-only">선택한 기업의 가격, 업종과 영향을 주는 요인 비교</caption><thead><tr><th>무엇이 다를까요?</th>{compareIds.map(id => { const company = SHOPS.find(c => c.id === id)!; return <th key={id}><span>{company.emoji}</span>{company.name}</th>; })}</tr></thead><tbody>{[['업종', (c: Company) => c.sectorLabel], ['현재 주가', (c: Company) => `${state.prices[c.id]}코인`], ['어떤 일을 할까?', (c: Company) => c.business], ['영향을 주는 것', (c: Company) => c.drivers.join(' · ')], ['생각해 볼 점', (c: Company) => c.watch]].map(([label, render]) => <tr key={String(label)}><th scope="row">{String(label)}</th>{compareIds.map(id => <td key={id}>{(render as (c: Company) => string)(SHOPS.find(c => c.id === id)!)}</td>)}</tr>)}</tbody></table></div><p className="market-fine-print">비교 결과는 투자 추천이나 순위가 아니에요. 나의 선택에 필요한 단서를 찾는 활동이에요.</p></>}
      {modal === 'board' && <><span className="market-eyebrow">MY ACCOUNT · BOARD SIMULATOR</span><h2>{pending ? '이대로 할까요?' : '내가 가진 주식과 코인'}</h2><p>주식 1주는 기업의 작은 한 조각이에요. 코인으로 주식을 사고팔 수 있어요.</p>{pending ? <div className="trade-confirmation"><span className="trade-confirm-emoji">{SHOPS.find(c => c.id === pending.shopId)!.emoji}</span><h3>{SHOPS.find(c => c.id === pending.shopId)!.name} 1주 {pending.action === 'buy' ? '구매' : '판매'}</h3><dl><div><dt>한 주의 가격</dt><dd>{pending.price}코인</dd></div><div><dt>사고판 뒤 남는 코인</dt><dd>{pending.balance + (pending.action === 'buy' ? -pending.price : pending.price)}코인</dd></div></dl><div className="market-inline"><button className="market-secondary" onClick={() => setPending(null)}>다시 고르기</button><button className="market-primary" onClick={confirmTrade}>{pending.action === 'buy' ? '이대로 살게요' : '이대로 팔게요'}<Check size={17} /></button></div></div> : <><div className="board-account-values"><span>쓸 수 있는 코인<strong>{cash}<small> 코인</small></strong></span><span>코인과 주식을 합치면<strong>{totalAssets}<small> 코인</small></strong></span><span>가게를 담은 자리<strong>{occupied}<small> / 4</small></strong></span></div><div className="board-slot-grid">{state.boardSlots.map((id, index) => { const company = SHOPS.find(c => c.id === id); return <button key={index} className={`board-slot ${id === selectedId ? 'selected' : ''} ${company ? `slot-${company.color}` : 'empty-slot'}`} onClick={() => company && setSelectedId(company.id)} disabled={!company}><small>{index + 1}번 자리</small><span>{company?.emoji || '＋'}</span><strong>{company?.name || '비어 있는 자리'}</strong>{company && <small>{holdings[company.id]}주 · {holdings[company.id] * state.prices[company.id]}코인</small>}</button>; })}</div><div className="board-trade-box">{stage === 'onboard' && <div className="child-start-reminder"><p>가게 놀이를 시작하면 주식을 살 수 있어요.</p><button className="market-primary" onClick={() => { closeModal(); dispatch({ type: 'START', level: 'beginner' }); }}>가게 놀이 시작 <ArrowRight size={18} /></button></div>}<label htmlFor="board-company">어느 가게의 주식을 볼까요?</label><select id="board-company" value={selectedId} onChange={e => { setSelectedId(e.target.value as ShopId); setTradeNotice(''); }}>{SHOPS.map(company => <option value={company.id} key={company.id}>{company.name} · {state.prices[company.id]}코인 / 1주</option>)}</select><div className="market-inline"><button className="market-primary" disabled={stage !== 'choose'} onClick={() => prepareTrade('buy')}>1주 사기</button><button className="market-secondary" disabled={stage !== 'choose' || !holdings[selectedId]} onClick={() => prepareTrade('sell')}>1주 팔기</button><span>{holdings[selectedId]}주 보유</span></div><p role="status">{tradeNotice || state.notice || (stage === 'choose' ? '사거나 팔면, 남는 코인을 먼저 보여 줄게요.' : '지금은 가진 주식을 살펴봐요. 가게를 고르는 시간에 다시 사고팔 수 있어요.')}</p></div><details className="transaction-log"><summary>거래 기록 {state.transactions.length}건</summary>{state.transactions.length ? [...state.transactions].reverse().map(t => <p key={t.id}><span>{t.round + 1}일째 · {SHOPS.find(c => c.id === t.shopId)!.name}</span><strong>{t.action === 'buy' ? '구매' : '판매'} 1주 · {t.price}코인</strong><small>잔액 {t.balance}코인</small></p>) : <p>아직 거래가 없어요. 현금을 가지고 기다려도 좋아요.</p>}</details></>}</>}
      {modal === 'help' && <><span className="market-eyebrow">SCREEN FOR THE MARKET, BOARD FOR MY ACCOUNT</span><h2>이렇게 놀아요</h2><ol className="market-help-list"><li>지도에서 궁금한 그림을 눌러 가게를 만나요.</li><li>내 보드에서 코인으로 주식을 사 봐요. 그냥 기다려도 괜찮아요.</li><li>오늘의 소식을 듣고 가게에 생긴 변화를 구경해요.</li><li>결과를 보고 가게가 나눠 준 코인을 받아요.</li><li>모모에게 내 생각을 들려줘요.</li></ol><details className="grownup-settings" open={resetConfirm || undefined}><summary>어른과 함께 보기 · 저장과 연결 설정</summary><p>진행·계좌·회고는 이 브라우저에 저장돼요. AI 연결 시 고른 이해도 답변·예상·제출한 회고가 Google Gemini로 전송돼요. 이야기 대화에서는 현재 장면과 보낸 말·최근 대화 4개를, 회고 대화에서는 직접 남긴 과거 기록과 당시 장면도 전달해요. 다음 선택 메모는 전송하지 않아요. 서버는 답변과 음성을 저장하지 않아요.</p><p>읽어주기와 음성 인식은 브라우저 서비스를 사용해요. {configured ? 'Gemini 연결 설정이 있어요. 실제 응답에 성공하면 Gemini 표시가 붙어요.' : '지금은 준비된 이야기로도 체험할 수 있어요.'}</p><details className="market-hardware-tools"><summary><Link2 size={16} />보드 연결 실험실</summary><p>아래 버튼은 거래 입력을 화면에서 시험해요. LED 출력은 지도 메뉴의 마을 신호등에서 USB로 연결할 수 있어요.</p><label>기업<select value={selectedId} onChange={e => setSelectedId(e.target.value as ShopId)}>{SHOPS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><div className="market-inline"><button disabled={stage !== 'choose'} onClick={() => simulate('trade', { shopId: selectedId, action: 'buy' })}>보드 매수 입력</button><button disabled={stage !== 'choose'} onClick={() => simulate('trade', { shopId: selectedId, action: 'sell' })}>보드 매도 입력</button><button disabled={stage !== 'predict'} onClick={() => simulate('prediction', { shopId: selectedId, value: 'up' })}>상승 토큰</button><button disabled={stage !== 'predict'} onClick={() => simulate('prediction', { shopId: selectedId, value: 'down' })}>하락 토큰</button><button disabled={stage !== 'dividend'} onClick={() => simulate('dividend_ack')}>배당 수령 입력</button></div><p role="status">{hardwareNotice}</p><code>{sessionId} · round {state.round} · {stage}</code></details><div className="reset-session"><h3>새로운 선택으로 시작할까요?</h3><p>이 브라우저에 저장된 계좌와 배움 기록을 지우고 처음부터 시작해요.</p>{resetConfirm ? <div className="market-inline"><button className="market-secondary" onClick={() => setResetConfirm(false)}>기록 유지하기</button><button className="market-danger" onClick={restart}>기록 지우고 새로 시작</button></div> : <button className="market-secondary" onClick={() => setResetConfirm(true)}><RotateCcw size={15} />새로 시작하기</button>}</div></details></>}
    </dialog>
    <VillageSignalPanel open={signalOpen} onClose={() => setSignalOpen(false)} />
  </div>;
}
