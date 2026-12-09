import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { RoundRecord, Scenario, SHOPS } from '../townGame';

function Progress({ index }: { index: number }) {
  return <div className="child-company-progress"><strong>가게 {index + 1} / {SHOPS.length}</strong><span aria-hidden="true">{SHOPS.map((company, i) => <i key={company.id} className={i === index ? 'current' : ''} />)}</span></div>;
}
export function ResultActivity({ record, scenario }: { record: RoundRecord; scenario: Scenario }) {
  const [index, setIndex] = useState(0), company = SHOPS[index], heading = useRef<HTMLHeadingElement>(null);
  const up = record.after[company.id] > record.before[company.id];
  useEffect(() => {
    heading.current?.closest('section')?.scrollIntoView({ block: 'start' });
    heading.current?.focus({ preventScroll: true });
  }, [index]);
  return <section className="child-company-activity market-results-grid" aria-label="한 가게씩 결과 살펴보기"><Progress index={index} /><div className={`child-company-portrait portrait-${company.color}`} aria-hidden="true">{company.emoji}</div><h2 ref={heading} tabIndex={-1}>{company.name}</h2><p className="child-result-price">{record.before[company.id]}코인 <ArrowRight size={23} /><strong>{record.after[company.id]}코인</strong></p><p className="child-result-direction">가격이 {up ? '올랐어요' : '내렸어요'}.</p><div className="child-result-reason"><strong>왜 달라졌을까요?</strong><p>{scenario.reasons[company.id]}</p></div>{record.predictions[company.id] && <p className="child-result-guess">내 생각: {record.predictions[company.id] === 'up' ? '오를 것 같아' : '내릴 것 같아'}<br />{record.predictions[company.id] === (up ? 'up' : 'down') ? '내 생각과 같았네요!' : '생각과 달라도 괜찮아요. 이유를 함께 배워요.'}</p>}<div className="child-activity-navigation"><button className="market-secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}><ArrowLeft size={18} />앞 가게</button><button className="market-secondary" disabled={index === SHOPS.length - 1} onClick={() => setIndex(index + 1)}>다음 가게<ArrowRight size={18} /></button></div></section>;
}
