import React from 'react';
import { useGame } from '../context/GameContext';
import { X, BookOpen, Lightbulb, CheckCircle2 } from 'lucide-react';

export const HelpModal: React.FC = () => {
  const { isHelpOpen, setIsHelpOpen } = useGame();

  if (!isHelpOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={() => setIsHelpOpen(false)}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-3 mb-6">
          <div className="text-3xl p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-400">
            📖
          </div>
          <div>
            <h3 className="font-extrabold text-xl text-slate-100">
              투자 철학: '황금알을 낳는 거위' 메타포
            </h3>
            <p className="text-xs text-slate-400">
              주식 투자의 본질과 이 게임이 전달하고자 하는 금융 지혜
            </p>
          </div>
        </div>

        {/* Metaphor List */}
        <div className="space-y-4 text-xs leading-relaxed text-slate-300">
          
          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800">
            <h4 className="font-bold text-amber-300 text-sm mb-1.5 flex items-center gap-1.5">
              <span>1. 거위와 황금알 (자산 vs 현금흐름)</span>
            </h4>
            <p>
              우화에서 욕심 많은 농부는 매일 황금알 하나를 낳아주는 거위의 배를 갈랐다가 결국 아무것도 얻지 못했습니다. 
              주식 시장에서 <strong>거위는 자본(우량 주식)</strong>이며, <strong>황금알은 그 자본이 낳아주는 배당금과 현금흐름</strong>입니다.
              단기 소비를 위해 거위의 배를 가르지 마세요!
            </p>
          </div>

          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800">
            <h4 className="font-bold text-amber-300 text-sm mb-1.5 flex items-center gap-1.5">
              <span>2. 복리의 마법과 DRIP (배당 재투자)</span>
            </h4>
            <p>
              거위가 낳은 황금알을 부화기(인큐베이터)에 넣어 <strong>새끼 거위</strong>로 부화시키세요! 
              다음 달에는 1마리가 아닌 2마리가 알을 낳고, 그 알들이 다시 4마리, 8마리가 되는 <strong>지수함수적 복리 효과</strong>를 체험할 수 있습니다.
            </p>
          </div>

          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800">
            <h4 className="font-bold text-amber-300 text-sm mb-1.5 flex items-center gap-1.5">
              <span>3. 거위의 종류와 포트폴리오 다각화</span>
            </h4>
            <ul className="list-disc list-inside space-y-1 text-slate-400 mt-1">
              <li><strong className="text-slate-200">배당 거위 (코카꽥라, 리얼티꽥컴)</strong>: 시세 변동은 작지만 매달 꾸준히 황금알을 안겨줍니다.</li>
              <li><strong className="text-slate-200">성장 거위 (꽥비디아, 테슬꽥)</strong>: 알은 적지만 미래 혁신으로 몸집(주가)이 거대해집니다.</li>
              <li><strong className="text-slate-200">지수 둥지 (S&P 500)</strong>: 미국 우량 거위 500마리를 모아 장기 우상향을 보장합니다.</li>
              <li><strong className="text-slate-200">방어 거위 (국채)</strong>: 시장이 폭락할 때 유일하게 웃는 수호 거위입니다.</li>
            </ul>
          </div>

          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800">
            <h4 className="font-bold text-amber-300 text-sm mb-1.5 flex items-center gap-1.5">
              <span>4. 블랙 스완(Black Swan)의 위기</span>
            </h4>
            <p>
              누구도 예측하지 못한 금융 위기가 오면 주식 시장이 얼어붙습니다. 이때 몰빵 투자한 농부는 파산할 수 있지만, 
              안전자산을 섞고 헤지 울타리를 세운 농부는 오히려 <strong>저가에 좋은 거위를 매수하는 절호의 기회</strong>로 삼을 수 있습니다.
            </p>
          </div>

          <div className="bg-amber-950/20 border border-amber-500/30 p-4 rounded-xl">
            <h4 className="font-bold text-amber-300 text-sm mb-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>최종 승리 목표</span>
            </h4>
            <p className="text-slate-300">
              시장의 풍파를 견디며 총 자산 <strong>10억 원</strong>을 달성하여, 매달 일하지 않고도 거위들이 낳는 황금알만으로 풍요롭게 살아가는 <strong>'황금알 파이어족'</strong>으로 은퇴하세요!
            </p>
          </div>

        </div>

      </div>
    </div>
  );
};
