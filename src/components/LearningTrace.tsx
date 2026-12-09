import { JourneyV3, learningTrace, predictionLabel, stanceLabels } from '../townV3';
import { SHOPS, ShopId } from '../townGame';
import scenarios from '../../shared/scenarios.json';

export default function LearningTrace({ journey, round, shopId }: { journey: JourneyV3; round: number; shopId: ShopId }) {
  const trace = learningTrace(journey, round, shopId);
  const shop = SHOPS.find(s => s.id === shopId)!;
  const hasResult = trace.before !== undefined && trace.after !== undefined;
  return <section className="v3-learning-trace" aria-label={`${round + 1}일째 ${shop.shortName}의 선택과 변화`}>
    <h3>{shop.emoji} {shop.shortName} · 나의 선택과 변화</h3>
    <dl>
      <div><dt>내가 본 단서</dt><dd className={trace.observation ? '' : 'v3-trace-empty'}>{trace.observation || '이번에는 단서를 남기지 않았어.'}</dd></div>
      <div><dt>그때의 생각</dt><dd className={trace.reason ? '' : 'v3-trace-empty'}>{trace.reason || '이번에는 생각을 남기지 않았어.'}</dd></div>
      <div><dt>나의 선택</dt><dd>{trace.choice}{trace.waited && (trace.bought > 0 || trace.sold > 0) && <span className="v3-trace-detail">이날 기다리기도 선택했어.</span>}<span className="v3-trace-detail">{hasResult ? '결과를 만날 때' : '현재'} {trace.holding}주 보유</span></dd></div>
      <div><dt>나의 예상</dt><dd className={trace.prediction ? '' : 'v3-trace-empty'}>{trace.prediction ? predictionLabel(trace.prediction) : '예상은 남기지 않았어.'}</dd></div>
      {hasResult && <div className="v3-trace-result"><dt>실제로 일어난 일</dt><dd><strong>{trace.before} → {trace.after}코인 / 1주</strong><span className="v3-trace-detail">{trace.after! > trace.before! ? '↑' : trace.after! < trace.before! ? '↓' : '→'} {Math.abs(trace.after! - trace.before!)}코인 {trace.after! > trace.before! ? '올랐어' : trace.after! < trace.before! ? '내렸어' : '변화 없음'}</span></dd><dt>마을 규칙에 따른 이유</dt><dd>{scenarios[round].reasons[shopId]}</dd></div>}
      {hasResult && <div className="v3-trace-reflection"><dt>지금의 생각</dt><dd>{trace.reflection ? <>{trace.reflection.stance && <strong>{stanceLabels[trace.reflection.stance]}</strong>}{trace.reflection.answer && <span className="v3-trace-detail">{trace.reflection.answer}</span>}{!trace.reflection.answer && <span className="v3-trace-empty">글은 남기지 않았어.</span>}</> : <span className="v3-trace-empty">아직 이 가게의 돌아보기를 남기지 않았어.</span>}</dd></div>}
    </dl>
  </section>;
}
