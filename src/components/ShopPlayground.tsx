import { CSSProperties, PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, CloudRain, Coins, Layers, RotateCcw, Sun, Volume2, Wrench, X } from 'lucide-react';
import { Company, Stage } from '../townGame';
import { PlayAction, PlayWeather, SHOP_PLAY, playOutcome } from '../shopPlay';
import '../shop-play.css';
import ShopObject from './ShopObject';
export { ShopObject } from './ShopObject';

type Held = 'product' | 'material' | 'ticket';
interface Props { company: Company; price: number; cash: number; stage: Stage; compared: boolean; onExit: () => void; onBoard: () => void; onTicket: () => void; onInspect: () => void; onCompare: () => void; onRead: (text: string) => void; canRead: boolean; hint: string; leaving: boolean }

export default function ShopPlayground({ company, price, cash, stage, compared, onExit, onBoard, onTicket, onInspect, onCompare, onRead, canRead, hint, leaving }: Props) {
  const config = SHOP_PLAY[company.id];
  const [weather, setWeather] = useState<PlayWeather>('sun');
  const [held, setHeld] = useState<Held | null>(null), [ghost, setGhost] = useState<{x:number;y:number;item:Held}|null>(null);
  const [busy, setBusy] = useState<PlayAction | null>(null), [coins, setCoins] = useState(0), [visitors, setVisitors] = useState(0);
  const [line, setLine] = useState(config.invitation), [discoveries, setDiscoveries] = useState<string[]>([]), [lastEarned, setLastEarned] = useState(0);
  const [notebook, setNotebook] = useState(false), [tillOpen, setTillOpen] = useState(false);
  const busyRef = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null), notebookRef = useRef<HTMLDialogElement>(null), title = useRef<HTMLHeadingElement>(null);
  const pointer = useRef<{id:number;x:number;y:number;item:Held;moved:boolean}|null>(null), suppressClick = useRef(false);
  useEffect(() => { title.current?.focus({ preventScroll: true }); return () => { if (timer.current) clearTimeout(timer.current); }; }, []);
  useEffect(() => { if (notebook && !notebookRef.current?.open) notebookRef.current?.showModal(); if (!notebook && notebookRef.current?.open) notebookRef.current.close(); }, [notebook]);
  function reset() { if (timer.current) clearTimeout(timer.current); timer.current=null; busyRef.current=false; setBusy(null); setHeld(null); setGhost(null); setCoins(0); setVisitors(0); setDiscoveries([]); setLastEarned(0); setLine(config.invitation); }
  function perform(action: PlayAction) {
    if (busyRef.current || leaving) return;
    busyRef.current = true; setBusy(action); setHeld(null); setGhost(null); setLastEarned(0);
    const outcome = playOutcome(company.id, action, weather);
    setLine(action === 'serve' ? company.id === 'solar' ? '발전판에 햇빛이 닿고 있어…' : '손님이 물건을 가지고 움직이고 있어…' : company.id === 'bicycle' || company.id === 'umbrella' ? '뚝딱뚝딱, 손을 보고 있어…' : '차근차근 준비하는 중이야…');
    timer.current = setTimeout(() => {
      setCoins(value => value + outcome.coins); setVisitors(value => value + outcome.visitors); setLastEarned(outcome.coins);
      setDiscoveries(value => value.includes(outcome.discovery) ? value : [...value, outcome.discovery]); setLine(outcome.line); setBusy(null); busyRef.current = false; timer.current = null;
    }, 1900);
  }
  function drop(item: Held, target: string | null) {
    if (item === 'ticket' && target === 'board') { setHeld(null); onTicket(); return; }
    if (item === 'product' && target === 'serve') { perform('serve'); return; }
    if (item === 'material' && target === 'make') { perform('make'); return; }
    setHeld(item); setLine(item === 'ticket' ? '티켓을 내 보드에 놓으면, 쓸 코인을 먼저 확인할 수 있어.' : item === 'product' ? `${config.source}을(를) ${config.destination} 쪽으로 옮겨 줘.` : `${config.material}은(는) ${config.workbench}에서 다룰 수 있어.`);
  }
  function pointerDown(event: ReactPointerEvent<HTMLButtonElement>, item: Held) {
    if (busyRef.current || leaving || event.button !== 0) return;
    suppressClick.current = false; pointer.current = {id:event.pointerId,x:event.clientX,y:event.clientY,item,moved:false};
    event.currentTarget.setPointerCapture(event.pointerId); setHeld(item);
  }
  function pointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const current = pointer.current; if (!current || current.id !== event.pointerId) return;
    if (Math.hypot(event.clientX-current.x,event.clientY-current.y)>7) current.moved=true;
    if (current.moved) setGhost({x:event.clientX,y:event.clientY,item:current.item});
  }
  function pointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const current=pointer.current; if (!current || current.id!==event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    pointer.current=null; setGhost(null);
    if (current.moved) { suppressClick.current=true; const target=document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('[data-play-drop]'); drop(current.item,target?.dataset.playDrop || null); }
  }
  function clickItem(item: Held) { if (suppressClick.current) { suppressClick.current=false; return; } if (item==='ticket') {setHeld(null);onTicket();} else {setHeld(item);setLine(item==='product' ? `${config.destination}를 눌러도 옮길 수 있어.` : `${config.workbench}를 눌러도 옮길 수 있어.`);} }
  const draggable = (item: Held) => ({ onPointerDown:(event:ReactPointerEvent<HTMLButtonElement>)=>pointerDown(event,item), onPointerMove:pointerMove, onPointerUp:pointerUp, onPointerCancel:()=>{pointer.current=null;setGhost(null);setHeld(null);}, onClick:()=>clickItem(item) });
  const dimmed = leaving ? {inert:''} as Record<string,string> : {};
  return <section className={`play-shop play-${company.id} play-weather-${weather} ${busy ? `play-busy-${busy}` : ''} ${leaving ? 'play-leaving' : ''}`} aria-label={`${company.name} 놀이 공간`} {...dimmed}>
    <header className="play-header"><button onClick={onExit} className="play-exit"><ArrowLeft size={19} />지도</button><div><span>들어와서 놀아요</span><h2 ref={title} tabIndex={-1}>{config.scene}</h2></div><button className={`play-board ${held==='ticket'?'play-drop-ready':''}`} data-play-drop="board" onClick={onBoard}><Layers size={19} /><span>내 보드<small>{cash} 코인</small></span></button></header>
    <div className="play-world">
      <div className="play-wall-line" aria-hidden="true" /><div className="play-floor" aria-hidden="true" />
      <div className="play-weather-window"><div className="play-window-sky" aria-hidden="true"><span className="play-window-sun" /><span className="play-window-cloud" />{weather==='rain'&&Array.from({length:12},(_,i)=><i key={i} style={{left:`${i*9}%`,animationDelay:`${i*-.12}s`}} />)}<div className="play-window-hills" /></div><button className="play-weather-handle" aria-label={weather==='sun'?'비 오는 날로 바꾸기':'맑은 날로 바꾸기'} disabled={Boolean(busy)} onClick={()=>{setWeather(weather==='sun'?'rain':'sun');setLine(weather==='sun'?'토독토독, 비가 내려. 가게 앞 풍경도 바뀌네.':'구름이 걷히고 햇빛이 들어와. 다시 가게를 움직여 보자.');}}>{weather==='sun'?<Sun size={18}/>:<CloudRain size={18}/>}<span>{weather==='sun'?'맑은 날':'비 오는 날'}<small>눌러서 바꾸기</small></span></button></div>
      <div className="play-stock-rack"><div className="play-shelf-items" aria-hidden="true"><ShopObject id={company.id}/><ShopObject id={company.id}/></div><button className={`play-pickup play-main-item ${held==='product'?'play-picked':''}`} {...draggable('product')} disabled={Boolean(busy)} aria-label={`${config.source} 집기`}><ShopObject id={company.id}/><span>{config.sourceHint}<ArrowRight size={15}/></span></button><div className="play-rack-plank" aria-hidden="true" /></div>
      <button className={`play-destination play-road ${held==='product'?'play-drop-ready':''}`} data-play-drop="serve" onClick={()=>held && held!=='product'?drop(held,'serve'):perform('serve')} disabled={Boolean(busy)} aria-label={config.destinationHint}><div className="play-road-grass" aria-hidden="true"/><div className={company.id==='solar'?'play-solar-panel':'play-road-track'} aria-hidden="true"/>{company.id==='solar'?<span className="play-electricity" aria-hidden="true">ϟ</span>:<div className="play-customers" aria-hidden="true">{Array.from({length:weather==='rain'&&company.id==='bicycle'?1:3},(_,i)=><div className="play-customer" key={i} style={{'--person':i} as CSSProperties}><span className="play-person-head"/><span className="play-person-body"/>{company.id==='bicycle'?<ShopObject id="bicycle"/>:company.id==='umbrella'?<ShopObject id="umbrella"/>:<span className="play-customer-parcel">{company.emoji}</span>}</div>)}</div>}<span className="play-destination-label">{busy==='serve'?'움직이는 중…':config.destinationHint}<ArrowRight size={17}/></span></button>
      <button className={`play-pickup play-material ${held==='material'?'play-picked':''}`} {...draggable('material')} disabled={Boolean(busy)} aria-label={`${config.material} 집기`}><div className="play-material-art"><ShopObject id={company.id}/>{company.id==='bicycle'||company.id==='umbrella'?<Wrench size={29}/>:<span className="play-material-tag">{company.id==='solar'?'▰':company.id==='bakery'?'반죽':'재료'}</span>}</div><span>{config.material}<small>{config.materialHint}</small></span></button>
      <button className={`play-destination play-workbench ${held==='material'?'play-drop-ready':''}`} data-play-drop="make" disabled={Boolean(busy)} onClick={()=>held&&held!=='material'?drop(held,'make'):perform('make')} aria-label={config.workHint}><div className="play-workbench-top" aria-hidden="true"><span className="play-tool">{company.id==='bakery'?'◉':company.id==='solar'?'ϟ':'🔧'}</span><ShopObject id={company.id}/><i/></div><span className="play-workbench-label">{busy==='make'?'뚝딱뚝딱…':config.workHint}<ArrowRight size={16}/></span><div className="play-workbench-legs" aria-hidden="true"/></button>
      <div className="play-counter"><div className="play-counter-top"/><button className="play-till" onClick={()=>setTillOpen(!tillOpen)} aria-expanded={tillOpen} aria-label={`가게 놀이 코인 ${coins}개`}><Coins size={22}/><span><small>가게 놀이 코인</small><strong>{coins}</strong></span>{lastEarned>0&&<i key={`${coins}`}>+{lastEarned}</i>}</button>{tillOpen&&<p className="play-till-note">이 코인은 가게 놀이용이에요.<br/>내 보드의 코인과 따로 세어요.</p>}<button className={`play-ticket ${held==='ticket'?'play-picked':''}`} {...draggable('ticket')} aria-label={stage==='onboard'?'주식 놀이 시작하기':`${company.name} 주식 한 주 티켓`}><span>주식 한 주</span><strong>{price}<small>코인</small></strong><span>{stage==='onboard'?'놀이 시작':stage==='choose'?'내 보드에 담기':'주식 살펴보기'}<ArrowRight size={15}/></span></button><span className="play-counter-sign" aria-hidden="true">{config.scene}</span></div>
      <button className="play-notebook-button" onClick={()=>setNotebook(true)}><BookOpen size={19}/><span>가게 수첩{discoveries.length>0&&<small>{discoveries.length}개 발견</small>}</span></button>
      <span className="play-visitor-note">{company.id==='solar'?'발전소를 움직여 봐요':`만난 손님 ${visitors}명`}</span>
    </div>
    <footer className="play-momo-dialogue"><img src="/art/momo-cloud.png" alt="모모"/><div><span>모모</span><p role="status" aria-live="polite">{line}</p></div><button onClick={()=>onRead(line)} disabled={!canRead} aria-label="모모 이야기 듣기"><Volume2 size={21}/></button></footer>
    {ghost&&<div className="play-drag-ghost" style={{left:ghost.x,top:ghost.y}} aria-hidden="true">{ghost.item==='ticket'?<span>🎟️</span>:<ShopObject id={company.id}/>}</div>}
    <dialog className="play-notebook" ref={notebookRef} aria-labelledby="play-notebook-title" onCancel={e=>{e.preventDefault();setNotebook(false);}}><button className="play-notebook-close" onClick={()=>setNotebook(false)} aria-label="가게 수첩 닫기"><X size={21}/></button><h2 id="play-notebook-title">{config.scene} 수첩</h2><p>{company.business}</p><h3>놀면서 발견한 것</h3>{discoveries.length?<ul>{discoveries.map(item=><li key={item}><Check size={17}/>{item}</li>)}</ul>:<p>가게의 물건을 움직이면 여기에 발견이 쌓여요.</p>}<div className="play-notebook-actions"><button onClick={()=>{setNotebook(false);onInspect();}}>가게 더 알아보기<ArrowRight size={17}/></button><button aria-pressed={compared} onClick={onCompare}>{compared?'비교에 담았어요':'비교에 담기'}{compared&&<Check size={16}/>}</button><button onClick={()=>{reset();setNotebook(false);}}><RotateCcw size={17}/>가게 놀이 다시 하기</button></div>{hint&&<p role="status">{hint}</p>}</dialog>
  </section>;
}
