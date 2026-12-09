import React from 'react';
import { useGame } from '../context/GameContext';
import { formatKRW } from '../utils/format';
import { Trophy, Sparkles, RotateCcw } from 'lucide-react';

export const VictoryModal: React.FC = () => {
  const {
    isVictory,
    totalAssets,
    turn,
    monthString,
    resetGame
  } = useGame();

  if (!isVictory) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border-2 border-amber-400 w-full max-w-lg rounded-3xl p-8 shadow-2xl relative text-center">
        
        <div className="w-20 h-20 mx-auto mb-4 rounded-3xl bg-gradient-to-tr from-amber-500 to-yellow-300 flex items-center justify-center shadow-2xl shadow-amber-500/50 text-4xl animate-bounce">
          🏆
        </div>

        <span className="text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 inline-block mb-2">
          은퇴 목표 10억 달성!
        </span>

        <h2 className="text-2xl font-black text-slate-100 mb-2">
          황금알 파이어족(FIRE) 등극을 축하합니다!
        </h2>

        <p className="text-xs text-slate-300 mb-6 leading-relaxed">
          당신은 시장의 변동성과 블랙스완을 현명하게 이겨내고, 
          황금알을 낳는 거위들의 복리 마법을 통해 
          <strong className="text-amber-300"> {monthString} (총 {turn}개월)</strong> 만에 
          영원한 경제적 자유를 달성했습니다!
        </p>

        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 mb-6 space-y-2 text-xs">
          <div className="flex justify-between text-slate-400">
            <span>최종 총 자산</span>
            <strong className="text-amber-300 text-sm">{formatKRW(totalAssets)}</strong>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>달성 소요 기간</span>
            <strong className="text-slate-200">{monthString}</strong>
          </div>
        </div>

        <button
          onClick={resetGame}
          className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black rounded-xl shadow-lg transition flex items-center justify-center space-x-2 text-sm"
        >
          <RotateCcw className="w-4 h-4" />
          <span>새로운 거위 농장으로 다시 도전하기</span>
        </button>

      </div>
    </div>
  );
};
