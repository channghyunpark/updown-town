import { publishVillageAlert } from '../villageEvents';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Send, Trash2, Volume2, X } from 'lucide-react';
import { STORY_CHAPTERS, STORY_TITLE } from '../../shared/story.mjs';
import type { StoryNote, Revisit } from '../../shared/storyMemory.mjs';
import { toMemory } from '../../shared/storyMemory.mjs';
import type { StoryAlbumState } from '../useStoryAlbum';
import { requestAi } from '../ai';
import { SHOPS, ShopId } from '../townGame';
import { useVoice } from '../useVoice';
interface Props { open: boolean; chapter: number; album: StoryAlbumState; onClose: () => void; onExplore: (id: ShopId) => void }
export default function StoryAlbum({ open, chapter, album, onClose, onExplore }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal(); if (!open && dialog.current?.open) dialog.current.close(); }, [open]);
  return <dialog ref={dialog} className="story-album" aria-labelledby="story-album-title" onCancel={e => { e.preventDefault(); onClose(); }}><header className="album-header"><div><span>{STORY_TITLE}</span><h2 id="story-album-title"><BookOpen size={23} />나의 이야기 앨범</h2></div><button onClick={onClose} aria-label="이야기 앨범 닫기"><X size={21} /></button></header>{open && <AlbumContents chapter={chapter} album={album} onClose={onClose} onExplore={onExplore} />}</dialog>;
}
function AlbumContents({ chapter, album, onClose, onExplore }: Omit<Props, 'open'>) {
  const [selectedId, setSelectedId] = useState(album.notes[0]?.id || '');
  const note = album.notes.find(n => n.id === selectedId) || album.notes[0];
  return <>{!album.notes.length ? <div className="album-empty"><BookOpen size={42} /><h3>아직 펼쳐지지 않은 이야기</h3><p>장면을 보며 모모와 이야기하고,<br />기억하고 싶은 생각을 직접 남겨 봐.</p><button onClick={onClose}>이야기 계속 보기<ArrowRight size={16} /></button></div> : <div className="album-layout"><nav className="album-notes" aria-label="남긴 생각 선택">{album.notes.map(n => <button key={n.id} aria-pressed={n.id === note.id} onClick={() => setSelectedId(n.id)}><span>{n.chapter + 1}장 · {SHOPS.find(s => s.id === n.companyId)?.name}</span><strong>{STORY_CHAPTERS[n.chapter].scenes[n.companyId].title}</strong><small>{n.thought}</small></button>)}</nav><AlbumReflection key={`${note.id}:${Math.max(chapter, note.chapter)}`} note={note} chapter={Math.max(chapter, note.chapter)} album={album} onExplore={onExplore} /></div>}{!album.saveOk && <p className="album-save-error" role="alert">브라우저에 저장하지 못했어. 이번 화면에서는 볼 수 있지만 새로고침하면 사라질 수 있어.</p>}</>;
}
function AlbumReflection({ note, chapter, album, onExplore }: { note: StoryNote; chapter: number; album: StoryAlbumState; onExplore: Props['onExplore'] }) {
  const oldScene = STORY_CHAPTERS[note.chapter].scenes[note.companyId], currentScene = STORY_CHAPTERS[chapter].scenes[note.companyId];
  const previous = note.revisits.find(r => r.chapter === chapter);
  const [stance, setStance] = useState<Revisit['stance'] | ''>(previous?.stance || '');
  const [thought, setThought] = useState(previous?.thought || ''), [reason, setReason] = useState(previous?.reason || ''), [wonder, setWonder] = useState(previous?.wonder || '');
  const [answer, setAnswer] = useState(''), [turns, setTurns] = useState<{role: 'user' | 'assistant'; text: string; source?: string}[]>([]), [busy, setBusy] = useState(false), [saved, setSaved] = useState(false), [deleting, setDeleting] = useState(false);
  const pending = useRef(false), controller = useRef<AbortController | null>(null), end = useRef<HTMLDivElement>(null);
  const voice = useVoice(`album:${note.id}:${chapter}`);
  useEffect(() => () => { controller.current?.abort(); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { if (turns.length) end.current?.scrollIntoView({ block: 'nearest' }); }, [turns]);
  async function chat(event: FormEvent) {
    event.preventDefault(); const text = answer.trim(); if (!text || pending.current) return;
    pending.current = true; setBusy(true); setAnswer('');
    const history = turns.slice(-4).map(({role,text}) => ({role,text:text.slice(0,300)}));
    setTurns(t => [...t,{role:'user',text}]);
    const abort = new AbortController(); controller.current = abort;
    try { const reply = await requestAi({ task:'storyReflect',level:'beginner',chapter,companyId:note.companyId,answer:text,history,reflection:'long',memory:toMemory(note) },abort.signal); if(!abort.signal.aborted) setTurns(t=>[...t,{role:'assistant',text:reply.message!,source:reply.source}]); }
    catch { /* Closing the album cancels its conversation. */ }
    finally {if(!abort.signal.aborted){pending.current=false;setBusy(false)}}
  }
  function save(event: FormEvent) { event.preventDefault(); if (!stance || !thought.trim() || !reason.trim()) return; album.revisit(note.id,{chapter,stance,thought,reason,wonder});setSaved(true); publishVillageAlert('reflection', `revisit-note-${chapter}`); }
  return <section className="album-reflection"><div className="album-intro"><span>시간을 두고 다시 바라보기</span><h3>{chapter > note.chapter ? '그때의 장면, 지금의 풍경' : '같은 장면을 다시 보면'}</h3><p>생각이 같아도, 달라져도, 아직 모르겠어도 괜찮아.</p></div><div className="album-comparison">{[{chapter:note.chapter,scene:oldScene,label:'그때 내가 본 장면'},{chapter,scene:currentScene,label:chapter>note.chapter?'지금 펼쳐진 장면':'다시 바라보는 장면'}].map((item,i)=><figure key={i}><img src={STORY_CHAPTERS[item.chapter].image} alt={item.scene.line}/><figcaption><small>{item.label} · {item.chapter+1}장</small><strong>{item.scene.title}</strong><p>{item.scene.line}</p></figcaption></figure>)}</div><div className="album-original"><span>내가 직접 남긴 생각</span><dl><dt>본 것</dt><dd>{note.noticed}</dd><dt>생각한 것</dt><dd>{note.thought}</dd>{note.wonder && <><dt>궁금한 것</dt><dd>{note.wonder}</dd></>}</dl></div><div className="album-momo"><img src="/art/momo-cloud.png" alt=""/><p>{chapter > note.chapter ? '이 풍경까지 보고 나니, 전에 남긴 생각이 어떻게 느껴져? 지금 생각에 영향을 준 흔적도 함께 찾아보자.' : '같은 장면에서도 새로 눈에 들어오는 게 있을까? 처음의 생각을 유지해도 괜찮아.'}</p></div><div className="album-dialogue" role="log" aria-live="polite">{turns.map((t,i)=><div key={i} className={`story-turn story-${t.role}`}><span>{t.role==='user'?'나':'모모'}</span><p>{t.text}</p>{t.role==='assistant'&&<footer><small>{t.source==='gemini'?'AI와 돌아보는 이야기':'준비된 회고 안내 · AI 연결 없이 안내 중'}</small><button disabled={!voice.canSpeak} aria-label="회고 답변 듣기" onClick={()=>voice.read(t.text)}><Volume2 size={15}/></button></footer>}</div>)}{busy&&<p role="status">모모가 함께 돌아보고 있어…</p>}<div ref={end}/></div><form className="album-chat-form" onSubmit={chat}><label htmlFor="album-answer">모모와 이야기하며 돌아보기</label><textarea id="album-answer" value={answer} onChange={e=>setAnswer(e.target.value)} maxLength={300} rows={2} placeholder="예전 생각과 지금 장면을 이어 말해 봐"/><button type="submit" disabled={busy||!answer.trim()}><Send size={15}/>모모에게 말하기</button></form><form className="album-revisit-form" onSubmit={save}><h4>지금의 생각을 남겨 둘까?</h4><fieldset><legend>그때의 생각과 비교하면</legend>{([['same','지금도 같아'],['changed','조금 달라졌어'],['unsure','아직 모르겠어']] as const).map(([value,label])=><label key={value}><input type="radio" name="reflection-stance" value={value} checked={stance===value} onChange={()=>{setStance(value);setSaved(false)}}/>{label}</label>)}</fieldset><label htmlFor="revisit-thought">지금 내 생각</label><textarea id="revisit-thought" value={thought} onChange={e=>{setThought(e.target.value);setSaved(false)}} rows={2} maxLength={300} required/><label htmlFor="revisit-reason">그렇게 생각한 흔적이나 이유</label><textarea id="revisit-reason" value={reason} onChange={e=>{setReason(e.target.value);setSaved(false)}} rows={2} maxLength={300} required/><label htmlFor="revisit-wonder">앞으로 더 살펴보고 싶은 것 <small>선택</small></label><textarea id="revisit-wonder" value={wonder} onChange={e=>{setWonder(e.target.value);setSaved(false)}} rows={2} maxLength={300}/><button type="submit" disabled={!stance||!thought.trim()||!reason.trim()}>지금의 생각 남기기</button>{saved&&<p role="status">앨범에 남겼어. 처음의 기록도 그대로 간직하고 있어.</p>}</form><footer className="album-actions"><button onClick={()=>onExplore(note.companyId)}>이 장소 다시 둘러보기<ArrowRight size={15}/></button>{deleting?<><span>처음 생각과 돌아본 기록을 모두 지울까?</span><button onClick={()=>album.remove(note.id)}>이 기록 지우기</button><button onClick={()=>setDeleting(false)}>유지하기</button></>:<button onClick={()=>setDeleting(true)}><Trash2 size={14}/>이 기록 삭제</button>}</footer><p className="album-privacy">직접 남긴 기록은 이 브라우저에 저장돼. 모모에게 말하면 비교하는 두 장면과 이 기록, 보낸 말, 최근 대화 4개를 Gemini에 전달해. 이 앨범의 대화는 닫으면 지워져.</p></section>;
}
