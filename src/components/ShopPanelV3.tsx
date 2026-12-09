import { useState } from 'react';
import { ArrowDown, ArrowUp, BookOpen, Check, Coins, GitCompareArrows, Mic, Minus, Plus, Volume2 } from 'lucide-react';
import { JourneyV3, ActionV3, observations, ReflectionStance, stanceLabels, learningTrace } from '../townV3';
import { SHOPS, ShopId } from '../townGame';
import { coachMessage, shopHistoryRounds, tutorConcept } from '../townLearning';
import { AiReply } from '../ai';
import { useVoice } from '../useVoice';
import LearningTrace from './LearningTrace';
import ShopObject from './ShopObject';

export interface ClueDraft { observation: string; reason: string }
export interface ReflectionDraft { stance: ReflectionStance | null; answer: string }
interface Props {
  journey: JourneyV3; shopId: ShopId; dispatch: (action: ActionV3) => void;
  clue: ClueDraft; onClue: (draft: ClueDraft) => void; onSaveClue: (draft?: ClueDraft) => void;
  reflection: ReflectionDraft; onReflection: (draft: ReflectionDraft) => void; onSaveReflection: () => void;
  compared: boolean; comparisonFull: boolean; onCompare: () => void;
  onAsk: () => void; busy: boolean; feedback: AiReply | null; feedbackAnswer: string;
  notice: string;
}
const CLUE_ICONS = { icecream: '🪭', umbrella: '☂️', toy: '🏠', bakery: '🥖', bicycle: '🚲', solar: '🔆' };

