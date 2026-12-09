import { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Check, Coins, Compass, GitCompareArrows, Layers, Newspaper, RotateCcw, Settings2, Volume2, VolumeX, X } from 'lucide-react';
import { SHOPS, ShopId } from './townGame';
import { ActionV3, learningShopIds, loadV3, reduceV3, saveV3, stanceLabels } from './townV3';
import scenarios from '../shared/scenarios.json';
import { AiReply, requestAi } from './ai';
import { hardwareAction, HardwareInput } from './hardware';
import { useVoice } from './useVoice';
import { useGameSound } from './useGameSound';
import { createSessionId } from './utils/sessionId';
import { publishVillageAlert } from './villageEvents';
import VillageSignalPanel from './components/VillageSignalPanel';
import TownMapV3 from './components/TownMapV3';
import ShopPanelV3, { ClueDraft, ReflectionDraft } from './components/ShopPanelV3';
import ClueCompareV3 from './components/ClueCompareV3';
import { TownAlbumV3, TownBoardV3 } from './components/TownMemoryV3';
import { profileColorValue } from './onboardingV3';
import './town-v3.css';
import OnboardingV3 from './components/OnboardingV3';
import TownEntryTransition from './components/TownEntryTransition';
import { TownEntryOrigin } from './townEntry';
import './town-world.css';

type Panel = 'news' | 'day' | 'shop' | 'compare' | 'board' | 'album' | 'settings';
const EMPTY_CLUE: ClueDraft = { observation: '', reason: '' };
const EMPTY_REFLECTION: ReflectionDraft = { stance: null, answer: '' };
const PHASES = ['소식', '탐험과 선택', '마을의 변화', '돌아보기'];
const phaseIndex = (stage: string) => stage === 'onboard' || stage === 'news' ? 0 : stage === 'choose' || stage === 'predict' ? 1 : stage === 'result' || stage === 'dividend' ? 2 : 3;

