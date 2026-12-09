import { portfolioValue, RoundRecord, Scenario, SHOPS } from '../townGame';

const signed = (value: number) => `${value > 0 ? '+' : ''}${value}`;

export function DaySummary({ record, scenario }: { record: RoundRecord; scenario: Scenario }) {
  const change = portfolioValue(record.holdings, record.after) - portfolioValue(record.holdings, record.before);
  return <section className="day-summary" aria-label="이번 하루의 결과">
    <div className="day-summary-copy"><span className="small-label">END OF DAY · DAY {String(record.round + 1).padStart(2, '0')}</span><h2>오늘의 작은 변화</h2><p>{scenario.emoji} {scenario.title}</p><span className="night-stars" aria-hidden="true">✧ · ✦ · ✧</span></div>
    <dl className="day-metrics"><div><dt>보유 주식의 가치 변화</dt><dd>{signed(change)} <small>코인</small></dd></div><div><dt>이번에 받을 배당</dt><dd>+{record.dividends} <small>코인</small></dd></div><div><dt>내가 관찰한 기업</dt><dd>{SHOPS.length} <small>곳</small></dd></div></dl>
    <p className="day-summary-note">주식의 가치 변화와 배당은 달라요. 배당은 수령을 확인한 뒤 가진 코인에 더해져요.</p>
  </section>;
}

export default function RoundReview({ record, scenario }: { record: RoundRecord; scenario: Scenario }) {
  return <section className="round-review" aria-label="가게에서 생긴 변화">
    <div className="review-heading"><span className="small-label">MY CHOICE & WHAT HAPPENED</span><h2>가게에서 생긴 변화</h2><p>{scenario.emoji} {scenario.news}</p></div>
    <div className="review-table-wrap"><table><caption className="sr-only">가게별 보유 주식, 예상, 실제 가격 변화</caption><thead><tr><th scope="col">가게 / 내 주식</th><th scope="col">내 예상</th><th scope="col">실제 변화</th></tr></thead><tbody>{SHOPS.map(shop => {
      const up = record.after[shop.id] > record.before[shop.id];
      return <tr key={shop.id}><th scope="row"><span aria-hidden="true">{shop.emoji} </span>{shop.name}<small>{record.holdings[shop.id]}주 보유</small></th><td>{!record.predictions[shop.id] ? '관찰한 날' : record.predictions[shop.id] === 'up' ? '↗ 오를 것 같아' : '↘ 내릴 것 같아'}</td><td><strong className={up ? 'review-up' : 'review-down'}>{record.before[shop.id]} → {record.after[shop.id]} <small>코인</small></strong>{record.predictions[shop.id] && <span>{record.predictions[shop.id] === (up ? 'up' : 'down') ? '예상과 같았어' : '예상과 달랐어'}</span>}</td></tr>;
    })}</tbody></table></div>
  </section>;
}
