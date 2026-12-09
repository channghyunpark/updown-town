import { Bell, CloudRain, Sparkles, Sun } from 'lucide-react';
import { Scenario, Stage } from '../townGame';

export default function SkyWorld({ stage, scenario, onBell }: { stage: Stage; scenario: Scenario; onBell?: () => void }) {
  const active = !['onboard', 'choose'].includes(stage);
  const weather = active ? scenario.id : 'waiting';
  return <div className={`sky-world sky-weather-${weather} ${['reflect', 'wrap'].includes(stage) ? 'sky-evening' : ''}`}>
    <img className="sky-landscape" src="/art/sky-bureau.png" alt="황금 종과 천문탑이 구름 위에 떠 있는 하늘나라 소식국" loading="eager" draggable={false} />
    <div className="sky-atmosphere" aria-hidden="true" />
    <div className="sky-orbit orbit-one" aria-hidden="true" /><div className="sky-orbit orbit-two" aria-hidden="true" />
    <div className="sky-dust" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${7 + i * 6.6}%`, top: `${12 + i * 17 % 65}%`, animationDelay: `${i * -.7}s` }} />)}</div>
    {weather === 'rain' && <div className="sky-rain" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${i * 3.8}%`, animationDelay: `${i * -.13}s` }} />)}</div>}
    {weather === 'festival' && <div className="sky-festival" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <Sparkles key={i} style={{ left: `${10 + i * 8}%`, top: `${15 + i * 11 % 45}%`, animationDelay: `${i * -.5}s` }} />)}</div>}
    <div className="cloud-veil cloud-veil-one" aria-hidden="true" /><div className="cloud-veil cloud-veil-two" aria-hidden="true" />
    {onBell && <button className="celestial-bell" onClick={onBell} aria-label="소식탑의 종을 울려 소식 듣기"><span className="bell-orbit" /><Bell size={25} strokeWidth={1.4} /><span>소식이 기다리고 있어요</span></button>}
    <div className="sky-world-caption"><span className="altitude-line" /><span>ABOVE THE CLOUDS</span><small>구름 너머, 세상이 움직이는 곳</small></div>
    {active && <div className="weather-seal">{weather === 'rain' ? <CloudRain size={22} /> : weather === 'festival' ? <Sparkles size={22} /> : <Sun size={22} />}<span>{weather === 'rain' ? '비의 편지' : weather === 'festival' ? '축제의 초대' : '햇빛의 소식'}</span></div>}
    {stage === 'predict' && <div className="news-descent" aria-hidden="true"><i /><i /><i /><span>소식이 지상의 세상에 닿고 있어요</span></div>}
  </div>;
}