export default function AppV3() {
  const [journey, dispatch] = useReducer(reduceV3, undefined, loadV3);
  const { game } = journey, { stage, cash, holdings, prices } = game;
  const round = Math.min(game.round, 2), day = round + 1, scenario = scenarios[round];
  const [panel, setPanel] = useState<Panel>(stage === 'news' ? 'news' : 'day'), [selected, setSelected] = useState<ShopId | null>(null);
  const [compared, setCompared] = useState<ShopId[]>([]), [albumFilter, setAlbumFilter] = useState<ShopId | 'all'>('all');
  const [clueDrafts, setClueDrafts] = useState<Partial<Record<ShopId, ClueDraft>>>({});
  const [reflectionDrafts, setReflectionDrafts] = useState<Partial<Record<ShopId, ReflectionDraft>>>({});
  const [notice, setNotice] = useState(''), [saveOk, setSaveOk] = useState(true);
  const [reset, setReset] = useState(false), [signal, setSignal] = useState(false);
  const [entry, setEntry] = useState<TownEntryOrigin | null>(null);
  const [contextOpen, setContextOpen] = useState(stage === 'news');
  const [news, setNews] = useState<AiReply | null>(null), [newsBusy, setNewsBusy] = useState(false);
  const [feedback, setFeedback] = useState<AiReply | null>(null), [feedbackAnswer, setFeedbackAnswer] = useState(''), [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState(createSessionId);
  const controller = useRef<AbortController | null>(null), seen = useRef(new Set<string>());
  const contextPanel = useRef<HTMLElement>(null), returnFocus = useRef<HTMLElement | null>(null);
  const contextWasOpen = useRef(false), closeContextRef = useRef<() => void>(() => {});
  const live = useRef({ game, sessionId }); live.current = { game, sessionId };
  const previousRound = useRef(game.round);
  const voice = useVoice(`${stage}:${round}:${selected}:${panel}:${contextOpen}`), sound = useGameSound();
  const record = game.records.find(r => r.round === round), owned = SHOPS.filter(s => holdings[s.id] > 0);
  const currentClues = journey.discoveries.filter(d => d.round === round && (d.observation || d.reason));
  const step = phaseIndex(stage), exploring = stage === 'choose' || stage === 'predict';

  useEffect(() => { setSaveOk(saveV3(journey)); }, [journey]);
  useEffect(() => {
    controller.current?.abort(); setFeedback(null); setFeedbackAnswer(''); setBusy(false); setNewsBusy(false); setNotice('');
  }, [selected, stage, panel, contextOpen, game.round]);
  useEffect(() => {
    if (previousRound.current !== game.round || stage === 'onboard') {
      if (previousRound.current !== game.round) window.scrollTo({ top: 0, behavior: 'instant' });
      previousRound.current = game.round; setSelected(null); setPanel('day'); setContextOpen(false); setClueDrafts({}); setReflectionDrafts({}); setCompared([]); setNews(null);
    }
    if (stage === 'news') { setPanel('news'); setContextOpen(true); publishVillageAlert('news', `v3-${sessionId.slice(0, 12)}-${round}`); }
  }, [stage, game.round]);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (contextOpen) {
        const body = contextPanel.current?.querySelector('.v3-context-body');
        if (body) body.scrollTop = 0;
        contextPanel.current?.querySelector<HTMLElement>('[data-context-title]')?.focus({ preventScroll: true });
      }
      else if (contextWasOpen.current) returnFocus.current?.focus({ preventScroll: true });
      contextWasOpen.current = contextOpen;
    });
    return () => cancelAnimationFrame(frame);
  }, [contextOpen, selected, panel, stage]);
  useEffect(() => {
    if (!contextOpen) return;
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) { event.preventDefault(); closeContextRef.current(); }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [contextOpen]);
  useEffect(() => {
    const listener = (event: Event) => {
      const input = (event as CustomEvent<unknown>).detail;
      const action = hardwareAction(input, live.current.sessionId, live.current.game);
      if (!action) { setNotice('이 입력은 현재 단계에서 사용할 수 없어.'); return; }
      const id = (input as HardwareInput).id;
      if (seen.current.has(id) || seen.current.size >= 2000) { setNotice('이미 받은 입력이거나 이번 연결의 입력 한도야.'); return; }
      seen.current.add(id); dispatch(action);
    };
    window.addEventListener('town:input', listener);
    return () => window.removeEventListener('town:input', listener);
  }, []);
  useEffect(() => {
    const emit = (detail: object) => window.dispatchEvent(new CustomEvent('town:output', { detail }));
    emit({ type: 'state', sessionId, round: game.round, stage, cash, holdings, prices, boardSlots: game.boardSlots, transactionVersion: game.transactions.length });
    if (stage === 'result' && record) emit({ type: 'prices', id: `${sessionId}:prices:${round}`, sessionId, round, before: record.before, after: record.after });
    if (stage === 'dividend' && record) emit({ type: 'dividend', id: `${sessionId}:dividend:${round}`, sessionId, round, coins: record.dividends });
  }, [game, sessionId]);

  function act(action: ActionV3) {
    if (action.type === 'TRADE_QUANTITY') setNotice('');
    if (action.type === 'WAIT') setNotice('이 가게는 이번에 기다리기로 했어. 코인과 가진 주식은 그대로야.');
    sound.play(action.type === 'TRADE_QUANTITY' || action.type === 'WAIT' ? 'trade' : action.type === 'CLAIM_DIVIDEND' ? 'dividend' : 'step'); dispatch(action);
  }
  function clueFor(id: ShopId): ClueDraft {
    return clueDrafts[id] ?? journey.discoveries.find(d => d.round === round && d.shopId === id) ?? EMPTY_CLUE;
  }
  function reflectionFor(id: ShopId): ReflectionDraft {
    return reflectionDrafts[id] ?? journey.reflections.find(r => r.round === round && r.shopId === id) ?? EMPTY_REFLECTION;
  }
  function saveClue(id: ShopId, draft = clueFor(id), announce = true) {
    if (stage !== 'choose') return;
    if (draft.observation.trim() || draft.reason.trim() || journey.discoveries.some(d => d.round === round && d.shopId === id)) dispatch({ type: 'DISCOVERY', shopId: id, ...draft });
    if (announce && (draft.observation.trim() || draft.reason.trim())) setNotice('이 가게의 단서와 생각을 저장했어.');
  }
  function flushClue() { if (selected) saveClue(selected, clueFor(selected), false); }
  function rememberFocus() {
    if (document.activeElement instanceof HTMLElement && !contextPanel.current?.contains(document.activeElement)) returnFocus.current = document.activeElement;
  }
  function closeContext() { flushClue(); setContextOpen(false); }
  closeContextRef.current = closeContext;
  function selectShop(id: ShopId) {
    rememberFocus();
    if (stage === 'onboard' || stage === 'news') { setPanel('news'); setContextOpen(true); setNotice('먼저 모모와 오늘의 소식을 만나 보자.'); return; }
    flushClue(); setSelected(id); setPanel('shop'); setContextOpen(true); dispatch({ type: 'VISIT', shopId: id });
  }
  function openPanel(next: Panel) { rememberFocus(); flushClue(); setPanel(next); setContextOpen(true); }
  function toggleCompare(id: ShopId) {
    if (stage === 'onboard' || stage === 'news') return;
    flushClue();
    setCompared(ids => ids.includes(id) ? ids.filter(value => value !== id) : ids.length < 2 ? [...ids, id] : ids);
    if (stage === 'choose') dispatch({ type: 'VISIT', shopId: id });
  }
  function saveReflection(id: ShopId) {
    const draft = reflectionFor(id);
    act({ type: 'SAVE_SHOP_REFLECTION', shopId: id, ...draft });
    if (draft.stance || draft.answer.trim()) setNotice('이 가게에 대한 지금의 생각을 저장했어.');
  }
  function updateReflection(id: ShopId, draft: ReflectionDraft) {
    controller.current?.abort(); setBusy(false); setFeedback(null); setReflectionDrafts(all => ({ ...all, [id]: draft }));
  }
  function finishDay(saveDrafts: boolean) {
    if (saveDrafts) for (const id of SHOPS.map(s => s.id)) {
      const draft = reflectionDrafts[id];
      if (draft && (draft.stance || draft.answer.trim())) dispatch({ type: 'SAVE_SHOP_REFLECTION', shopId: id, ...draft });
    }
    publishVillageAlert('reflection', `v3-${sessionId.slice(0, 12)}-${round}`);
    act({ type: 'FINISH_REFLECTION', answer: record?.answer || '', nextPlan: record?.nextPlan || '', level: game.level, totalRounds: 3 });
  }
  function settle() {
    flushClue(); if (stage === 'choose') dispatch({ type: 'HOLD' }); act({ type: 'SETTLE', scenario });
  }
  async function tellNews() {
    controller.current?.abort(); const request = new AbortController(); controller.current = request; setNewsBusy(true);
    try { const reply = await requestAi({ task: 'news', round, level: game.level }, request.signal); if (!request.signal.aborted) setNews(reply); }
    catch { /* Context changes cancel the request. */ }
    finally { if (!request.signal.aborted) setNewsBusy(false); }
  }
  async function askMomo(id: ShopId) {
    const draft = reflectionFor(id), answer = draft.answer.trim();
    if (!answer || stage !== 'reflect') return;
    const note = journey.discoveries.find(d => d.round === round && d.shopId === id);
    const past = [...journey.discoveries].reverse().find(d => d.round < round && d.shopId === id);
    const context = [`돌아보는 가게: ${SHOPS.find(s => s.id === id)!.name}`, note?.observation && `직접 저장한 단서: ${note.observation}`, note?.reason && `선택 전 직접 쓴 생각: ${note.reason}`, draft.stance && `지금 직접 고른 입장: ${stanceLabels[draft.stance]}`, past && (past.reason || past.observation) && `${past.round + 1}일째 직접 기록: ${past.reason || past.observation}`].filter(Boolean).join(' / ').slice(0, 600);
    controller.current?.abort(); const request = new AbortController(); controller.current = request; setBusy(true); setFeedback(null);
    const prediction = game.predictions[id];
    try {
      const reply = await requestAi({ task: 'reflect', round, level: game.level, mode: 'observe', predictions: prediction ? { [id]: prediction } : {}, answer, context }, request.signal);
      if (!request.signal.aborted) { setFeedback(reply); setFeedbackAnswer(answer); }
    } catch { /* A different shop or edited answer cancels the old response. */ }
    finally { if (!request.signal.aborted) setBusy(false); }
  }
  function restart() {
    controller.current?.abort(); setEntry(null); act({ type: 'RESET' }); setSessionId(createSessionId()); seen.current.clear(); setReset(false); setSelected(null); setPanel('day'); setContextOpen(false); setNews(null); setClueDrafts({}); setReflectionDrafts({}); setCompared([]);
  }
  const primary = (text: string, onClick: () => void) => <button className="v3-primary" onClick={onClick}>{text}<ArrowRight size={17} /></button>;
  const phaseMessage = stage === 'news' ? '같은 소식이 여섯 가게에 찾아왔어.' : exploring ? '궁금한 가게를 살피고, 네 이유로 선택해 봐.' : stage === 'result' ? '같은 마을, 달라진 풍경. 가게를 눌러 함께 보자.' : stage === 'dividend' ? `함께한 가게가 배당 ${record?.dividends || 0}코인을 나눠 준대.` : stage === 'reflect' ? '어느 가게든 골라 네 생각과 결과를 나란히 봐.' : stage === 'wrap' ? '세 번의 하루가 같은 마을에 쌓였어.' : '작은 단서를 발견하는 나만의 마을';

  const contextTitle = panel === 'shop' && selected ? SHOPS.find(shop => shop.id === selected)!.name : panel === 'news' ? '오늘의 마을 소식' : panel === 'compare' ? '나의 단서 가방' : panel === 'album' ? '우리 마을의 기억' : panel === 'board' ? '나의 작은 보드' : panel === 'settings' ? '마을 설정' : '모모의 마을 안내';

  return <>{stage === 'onboard' ? <OnboardingV3 journey={journey} entering={!!entry} saveOk={saveOk}
    onUpdate={profile => dispatch({ type: 'UPDATE_ONBOARDING', ...profile })} soundEnabled={sound.enabled} onToggleSound={sound.toggle}
    onComplete={origin => { if (!entry && journey.onboardingStep === 3) setEntry(origin); }} />
    : <div className={`v3-app v3-immersive-app v3-weather-${scenario.id}`} data-stage={stage} aria-busy={!!entry} {...(entry ? { inert: '' } : {})}>
      <main className={`v3-world ${contextOpen ? 'v3-has-context' : ''}`} aria-label="우리 마을에서 배우기">
        <TownMapV3 journey={journey} selected={contextOpen && panel === 'shop' ? selected : null} onSelect={selectShop} immersive />
        <header className="v3-world-top">
          <div className="v3-world-identity"><a className="v3-brand" href="/ver3" aria-label="Up Down Town ver3"><span><b>Up</b> <i>Down</i> Town</span></a><div className="v3-world-title"><span><i className="v3-profile-dot" style={{ background: profileColorValue(journey.profileColor) }} aria-hidden="true" />{journey.name || '새로운 친구'}의 마을 · {stage === 'wrap' ? '세 번의 하루' : `${day}일째`}</span><h1>{stage === 'wrap' ? '다시 보면, 또 다른 발견' : ['햇살이 찾아온 마을', '빗방울이 바꾼 풍경', '축제가 열리는 광장'][round]}</h1></div></div>
          <nav className="v3-world-tools" aria-label="지도 안의 마을 도구"><button className="v3-wallet" onClick={() => openPanel('board')} aria-label={`내 보드, 쓸 수 있는 코인 ${cash}개`}><Coins size={18} /><strong>{cash}</strong><span>코인</span></button><button className="v3-world-settings" aria-label="설정" onClick={() => openPanel('settings')}><Settings2 size={20} /></button></nav>
        </header>
        <button className={`v3-world-news ${stage === 'news' ? 'is-unread' : ''}`} aria-label="오늘의 소식 열기" aria-expanded={contextOpen && panel === 'news'} aria-controls="v3-context-panel" onClick={() => contextOpen && panel === 'news' ? closeContext() : openPanel('news')}><span aria-hidden="true">{scenario.emoji}</span><div><small>{day}일째 소식 · {PHASES[step]}</small><strong>{scenario.title}</strong></div><Newspaper size={17} /></button>
        {contextOpen && <aside id="v3-context-panel" ref={contextPanel} className={`v3-context v3-world-context v3-context-${panel}`} data-panel={panel} data-shop={selected || ''} aria-label="지도에서 고른 활동"><div className="v3-context-top"><h2 data-context-title tabIndex={-1}><Compass size={14} />{contextTitle}</h2><button className="v3-icon" aria-label="지도만 보기" onClick={closeContext}><X size={19} /></button></div><div className="v3-context-body">
          {panel === 'news' && <section className="v3-news-note" aria-label="오늘의 소식"><span className="v3-eyebrow">모모 · 이야기꾼</span><h2>{scenario.emoji} {scenario.title}</h2><p>{news?.body || scenario.news}</p><div className="v3-news-tools"><button className="v3-subtle" disabled={!voice.canSpeak} onClick={() => voice.read(news?.body || scenario.news)}><Volume2 size={15} />{voice.speaking ? '읽기 멈추기' : '소식 듣기'}</button><button className="v3-subtle" onClick={tellNews} disabled={newsBusy}>{newsBusy ? '모모가 준비 중…' : '모모에게 다시 들려 달라고 하기'}</button></div><small>{news?.source === 'gemini' ? 'AI가 마을 소식을 다시 들려줘요.' : '준비된 마을 이야기 · 읽어주기는 브라우저 음성'}</small></section>}
      {panel === 'shop' && selected && <ShopPanelV3 key={`${round}:${selected}`} journey={journey} shopId={selected} dispatch={act} clue={clueFor(selected)} onClue={draft => setClueDrafts(all => ({ ...all, [selected]: draft }))} onSaveClue={draft => saveClue(selected, draft)} reflection={reflectionFor(selected)} onReflection={draft => updateReflection(selected, draft)} onSaveReflection={() => saveReflection(selected)} compared={compared.includes(selected)} comparisonFull={compared.length >= 2} onCompare={() => toggleCompare(selected)} onAsk={() => askMomo(selected)} busy={busy} feedback={feedback} feedbackAnswer={feedbackAnswer} notice={notice || game.notice} />}
      {panel === 'compare' && <><section className="v3-world-saved-clues" aria-label="담아 둔 단서"><strong>내가 담은 단서와 생각 {currentClues.length}</strong>{currentClues.length ? currentClues.map(note => <button className="v3-secondary" key={note.shopId} onClick={() => selectShop(note.shopId)}>{SHOPS.find(shop => shop.id === note.shopId)!.emoji}<span>{note.observation || note.reason}</span><ArrowRight size={14} /></button>) : <p className="v3-muted">가게에서 담은 단서를 여기서 다시 볼 수 있어.</p>}</section><ClueCompareV3 journey={journey} ids={compared} onToggle={toggleCompare} onSelect={selectShop} /></>}
      {panel === 'board' && <TownBoardV3 journey={journey} onSelect={selectShop} />}
      {panel === 'album' && <TownAlbumV3 journey={journey} filter={albumFilter} onFilter={setAlbumFilter} />}
      {panel === 'day' && <section className="v3-day-context"><ol className="v3-progress v3-world-progress" aria-label="오늘의 여정">{PHASES.map((text, index) => <li key={text} aria-current={index === step ? 'step' : undefined}><b>{index < step ? <Check size={11} /> : index + 1}</b><span>{text}</span></li>)}</ol><span className="v3-eyebrow">{`${day}일째 · ${scenario.title}`}</span><h2>{stage === 'news' ? '오늘은 무슨 일이 생길까?' : exploring ? '어떤 풍경이 눈에 들어와?' : stage === 'reflect' ? '같아도, 달라져도 괜찮아.' : stage === 'wrap' ? '같은 마을을 새롭게 봤어.' : '가게마다 다른 일이 생겼어.'}</h2><img className="v3-day-momo" src="/art/momo-cloud.png" alt="마을 친구 모모" /><p>{stage === 'news' ? scenario.news : exploring ? '지도에서 궁금한 가게를 눌러 봐. 단서를 담거나 두 가게를 나란히 놓을 수 있어. 주식을 사지 않고 기다려도 좋아.' : stage === 'reflect' ? '지도의 가게를 골라 네가 본 것, 생각한 것, 실제 변화를 함께 봐. 지금의 생각을 고르거나 글·말로 남길 수 있어.' : stage === 'dividend' ? '배당은 가게가 번 돈의 일부를 주식을 가진 사람과 나누는 거야. 받은 코인은 다음 선택에 쓸 수 있어.' : stage === 'wrap' ? '가게를 누르면 여러 날의 단서와 선택을 다시 볼 수 있어. 어떤 단서가 다음 생각에 도움이 됐을까?' : '지도에서 어느 가게든 눌러 봐. 사지 않았거나 예상하지 않은 가게도 함께 살펴볼 수 있어.'}</p>{stage !== 'news' && <details className="v3-shop-list"><summary>가게 이름으로 고르기</summary><div className="v3-shop-shortcuts" aria-label="가게 고르기">{SHOPS.map(shop => <button key={shop.id} onClick={() => selectShop(shop.id)}>{shop.emoji}<span>{shop.name}</span></button>)}</div></details>}{round > 0 && game.records[round - 1]?.nextPlan && <div className="v3-memory"><small>이전에 내가 남긴 계획</small><p>{game.records[round - 1].nextPlan}</p></div>}{stage !== 'news' && <button className="v3-secondary" onClick={() => openPanel('compare')}><GitCompareArrows size={17} />두 가게 단서 나란히 보기</button>}{notice && <p className="v3-inline-status" role="status">{notice}</p>}</section>}
      {panel === 'settings' && <section className="v3-settings"><span className="v3-eyebrow">내 속도로 둘러보기</span><h2>마을 설정</h2><p>소식 → 가게 탐험과 선택 → 변화 → 돌아보기. 기록과 예상 없이 관찰해도 괜찮아.</p><button className="v3-secondary" onClick={sound.toggle}>{sound.enabled ? <Volume2 size={17} /> : <VolumeX size={17} />}효과음 {sound.enabled ? '켜짐' : '꺼짐'}</button><details><summary>어른과 함께 보기 · 저장과 AI</summary><p>진행·계좌·저장한 단서·가게별 회고는 이 브라우저에 보관합니다. 미저장 초안과 AI 답변은 새로고침하면 사라집니다.</p><p>‘모모에게 다시 들려 달라고 하기’는 현재 소식을, ‘이 생각을 모모와 나누기’는 선택한 가게의 직접 남긴 단서·생각·입장·현재 회고와 관련 과거 기록을 Gemini에 전달합니다. 가격·거래·배당 계산은 프로그램이 담당합니다. 연결 실패 시 준비된 안내를 표시합니다.</p><p>읽어주기·음성 인식은 브라우저 기능입니다. 마이크 권한이 없거나 지원하지 않으면 글로 남깁니다.</p><button className="v3-secondary" onClick={() => setSignal(true)}>기존 마을 신호등 연결</button></details><div className="v3-reset">{reset ? <><strong>ver3 이야기를 처음부터 시작할까?</strong><p>이 버전의 투자·단서·회고를 지워.</p><button className="v3-danger" onClick={restart}>ver3 기록 지우고 새로 시작</button><button className="v3-subtle" onClick={() => setReset(false)}>기록 유지하기</button></> : <button className="v3-subtle" onClick={() => setReset(true)}><RotateCcw size={15} />처음부터 다시 시작</button>}</div></section>}

        </div></aside>}
        {!contextOpen && <button className="v3-world-momo" onClick={() => openPanel('day')} aria-label="모모의 마을 안내 열기"><img src="/art/momo-cloud.png" alt="" /><span><small>모모 · {PHASES[step]}</small>{phaseMessage}</span></button>}
        <div className="v3-world-dock"><nav aria-label="지도 안의 나의 도구"><button className="v3-world-dock-tool" aria-label="내 보드" aria-pressed={contextOpen && panel === 'board'} onClick={() => openPanel('board')}><span><Layers size={20} /><i>{owned.length}/4</i></span><small>내 보드</small></button><button className="v3-world-dock-tool" aria-label="단서 가방" aria-pressed={contextOpen && panel === 'compare'} onClick={() => openPanel('compare')}><span><BookOpen size={20} /><i>{currentClues.length}</i></span><small>단서 가방</small></button><button className="v3-world-dock-tool" aria-label="나의 이야기 앨범" aria-pressed={contextOpen && panel === 'album'} onClick={() => { setAlbumFilter('all'); openPanel('album'); }}><BookOpen size={20} /><small>기억 앨범</small></button></nav>
      <div className="v3-world-action">{stage === 'news' ? primary('단서 찾으러 가기', () => { act({ type: 'READ_NEWS' }); setContextOpen(false); }) : exploring ? primary('마을의 변화 보기', settle) : stage === 'result' ? primary(record?.dividends ? '가게가 나눠 준 코인 보기' : '가게에서 생각 돌아보기', () => act({ type: 'RESULT_NEXT' })) : stage === 'dividend' ? primary(`${record?.dividends || 0}코인 받기`, () => act({ type: 'CLAIM_DIVIDEND' })) : stage === 'reflect' ? <div className="v3-day-finish">{primary(round === 2 ? '생각 저장하고 여정 마치기' : '생각 저장하고 다음 날로', () => finishDay(true))}<button className="v3-subtle" onClick={() => finishDay(false)}>{round === 2 ? '저장하지 않고 여정 마치기' : '저장하지 않고 다음 날로'}</button></div> : primary('나의 이야기 펼치기', () => { setAlbumFilter('all'); openPanel('album'); })}</div>
        </div>
        {!saveOk && <p className="v3-save-warning v3-world-save-warning" role="alert">지금 기록을 브라우저에 저장하지 못했어. 새로고침하면 사라질 수 있어.</p>}
        {notice && !contextOpen && <p className="v3-world-notice" role="status">{notice}</p>}
      </main><VillageSignalPanel open={signal} onClose={() => setSignal(false)} />
    </div>}
    {entry && <TownEntryTransition origin={entry} onArrive={() => {
      act({ type: 'COMPLETE_ONBOARDING' }); setContextOpen(false); setPanel('day');
      publishVillageAlert('news', `v3-${sessionId.slice(0, 12)}-0`);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }} onFinish={() => setEntry(null)} />}
  </>;
}
