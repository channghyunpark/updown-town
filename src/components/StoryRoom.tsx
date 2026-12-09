import { publishVillageAlert } from '../villageEvents';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Layers, Mic, Send, Volume2 } from 'lucide-react';
import { STORY_CHAPTERS, STORY_TITLE } from '../../shared/story.mjs';
import { Company, SHOPS, ShopId } from '../townGame';
import { AiReply, requestAi } from '../ai';
import { useVoice } from '../useVoice';
import '../story.css';
import StoryNoteEditor from './StoryNoteEditor';
import type { StoryAlbumState } from '../useStoryAlbum';
import { noteId, toMemory } from '../../shared/storyMemory.mjs';
interface Turn { role: 'user' | 'assistant'; text: string; source?: AiReply['source'] }
interface Props { album: StoryAlbumState; onAlbum: () => void; company: Company; chapter: number; leaving: boolean; onExit: () => void; onBoard: () => void; onInspect: () => void; onFollow: (id: ShopId) => void; onChapter: (chapter: number) => void; onVisit: (id: ShopId) => void }
export default function StoryRoom({ album, onAlbum, company, chapter, leaving, onExit, onBoard, onInspect, onFollow, onChapter, onVisit }: Props) {
  const story = STORY_CHAPTERS[chapter], scene = story.scenes[company.id];
  const [turns, setTurns] = useState<Turn[]>([]), [draft, setDraft] = useState(''), [busy, setBusy] = useState(false);
  const [showHints, setShowHints] = useState(false), [imageFailed, setImageFailed] = useState(false);
  const [noteEditor, setNoteEditor] = useState(false);
  const savedNote = album.notes.find(note => note.id === noteId(chapter, company.id));
  const earlierNote = [...album.notes].reverse().find(note => note.chapter < chapter && note.companyId === company.id) || [...album.notes].reverse().find(note => note.chapter < chapter);
  const lastThought = [...turns].reverse().find(turn => turn.role === 'user')?.text || '';
  const [wideView, setWideView] = useState(false);
  const focus = { icecream: [22, 35], umbrella: [50, 28], toy: [78, 35], bakery: [20, 70], bicycle: [50, 76], solar: [80, 70] }[company.id];
  const sceneStyle = wideView ? undefined : { width: '190%', height: '190%', left: `${Math.min(0, Math.max(-90, 50 - focus[0] * 1.9))}%`, top: `${Math.min(0, Math.max(-90, 50 - focus[1] * 1.9))}%` };
  const request = useRef<AbortController | null>(null), pending = useRef(false), heading = useRef<HTMLHeadingElement>(null), conversation = useRef<HTMLDivElement>(null);
  const voice = useVoice(`${chapter}:${company.id}`);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    onVisit(company.id);
    return () => { request.current?.abort(); window.speechSynthesis?.cancel(); };
    // A new room key starts an independent conversation; only visited scenes persist.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { conversation.current?.scrollTo({ top: conversation.current.scrollHeight, behavior: 'auto' }); }, [turns, busy]);
  async function send(value: string) {
    const answer = value.trim();
    if (!answer || answer.length > 300 || pending.current || leaving) return;
    pending.current = true; setBusy(true); setDraft(''); setShowHints(false);
    const history = turns.slice(-4).map(({ role, text }) => ({ role, text: text.slice(0, 300) }));
    setTurns(current => [...current, { role: 'user', text: answer }]);
    const controller = new AbortController(); request.current = controller;
    try {
      const reply = await requestAi({ task: earlierNote ? 'storyReflect' : 'story', level: 'beginner', chapter, companyId: company.id, answer, history, ...(earlierNote ? { reflection: 'short', memory: toMemory(earlierNote) } : {}) }, controller.signal);
      if (!controller.signal.aborted) setTurns(current => [...current, { role: 'assistant', text: reply.message!, source: reply.source }]);
    } catch { /* Leaving the scene cancels its pending reply. */ }
    finally { if (!controller.signal.aborted) { setBusy(false); pending.current = false; } }
  }
  function submit(event: FormEvent) { event.preventDefault(); void send(draft); }
  const linked = SHOPS.find(shop => shop.id === scene.connection)!;
  return <section className={`story-room walk-interior ${leaving ? 'story-leaving' : ''}`} aria-label={`${company.name}의 이야기`}>
    <header className="story-header"><button onClick={onExit}><ArrowLeft size={18} />지도</button><div><span>{STORY_TITLE} · {chapter + 1}장</span><strong>{company.name}</strong></div><div className="story-header-actions"><button onClick={onAlbum} aria-label="이야기 앨범 열기"><BookOpen size={17} /><span>앨범</span></button><button onClick={onBoard}><Layers size={18} /><span>내 보드</span></button></div></header>
    <div className="story-layout">
      <div className="story-world">
        <div className="story-scene-image"><img style={sceneStyle} src={imageFailed ? '/art/momo-object-world.png' : story.image} onError={() => setImageFailed(true)} alt={`${story.title}. ${scene.line} ${scene.clue}`} /><span className="story-scene-label">{story.title}</span><button className="story-view-toggle" onClick={() => setWideView(!wideView)} aria-pressed={wideView}>{wideView ? '가까이 보기' : '마을 전체 보기'}</button></div>
        <div className="story-caption"><span className="story-eyebrow">{company.name}에서 발견한 장면</span><h2 ref={heading} tabIndex={-1}>{scene.title}</h2><p>{scene.line}</p><button className="story-read" disabled={!voice.canSpeak} onClick={() => voice.read(`${scene.title}. ${scene.line}`)}><Volume2 size={16} />장면 듣기</button></div>
        <div className="story-clue"><span>장면 속 작은 흔적</span><p>{scene.clue}</p><button onClick={() => onFollow(scene.connection)}>{scene.connectionText}<ArrowRight size={17} /><small>{linked.name}로</small></button></div>
      </div>
      <aside className="story-chat" aria-label="모모와 장면 이야기하기"><div className="story-chat-heading"><img src="/art/momo-cloud.png" alt="" /><div><span>함께 바라보는 친구</span><h3>모모와 이야기</h3></div><i aria-hidden="true" /></div>
        <div className="story-conversation" ref={conversation} role="log" aria-label="모모와의 대화" aria-live="polite" aria-relevant="additions text"><div className="story-turn story-assistant"><span>모모</span><p>{scene.observation}</p><small>이 장면에서 어떤 게 눈에 들어왔어?</small></div>{turns.map((turn, i) => <div key={i} className={`story-turn story-${turn.role}`}><span>{turn.role === 'user' ? '나' : '모모'}</span><p>{turn.text}</p>{turn.role === 'assistant' && <footer><small>{turn.source === 'gemini' ? 'AI와 이어가는 이야기' : '준비된 이야기 · AI 연결 없이 안내 중'}</small><button disabled={!voice.canSpeak} aria-label="모모의 답변 듣기" onClick={() => voice.read(turn.text)}><Volume2 size={14} /></button></footer>}</div>)}{turns.length >= 2 && !busy && !savedNote && <div className="story-reflection-cue"><span>잠깐 돌아보기</span>{earlierNote && <blockquote>전에 남긴 생각: “{earlierNote.thought}”</blockquote>}<p>{earlierNote ? '새로 본 흔적은 그때의 생각과 어떻게 이어질까?' : '어떤 흔적 때문에 그런 생각이 들었어? 지금의 생각을 기억해 둘 수도 있어.'}</p><button onClick={() => setNoteEditor(true)}>내 생각 한 조각 남기기</button></div>}{busy && <p className="story-thinking" role="status">모모가 네 이야기를 듣고 있어…</p>}</div>
        {noteEditor && !savedNote && <div className="story-note-panel"><StoryNoteEditor chapter={chapter} companyId={company.id} initialThought={lastThought} onClose={() => setNoteEditor(false)} onSave={note => { album.save(note); setNoteEditor(false); publishVillageAlert('reflection', `note-${chapter}-${company.id}`); }} /></div>}
        {savedNote && <div className="story-note-saved"><span role="status">이 장면의 생각을 앨범에 남겼어.</span><button onClick={onAlbum}>그때와 지금 돌아보기<ArrowRight size={14}/></button></div>}
        {!album.saveOk && <p className="album-save-error" role="alert">생각을 브라우저에 저장하지 못했어. 새로고침하면 사라질 수 있어.</p>}
        <div className="story-chat-bottom"><button className="story-hint-toggle" aria-expanded={showHints} onClick={() => setShowHints(!showHints)}>어떤 말을 해 볼까?</button>{showHints && <div className="story-suggestions">{scene.prompts.map(prompt => <button key={prompt} disabled={busy} onClick={() => void send(prompt)}>{prompt}<ArrowRight size={14} /></button>)}</div>}
          <form onSubmit={submit}><label className="sr-only" htmlFor="story-message">모모에게 궁금한 것 말하기</label><textarea id="story-message" value={draft} maxLength={300} rows={2} placeholder="궁금한 것, 떠오른 생각을 말해 줘" onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); if (!busy) void send(draft); } }} /><div className="story-compose-actions"><span>{draft.length}/300</span>{voice.canListen && <button type="button" disabled={busy} aria-pressed={voice.listening} onClick={() => voice.listen(value => setDraft(value))}><Mic size={17} />{voice.listening ? '그만 듣기' : '말로 입력'}</button>}<button className="story-send" type="submit" disabled={busy || !draft.trim() || leaving}><Send size={16} />보내기</button></div></form>{voice.error && <p role="status">{voice.error}</p>}<details className="story-data-note"><summary>대화와 저장 안내</summary><p>AI가 연결되면 지금 장면과 보낸 말, 최근 대화 4개를 Google Gemini에 전달해요. 이름·학교·연락처는 적지 마세요. 대화는 이 화면을 떠나면 지워져요. 읽은 장면·이야기 위치와 직접 확인해 남긴 생각을 이 브라우저에 저장해요. 예전 기록을 함께 돌아볼 때는 그 기록과 당시 장면도 Gemini에 전달해요. 말로 입력할 때는 브라우저의 음성 인식 서비스를 사용할 수 있어요.</p></details>
        </div>
      </aside>
    </div>
    <footer className="story-footer"><button onClick={onInspect}><BookOpen size={16} />이 기업이 하는 일</button><span>답을 서두르지 않아도 괜찮아. 다른 장면과 이어 봐.</span>{chapter < STORY_CHAPTERS.length - 1 ? <button onClick={() => onChapter(chapter + 1)}>다음 장의 풍경<ArrowRight size={16} /></button> : <button onClick={onExit}>다른 곳의 이야기 찾기<ArrowRight size={16} /></button>}</footer>
  </section>;
}
