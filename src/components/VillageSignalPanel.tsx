import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Cable, Lightbulb, Unplug, Wifi, X } from 'lucide-react';
import { SignalState, signalForEvent } from '../../shared/villageSignal.mjs';
import '../village-signal.css';
interface Props { open: boolean; onClose: () => void }
interface RelayState extends SignalState { clients: number; urls: string[] }
export default function VillageSignalPanel({ open, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), socket = useRef<Socket | null>(null);
  const [online, setOnline] = useState(false), [notice, setNotice] = useState('');
  const [state, setState] = useState<RelayState>({phase:'disconnected',message:'컴퓨터의 USB 보드를 연결하면 아이패드에서도 마을의 변화를 빛으로 보낼 수 있어요.',clients:0,urls:[]});
  useEffect(() => {
    const relay = io({ path:'/town-socket.io',transports:['websocket','polling'],timeout:5000,reconnectionDelay:1000 });socket.current=relay;
    relay.on('connect',()=>{setOnline(true);setNotice('')});
    relay.on('disconnect',()=>{setOnline(false);setNotice('컴퓨터 서버와 연결이 끊겼어요. 다시 연결되는 동안 지난 신호는 보내지 않아요.')});
    relay.on('connect_error',()=>{setOnline(false);setNotice('컴퓨터 서버에 연결하지 못했어요. 같은 Wi-Fi와 서버 실행 상태를 확인해 주세요.')});
    relay.on('signal:status',(data:RelayState)=>{
      if (!data || !['disconnected','connecting','connected','playing','error'].includes(data.phase)) return;
      setState(data);
    });
    const receive=(event:Event)=>{const signal=signalForEvent((event as CustomEvent).detail);if(!signal||!relay.connected)return;relay.volatile.emit('signal:event',{type:'village-alert',...signal});};
    window.addEventListener('town:output',receive);
    return()=>{window.removeEventListener('town:output',receive);socket.current=null;relay.disconnect()};
  }, []);
  useEffect(()=>{if(open&&!dialog.current?.open)dialog.current?.showModal();if(!open&&dialog.current?.open)dialog.current.close()},[open]);
  function command(value:'connect'|'disconnect'|'test'|'off') {
    if(!socket.current?.connected)return;
    setNotice('');socket.current.timeout(8000).volatile.emit('signal:command',{command:value},(error:Error|null,result:{ok:boolean;error?:string})=>{
      if(error)setNotice('서버 응답을 확인하지 못했어요. 연결 상태를 확인한 뒤 다시 눌러 주세요.');
      else if(!result?.ok)setNotice(result?.error||'컴퓨터의 USB 연결을 확인해 주세요.');
    });
  }
  const linked=online&&(state.phase==='connected'||state.phase==='playing');
  return <dialog ref={dialog} className="village-signal-panel" aria-labelledby="signal-title" onCancel={e=>{e.preventDefault();onClose()}}><header><div><span>아이패드와 마을을 잇는 빛</span><h2 id="signal-title"><Lightbulb size={23}/>마을 신호등</h2></div><button onClick={onClose} aria-label="마을 신호등 닫기"><X size={20}/></button></header><div className={`signal-preview ${online&&state.phase==='playing'?'is-playing':''}`} aria-hidden="true">{Array.from({length:32},(_,i)=><i key={i} style={{height:`${12+Math.sin(i/31*Math.PI)*48}px`,animationDelay:`${i*25}ms`}}/>)}</div><p className="signal-purpose">아이패드에서 기업을 만나면 단서 불빛,<br/>다음 장을 열면 새로운 소식 불빛이 전해져요.</p><div className="signal-network"><Wifi size={15}/>{online?`컴퓨터 서버 연결됨 · ${state.clients}개 화면`:'컴퓨터 서버에 연결하는 중…'}</div><div className="signal-status" role="status"><i data-phase={online?state.phase:'error'}/><span>{online?state.message:'같은 Wi-Fi의 컴퓨터 서버를 찾고 있어요.'}</span></div>{notice&&<p className="signal-browser-note" role="status">{notice}</p>}<div className="signal-buttons">{linked?<><button disabled={state.phase==='playing'} onClick={()=>command('test')}><Lightbulb size={17}/>빛 시험</button><button onClick={()=>command('off')}>불빛 끄기</button><button onClick={()=>command('disconnect')}><Unplug size={17}/>연결 해제</button></>:<button disabled={!online||state.phase==='connecting'} onClick={()=>command('connect')}><Cable size={18}/>{state.phase==='connecting'?'연결하는 중…':'컴퓨터 USB 보드 연결'}</button>}</div><p className="signal-connection-note">USB는 컴퓨터에 꽂아 두세요. 이 창이나 컴퓨터 브라우저를 닫아도<br/>서버가 실행되는 동안 연결은 유지돼요.</p>{state.urls.length>0&&<div className="signal-share"><strong>아이패드에서 열 주소</strong>{state.urls.map(url=><a key={url} href={url}>{url}</a>)}<small>같은 Wi-Fi에서 Safari로 열어 주세요.</small></div>}<details><summary>장치와 연결 안내</summary><p>컴퓨터 서버가 Arduino UNO + 32×16 RGB 패널을 제어해요. 아이패드 Safari는 Socket.IO로 클릭을 전달하므로 USB 브라우저 기능이 필요하지 않아요. 보드 프로그램은 바꾸지 않아요.</p><p>시리얼 모니터와 다른 제어 앱의 연결은 닫아 주세요. 컴퓨터에 UNO가 하나 연결되어 있어야 해요. 연결 전이나 네트워크가 끊긴 동안의 신호는 다시 재생하지 않아요.</p><p>패널의 별도 5V 전원을 먼저 준비해 주세요. 화면의 물결은 동작 예시이며, 전송 표시가 실제 LED 점등을 확인한 것은 아니에요.</p></details></dialog>;
}