export default function ShopPanelV3({ journey, shopId, dispatch, clue, onClue, onSaveClue, reflection, onReflection, onSaveReflection, compared, comparisonFull, onCompare, onAsk, busy, feedback, feedbackAnswer, notice }: Props) {
  const { game } = journey, { stage, cash, prices, holdings } = game;
  const round = Math.min(game.round, 2), shop = SHOPS.find(s => s.id === shopId)!;
  const scene = observations[shopId][round], trace = learningTrace(journey, round, shopId);
  const exploring = stage === 'choose' || stage === 'predict';
  const priorRounds = shopHistoryRounds(journey, shopId, round), previous = priorRounds[priorRounds.length - 1];
  const [historyOpen, setHistoryOpen] = useState(false), [quantity, setQuantity] = useState('1');
  const [pending, setPending] = useState<{ action: 'buy' | 'sell' | 'wait'; quantity: number; version: number } | null>(null);
  const [conceptOpen, setConceptOpen] = useState(false);
  const voice = useVoice(`${stage}:${shopId}`), coach = coachMessage(journey, shopId), concept = tutorConcept(journey, round);
  const count = Number(quantity), validCount = Number.isSafeInteger(count) && count >= 1 && count <= 1000;
  const total = validCount ? prices[shopId] * count : 0;
  const capacity = holdings[shopId] > 0 || game.boardSlots.some(s => !s);
  const stale = pending && pending.version !== game.transactions.length;

  function prepare(action: 'buy' | 'sell' | 'wait') {
    setPending({ action, quantity: action === 'wait' ? 0 : count, version: game.transactions.length });
  }
  function confirm() {
    if (!pending || stale) return;
    onSaveClue();
    if (pending.action === 'wait') dispatch({ type: 'WAIT', shopId });
    else dispatch({ type: 'TRADE_QUANTITY', shopId, action: pending.action, quantity: pending.quantity, expectedVersion: pending.version });
    setPending(null);
  }
  function openHistory() {
    if (!historyOpen) dispatch({ type: 'VIEW_HISTORY', shopId });
    setHistoryOpen(!historyOpen);
  }

  return <section className="v3-shop-context" aria-label={`${shop.name}의 이야기`}>
    <div className="v3-shop-heading"><span className="v3-shop-emoji">{shop.emoji}</span><div><span className="v3-eyebrow">{shop.shortName}</span><h2>{shop.name}</h2></div><span className="v3-price">{prices[shopId]}<small>코인 / 1주</small></span></div>
    <div className="v3-context-actions"><span><Coins size={14} />내 주식 {holdings[shopId]}주</span><button className="v3-subtle" disabled={comparisonFull && !compared} aria-pressed={compared} onClick={onCompare}><GitCompareArrows size={16} />{compared ? '비교에서 빼기' : '비교에 담기'}</button></div>

    {previous !== undefined && exploring && <div className="v3-transfer"><BookOpen size={17} /><div><strong>{journey.visited.includes(`${previous}:${shopId}`) ? `${previous + 1}일째 둘러본 가게야.` : `${previous + 1}일째 이 가게의 기록이 있어.`}</strong>{learningTrace(journey, previous, shopId).reason && <p>그때 내 생각: “{learningTrace(journey, previous, shopId).reason}”</p>}<p>오늘은 어떤 점이 달라 보일까?</p><button className="v3-subtle" aria-expanded={historyOpen} onClick={openHistory}>{historyOpen ? '이전 기록 접기' : '이전 기록과 나란히 보기'}</button></div></div>}
    {historyOpen && previous !== undefined && <div className="v3-previous-experience"><small>{previous + 1}일째의 마을 장면 · 준비된 이야기</small><p>{observations[shopId][previous]}</p><LearningTrace journey={journey} round={previous} shopId={shopId} /></div>}

    {exploring && <>
      <div className="v3-clue-scene"><div className="v3-clue-illustration" aria-hidden="true"><ShopObject id={shopId} /><i>{CLUE_ICONS[shopId]}</i><small>{['☀️', '🌧️', '🎈'][round]}</small></div><small>오늘 가게에서 만난 장면 · 준비된 이야기</small><p>{scene}</p><button className="v3-subtle" disabled={!voice.canSpeak} onClick={() => voice.read(scene)}><Volume2 size={15} />{voice.speaking ? '읽기 멈추기' : '장면 듣기'}</button></div>
      {stage === 'choose' && <div className="v3-clue-capture"><button className="v3-secondary" onClick={() => { const next = { ...clue, observation: scene }; onClue(next); onSaveClue(next); }}><Plus size={16} />이 장면을 나의 단서로 담기</button><details className="v3-discovery"><summary>내 말로 단서와 생각 남기기 <small>선택 사항</small></summary><label className="v3-field" htmlFor="v3-observation">내가 본 것<input id="v3-observation" maxLength={180} value={clue.observation} placeholder="눈에 들어온 장면을 적어도 좋아" onChange={e => onClue({ ...clue, observation: e.target.value })} /></label><label className="v3-field" htmlFor="v3-reason">이 단서를 보고 든 생각<textarea id="v3-reason" maxLength={180} value={clue.reason} placeholder="왜 사거나 기다리고 싶었어?" onChange={e => onClue({ ...clue, reason: e.target.value })} /></label><button className="v3-secondary" onClick={() => onSaveClue()} disabled={!clue.observation.trim() && !clue.reason.trim() && !journey.discoveries.some(d => d.round === round && d.shopId === shopId)}>내 단서와 생각 저장<Check size={15} /></button></details>{trace.observation && <p className="v3-saved-clue"><Check size={13} />저장한 단서: {trace.observation}</p>}</div>}

      {stage === 'choose' && <details className="v3-decision" aria-label="이 가게에서 나의 선택" onToggle={event => { if (!event.currentTarget.open) setPending(null); }}><summary><Coins size={17} /><span>주식 사고팔기 · 기다리기</span><small>{holdings[shopId]}주 보유</small><ArrowDown size={15} /></summary><div className="v3-decision-body"><div className="v3-decision-account"><span>쓸 수 있는 코인 <strong>{cash}</strong></span><span>가진 주식 <strong>{holdings[shopId]}주</strong></span></div>{pending ? <div className="v3-trade-confirm" role="group" aria-label="선택 확인"><strong>{pending.action === 'wait' ? '이번에는 기다릴까?' : `${pending.quantity}주를 ${pending.action === 'buy' ? '살까?' : '팔까?'}`}</strong><p>{pending.action === 'wait' ? `코인 ${cash}개와 주식 ${holdings[shopId]}주는 그대로야.` : `1주 ${prices[shopId]}코인 × ${pending.quantity}주 = ${prices[shopId] * pending.quantity}코인`}</p>{pending.action !== 'wait' && <p>거래 후 코인 <b>{cash + (pending.action === 'buy' ? -1 : 1) * prices[shopId] * pending.quantity}</b>개</p>}{stale && <p role="alert">계좌가 바뀌었어. 수량과 코인을 다시 확인해 줘.</p>}<button className="v3-primary" disabled={!!stale} onClick={confirm}>{pending.action === 'wait' ? '기다리기로 할게' : pending.action === 'buy' ? '이대로 살게' : '이대로 팔게'}<Check size={16} /></button><button className="v3-subtle" onClick={() => setPending(null)}>다시 생각하기</button></div> : <><label className="v3-field v3-quantity" htmlFor="v3-quantity">몇 주를 사고팔까?<div><button aria-label="수량 줄이기" disabled={!validCount || count <= 1} onClick={() => setQuantity(String(count - 1))}><Minus size={17} /></button><input id="v3-quantity" type="number" inputMode="numeric" min={1} max={1000} step={1} value={quantity} onChange={e => setQuantity(e.target.value)} /><span>주</span><button aria-label="수량 늘리기" disabled={!validCount || count >= 1000} onClick={() => setQuantity(String(count + 1))}><Plus size={17} /></button></div></label><p className="v3-muted">{validCount ? `${count}주 가격은 ${total}코인이야.` : '수량은 1부터 1000 사이의 정수로 골라 줘.'}</p><div className="v3-trade-buttons"><button className="v3-primary" disabled={!validCount || total > cash || !capacity || game.transactions.length + count > 1000} onClick={() => prepare('buy')}>사기</button><button className="v3-secondary" disabled={!validCount || count > holdings[shopId] || game.transactions.length + count > 1000} onClick={() => prepare('sell')}>팔기</button><button className="v3-secondary" onClick={() => prepare('wait')}>기다리기</button></div>{!capacity && <p className="v3-muted">네 자리가 찼어. 한 가게를 모두 팔면 자리가 생겨.</p>}{validCount && total > cash && <p className="v3-muted">이 수량을 살 코인이 부족해. 수량을 바꾸거나 기다려도 좋아.</p>}</>}</div></details>}
      <details className="v3-prediction"><summary>가격도 예상해 볼까? <small>선택 사항</small></summary><p className="v3-muted">고르지 않고 변화를 만나도 괜찮아.</p><div className="v3-prediction-buttons"><button aria-pressed={game.predictions[shopId] === 'up'} onClick={() => dispatch({ type: 'OPTIONAL_PREDICTION', shopId, value: 'up' })}><ArrowUp size={16} />오를 것 같아</button><button aria-pressed={game.predictions[shopId] === 'down'} onClick={() => dispatch({ type: 'OPTIONAL_PREDICTION', shopId, value: 'down' })}><ArrowDown size={16} />내릴 것 같아</button></div><button className="v3-subtle" onClick={() => dispatch({ type: 'OPTIONAL_PREDICTION', shopId, value: null })}>예상 안 남기기</button></details>
    </>}

    <details className="v3-shop-about"><summary>이 가게가 하는 일</summary><p className="v3-business">{shop.business}</p></details>

    {!exploring && <><div className="v3-outcome-scene"><small>이날 가게의 장면 · 준비된 이야기</small><p>{scene}</p></div><LearningTrace journey={journey} round={round} shopId={shopId} /></>}
    {coach && stage !== 'wrap' && <div className="v3-coach" data-moment={coach.moment}><img src="/art/momo-cloud.png" alt="" /><div><small>모모 · 생각 도우미 · 준비된 질문</small><p>{coach.text}</p></div></div>}

    {stage === 'reflect' && <section className="v3-shop-reflection" aria-label={`${shop.name} 돌아보기`}><h3>지금은 어떤 생각이야?</h3><p className="v3-muted">하나를 고르거나 글·말로 남겨도 좋아. 비워 두어도 괜찮아.</p><div className="v3-stance-options">{(Object.keys(stanceLabels) as ReflectionStance[]).map(stance => <button key={stance} aria-pressed={reflection.stance === stance} onClick={() => onReflection({ ...reflection, stance: reflection.stance === stance ? null : stance })}>{stance === 'same' ? '🌿' : stance === 'changed' ? '🍃' : '☁️'} {stanceLabels[stance]}</button>)}</div><label className="v3-field" htmlFor="v3-answer">그렇게 생각하는 이유 <small>선택 사항</small><textarea id="v3-answer" maxLength={300} value={reflection.answer} onChange={e => onReflection({ ...reflection, answer: e.target.value })} placeholder="어떤 단서와 결과를 보고 지금의 생각이 들었어?" /></label><div className="v3-reflect-tools">{voice.canListen ? <button className="v3-subtle" onClick={() => voice.listen(answer => onReflection({ ...reflection, answer }))}><Mic size={16} />{voice.listening ? '듣기 멈추기' : '말로 남기기'}</button> : <span className="v3-muted">이 브라우저에서는 글로 남길 수 있어.</span>}<button className="v3-subtle" onClick={onAsk} disabled={busy || !reflection.answer.trim()}>{busy ? '모모가 생각 중…' : '이 생각을 모모와 나누기'}</button></div><p className="v3-muted">말로 남긴 글도 저장하기 전에 고칠 수 있어.</p>{feedback && feedbackAnswer === reflection.answer.trim() && <div className="v3-ai-response" aria-live="polite"><strong>모모</strong><p>{feedback.feedback}</p><small>{feedback.source === 'gemini' ? 'AI와 함께 돌아본 이야기' : '준비된 안내'}</small></div>}<button className="v3-primary" disabled={!reflection.stance && !reflection.answer.trim()} onClick={onSaveReflection}>이 가게의 생각 저장<Check size={16} /></button><small className="v3-muted">가게를 바꿔도 오늘 작성한 초안은 유지돼. 새로고침 전에는 저장해 줘.</small></section>}
    {concept && (stage === 'reflect' || stage === 'wrap') && <div className="v3-tutor"><button className="v3-subtle" aria-expanded={conceptOpen} onClick={() => setConceptOpen(!conceptOpen)}>🌱 방금 한 경험의 이름 알아보기</button>{conceptOpen && <div><small>모모 · 개념 한 조각 · 준비된 설명</small><h3>{concept.title}</h3><p>{concept.text}</p></div>}</div>}
    {stage === 'wrap' && shopHistoryRounds(journey, shopId).map(r => r !== round && <div className="v3-history-day" key={r}><h3>{r + 1}일째의 이 가게</h3><LearningTrace journey={journey} round={r} shopId={shopId} /></div>)}
    {notice && <p className="v3-inline-status" role="status">{notice}</p>}{voice.error && <p className="v3-inline-status" role="alert">{voice.error}</p>}
  </section>;
}
