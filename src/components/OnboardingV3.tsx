import { CSSProperties, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Coins, Compass, Footprints, Layers, Newspaper, Settings2, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { PROFILE_COLORS, ProfileColor, profileColorValue } from '../onboardingV3';
import { useVoice } from '../useVoice';
import { JourneyV3 } from '../townV3';
import { TownEntryOrigin } from '../townEntry';
import ShopObject from './ShopObject';
import { TOWN_ART } from '../townMapScene';
import scenarios from '../../shared/scenarios.json';
import './onboarding-v3.css';

interface Props {
  journey: JourneyV3; entering: boolean; saveOk: boolean;
  onUpdate: (profile: { name: string; color: ProfileColor; step: number }) => void;
  onComplete: (origin: TownEntryOrigin) => void; soundEnabled: boolean; onToggleSound: () => void;
}
const SCENES = [
  { title: '안녕! 너를 뭐라고 부를까?', subtitle: '정답보다 너의 생각이 궁금해. 모모와 천천히 시작하자.', bubble: '서두르지 않아도 괜찮아. 별명 없이 시작해도 돼.', label: '나의 마을 패스' },
  { title: '여기는 업다운 타운이야.', subtitle: '작은 가게들이 모여, 매일 조금씩 달라지는 마을.', bubble: '함께 단서를 찾고, 골라 보고, 무엇이 달라졌는지 살펴보자.', label: '모모와 마을 만나기' },
  { title: '작은 선택을 담아 볼까?', subtitle: '100코인과 나의 보드. 천천히 알아가면 돼.', bubble: '먼저 구경만 해도 좋아. 주식을 사지 않고 기다릴 수도 있어.', label: '100코인과 내 보드' },
  { title: '첫 번째 소식이 도착했어!', subtitle: '이제 이 소식을 들고, 마을로 들어가 보자.', bubble: '어떤 풍경이 보일까? 들어가면 궁금한 가게부터 눌러 봐.', label: '첫 소식과 마을 입장' },
];
const READINGS = [
  '불리고 싶은 별명을 적고 좋아하는 색을 골라 봐. 아무것도 적지 않고 다음으로 가도 괜찮아.',
  '아이스크림 가게, 우산 가게처럼 서로 다른 가게들이 있는 마을이야. 같은 소식도 가게마다 다르게 다가와. 함께 단서를 찾고, 선택한 뒤, 무엇이 달라졌는지 보는 거야.',
  '이 마을에서는 실제 돈 대신 100코인으로 시작해. 주식은 가게를 나누어 가진 작은 조각이야. 주식을 사면 코인이 줄고, 가진 주식이 내 보드에 보여. 화면에서는 마을 전체를, 내 보드에서는 내가 가진 주식을 봐. 네 종류의 가게까지 담을 수 있어. 사지 않고 기다려도 좋아.',
  `${scenarios[0].title}. ${scenarios[0].news} 같은 소식도 가게마다 다르게 다가와. 궁금한 가게부터 살펴보자.`,
];

function TownPass({ name, color, ready = false }: { name: string; color: ProfileColor; ready?: boolean }) {
  return <section className={`ob-card ob-pass ${ready ? 'ob-pass-ready' : ''}`} aria-label="나의 마을 패스">
    <span className="ob-pass-caption">MY TOWN PASS</span>
    <div className="ob-avatar" style={{ '--profile-color': profileColorValue(color) } as CSSProperties} aria-hidden="true"><i /><b /></div>
    <h2>{name.trim() || '새로운 친구'}</h2><p>업다운 타운의 새로운 주민</p>
    <small>{ready ? '✦ 마을에 들어갈 준비가 됐어 ✦' : '✦ 작은 선택을 시작하는 날 ✦'}</small>
  </section>;
}

export default function OnboardingV3({ journey, entering, saveOk, onUpdate, onComplete, soundEnabled, onToggleSound }: Props) {
  const { name, profileColor: color, onboardingStep: step } = journey;
  const scene = SCENES[step], voice = useVoice(`v3-onboarding:${step}`);
  const [modal, setModal] = useState<'coins' | 'settings' | null>(null);
  const dialog = useRef<HTMLDialogElement>(null), heading = useRef<HTMLHeadingElement>(null);

  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current !== step) {
      previousStep.current = step;
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [step]);
  useEffect(() => { const art = new Image(); art.src = TOWN_ART; }, []);
  useEffect(() => { if (modal && !dialog.current?.open) dialog.current?.showModal(); }, [modal]);
  function next() {
    if (entering) return;
    if (step === 3) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      onComplete({ left: 0, top: 0, width: window.innerWidth, height: window.innerHeight });
    } else onUpdate({ name, color, step: step + 1 });
  }

  return <div className={`v3-app v3-weather-summer v3-onboarding-app ${entering ? 'ob-is-entering' : ''}`} data-stage="onboard" data-onboarding-step={step} aria-busy={entering} {...(entering ? { inert: '' } : {})}>
    <header className="v3-header">
      <div className="v3-brand" aria-label="Up Down Town"><span><b>Up</b> <i>Down</i> Town<small>ver3</small></span><em>작은 단서에서 시작하는 나의 선택</em></div>
      <nav className="v3-tools" aria-label="처음 시작하기 도구"><button className="v3-wallet" onClick={() => setModal('coins')} aria-label="100코인 안내"><Coins size={18} /><strong>100</strong><span>코인</span></button><button className="v3-tool" onClick={() => setModal('settings')} aria-label="설정 열기"><Settings2 size={19} /></button></nav>
    </header>
    <main className="ob-main">
      <div className="ob-central-nav"><div><button className="v3-icon ob-back" disabled={step === 0 || entering} aria-label="이전 안내" onClick={() => onUpdate({ name, color, step: step - 1 })}><ArrowLeft size={21} /></button><span>처음 시작하기</span></div><ol className="ob-dots" aria-label={`처음 시작하기 ${step + 1} / 4단계`}>{SCENES.map((item, i) => <li key={item.label} aria-label={item.label} aria-current={step === i ? 'step' : undefined} className={i <= step ? 'is-active' : ''}><span /></li>)}</ol></div>
      <div className="ob-heading"><span className="v3-eyebrow">모모와 함께 · {step + 1} / 4</span><h1 ref={heading} tabIndex={-1}>{scene.title}</h1><p>{scene.subtitle}</p></div>
      <div key={step} className={`ob-scene ob-scene-${step}`}>
        {step === 0 && <div className="ob-central-grid"><form id="ob-profile-form" className="ob-card ob-profile-form" onSubmit={e => { e.preventDefault(); next(); }}>
                <label htmlFor="ob-name">나의 별명 <small>안 적어도 괜찮아</small></label><input id="ob-name" autoComplete="off" maxLength={16} placeholder="별명을 적어 줘" value={name} onChange={e => onUpdate({ name: e.target.value, color, step })} />
                <fieldset><legend>나를 나타내는 색</legend><div className="ob-colors">{PROFILE_COLORS.map(item => <button type="button" key={item.id} aria-label={item.label} aria-pressed={color === item.id} style={{ '--profile-color': item.value } as CSSProperties} onClick={() => onUpdate({ name, color: item.id, step })}>{color === item.id && <Check size={21} strokeWidth={3} />}</button>)}</div></fieldset>
              </form><TownPass name={name} color={color} /></div>}
        {step === 1 && <div className="ob-central-grid"><section className="ob-card ob-momo-intro"><div className="ob-momo-portrait"><img src="/art/momo-cloud.png" alt="노란 모자를 쓴 마을 친구 모모" /><span>안녕, 나는 모모야.</span></div><h3>여섯 가게가 함께 사는 마을.</h3><p>같은 소식도 가게마다 다르게 다가와.<br />가게에서 어떤 장면이 보이는지 살펴보자.</p><div className="ob-walk-hints"><span><Newspaper size={18} />소식을 듣고</span><ArrowRight size={14} /><span><Footprints size={18} />단서를 찾아봐</span></div></section><section className="ob-card ob-town-invitation"><div className="ob-shop-parade"><ShopObject id="icecream" /><ShopObject id="umbrella" /><ShopObject id="solar" /></div><h2>같은 소식,<br />서로 다른 가게.</h2><p>마을에서 단서를 찾고, 네 이유로 골라 봐.<br />무엇이 달라졌는지 함께 살펴보자.</p></section></div>}
        {step === 2 && <div className="ob-central-grid"><section className="ob-card ob-board-intro"><div className="ob-coin-intro"><Coins size={25} /><strong>100<small>코인</small></strong><span>처음 선택을 위한 코인</span></div><div className="ob-screen-board"><span><Compass size={18} />마을 화면<small>가게 전체를 살펴봐</small></span><ArrowRight size={17} /><span><Layers size={18} />나의 보드<small>가진 주식이 모여</small></span></div><div className="ob-board-slots" aria-label="아직 비어 있는 보드의 네 자리">{[1, 2, 3, 4].map(i => <span key={i} aria-hidden="true">·</span>)}</div><p>주식은 가게를 나누어 가진 작은 한 조각이야. 사면 코인은 줄고, 가진 주식이 내 보드에 보여.</p><small>네 종류의 가게까지 담을 수 있어.<br />지금은 화면 속 보드로 먼저 만나 봐.</small></section><section className="ob-card ob-share-intro"><span className="ob-share-token">1주<Sparkles size={23} /></span><h2>주식은 가게의<br />작은 한 조각이야.</h2><p>아직 사고 싶지 않다면<br />코인을 그대로 두고 기다려도 좋아.</p></section></div>}
        {step === 3 && <div className="ob-central-grid"><section className="ob-card ob-first-news"><span className="ob-news-label"><Newspaper size={14} />마을 소식 · 1일째</span><h3><span aria-hidden="true">☀️</span>{scenarios[0].title}</h3><p>{scenarios[0].news}</p><div className="ob-news-invitation"><Sparkles size={16} /><span>이 소식이 찾아온 마을은 어떤 모습일까?</span></div></section><TownPass name={name} color={color} ready /></div>}
      </div>
      <div className="ob-bottom"><div className="ob-momo-hint"><img src="/art/momo-cloud.png" alt="" /><div><p>{scene.bubble}</p>{voice.canSpeak && <button className="v3-subtle ob-read" onClick={() => voice.read(`${scene.title} ${READINGS[step]} ${scene.bubble}`)} aria-label={voice.speaking ? '모모의 안내 듣기 멈추기' : '모모의 안내 듣기'}><Volume2 size={14} /><span>{voice.speaking ? '듣기 멈추기' : '설명 듣기'}</span></button>}</div></div><button className="v3-primary ob-next" disabled={entering} onClick={next}>{entering ? '마을로 들어가는 중…' : step === 3 ? '마을 둘러보기' : '다음으로'}<ArrowRight size={19} /></button></div>
      {!saveOk && <p className="v3-save-warning" role="alert">지금은 진행을 저장하지 못했어. 새로고침하면 처음부터 시작할 수 있어.</p>}
    </main>
    <dialog ref={dialog} className="ob-dialog" aria-labelledby="ob-dialog-title" onClose={() => setModal(null)}><button className="ob-icon ob-dialog-close" aria-label="안내 닫기" onClick={() => dialog.current?.close()}><X size={22} /></button><h2 id="ob-dialog-title">{modal === 'coins' ? '100코인으로 시작해.' : '내 속도로 시작하기'}</h2>{modal === 'coins' ? <><p>마을에서 주식을 사고팔 때 쓰는 코인이야. 실제 돈은 쓰지 않아.</p><p>지금은 100코인이 그대로 있어. 마을에 들어간 뒤에 천천히 선택해 봐.</p></> : <><button className="ob-sound-toggle" onClick={onToggleSound}>{soundEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}효과음 {soundEnabled ? '켜짐' : '꺼짐'}</button><p>다음 버튼을 누르면 한 장면씩 넘어가. 별명을 적지 않아도 시작할 수 있어.</p><details><summary>어른과 함께 보기</summary><p>별명·색·안내 위치는 이 브라우저에 저장합니다. 읽어주기는 브라우저 음성 기능이며 자동으로 재생하지 않습니다.</p><p>온보딩에서는 AI 요청이나 거래를 실행하지 않습니다. 실제 하드웨어 연결 없이 화면 속 보드로 시작할 수 있습니다.</p></details></>}</dialog>
  </div>;
}
