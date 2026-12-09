import React from 'react';
import { useGame } from '../context/GameContext';
import { formatKRW } from '../utils/format';
import { 
  Egg, 
  Store, 
  HelpCircle, 
  RotateCcw, 
  TrendingUp, 
  ArrowRight,
  Sparkles,
  Wheat,
  PiggyBank
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    cash,
    monthString,
    totalPortfolioValue,
    totalAssets,
    targetWealth,
    progressPercent,
    monthlyFeedCost,
    estimatedMonthlyDividends,
    advanceTurn,
    setIsIncubatorOpen,
    setIsStoreOpen,
    setIsHelpOpen,
    resetGame,
    activeEggs,
    harvestAllEggs
  } = useGame();

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 shadow-xl sticky top-0 z-30">
      {/* Top Banner: Stats */}
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          
          {/* Logo & Game Title */}
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-300 flex items-center justify-center shadow-lg shadow-amber-500/20 text-2xl animate-pulse-subtle">
              🪿
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
                  황금알 거위 농장
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                  Stock Tycoon
                </span>
              </div>
              <p className="text-xs text-slate-400">
                현재 시기: <span className="text-amber-300 font-bold">{monthString}</span>
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80">
            {/* 총 자산 */}
            <div className="px-2">
              <span className="text-[11px] text-slate-400 font-medium block">총 자산</span>
              <span className="text-sm sm:text-base font-bold text-amber-300">
                {formatKRW(totalAssets)}
              </span>
            </div>

            {/* 보유 현금 */}
            <div className="px-2 border-l border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium block">보유 현금</span>
              <span className={`text-sm sm:text-base font-bold ${cash < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {formatKRW(cash)}
              </span>
            </div>

            {/* 거위 평가액 */}
            <div className="px-2 border-l border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium block">거위 몸값</span>
              <span className="text-sm sm:text-base font-bold text-blue-400">
                {formatKRW(totalPortfolioValue)}
              </span>
            </div>

            {/* 월 예상 배당 알 */}
            <div className="px-2 border-l border-slate-800">
              <span className="text-[11px] text-slate-400 font-medium block flex items-center gap-1">
                <Egg className="w-3 h-3 text-amber-400" /> 월 배당알
              </span>
              <span className="text-sm sm:text-base font-bold text-yellow-400">
                +{formatKRW(estimatedMonthlyDividends)}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
            {/* 상점 */}
            <button
              onClick={() => setIsStoreOpen(true)}
              className="p-2 sm:px-3 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition border border-slate-700 hover:border-slate-600"
              title="농장 상점"
            >
              <Store className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">농장 상점</span>
            </button>

            {/* 인큐베이터 (DRIP) */}
            <button
              onClick={() => setIsIncubatorOpen(true)}
              className="p-2 sm:px-3 sm:py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition border border-amber-500/30"
              title="DRIP 부화기"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">DRIP 부화기</span>
            </button>

            {/* 도움말 */}
            <button
              onClick={() => setIsHelpOpen(true)}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition border border-slate-700"
              title="투자 가이드 & 메타포 설명"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* 재시작 */}
            <button
              onClick={() => {
                if (window.confirm('게임을 처음부터 다시 시작하시겠습니까?')) {
                  resetGame();
                }
              }}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 rounded-lg transition border border-slate-700"
              title="초기화"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* 다음 달 턴 넘기기 버튼 */}
            <button
              onClick={advanceTurn}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-extrabold rounded-xl shadow-lg shadow-amber-500/30 hover:shadow-amber-500/50 flex items-center space-x-2 transition transform active:scale-95 text-sm"
            >
              <span>다음 달 진행</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Retirement Progress Bar & Status info */}
        <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between text-xs gap-3">
          <div className="flex-1 min-w-[240px] flex items-center space-x-3">
            <span className="text-slate-400 font-medium whitespace-nowrap flex items-center gap-1">
              <PiggyBank className="w-3.5 h-3.5 text-amber-400" /> 은퇴 목표 (10억 원):
            </span>
            <div className="flex-1 bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700">
              <div 
                className="bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="font-bold text-amber-300 whitespace-nowrap">
              {progressPercent.toFixed(1)}%
            </span>
          </div>

          <div className="flex items-center space-x-4 text-slate-400">
            <span className="flex items-center gap-1">
              <Wheat className="w-3.5 h-3.5 text-slate-500" /> 월 사료비: <strong className="text-slate-300 font-medium">-{formatKRW(monthlyFeedCost)}</strong>
            </span>
            {activeEggs.length > 0 && (
              <button 
                onClick={harvestAllEggs}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 hover:bg-amber-400/30 border border-amber-400/40 font-bold transition animate-bounce-slow"
              >
                <Egg className="w-3 h-3 text-amber-400" /> 알 {activeEggs.length}개 발견! 모두 수확
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
