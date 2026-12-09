import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { GooseCategory, GooseSpecies } from '../types/game';
import { formatKRW, formatPercent } from '../utils/format';
import { Sparkline } from './Sparkline';
import { 
  TrendingUp, 
  TrendingDown, 
  Egg, 
  Wheat, 
  ShoppingBag, 
  Sparkles,
  Info
} from 'lucide-react';

const CATEGORY_NAMES: Record<string, string> = {
  ALL: '전체 거위',
  DIVIDEND: '배당 우량 거위 🥚',
  GROWTH: '빅테크 성장 거위 🚀',
  INDEX_NEST: '지수 둥지(ETF) 🪺',
  DEFENSIVE: '방어/채권 거위 🛡️',
  MEME: '밈/작전 거위 🐕',
};

export const MarketExchange: React.FC = () => {
  const { species, ownedGeese, setSelectedSpecies } = useGame();
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');

  const filteredSpecies = species.filter(sp => {
    if (selectedFilter === 'ALL') return true;
    return sp.category === selectedFilter;
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
      {/* Title & Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <span>증권 거위 거래소</span>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                실시간 거래
              </span>
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            거위의 특성(배당수익률, 성장잠재력, 사료 유지비)을 비교하여 포트폴리오를 구성하세요.
          </p>
        </div>

        {/* Categories */}
        <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          {Object.entries(CATEGORY_NAMES).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSelectedFilter(key)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                selectedFilter === key
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Species Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSpecies.map(sp => {
          const owned = ownedGeese[sp.id] || { count: 0, averageBuyPrice: 0 };
          const prevPrice = sp.priceHistory[sp.priceHistory.length - 2] || sp.currentPrice;
          const priceChange = (sp.currentPrice - prevPrice) / prevPrice;
          const isUp = priceChange >= 0;

          // Return on investment for owned
          const totalValuation = owned.count * sp.currentPrice;
          const profitRate = owned.averageBuyPrice > 0 
            ? ((sp.currentPrice - owned.averageBuyPrice) / owned.averageBuyPrice) 
            : 0;

          return (
            <div
              key={sp.id}
              className="bg-slate-950/60 hover:bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl p-4 transition-all duration-200 flex flex-col justify-between group shadow-lg"
            >
              <div>
                {/* Header: Name, Ticker, Category */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className="text-2xl p-2 rounded-xl bg-slate-800/80 border border-slate-700/50">
                      {sp.emoji}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-100 group-hover:text-amber-300 transition text-sm">
                        {sp.name}
                      </h3>
                      <div className="flex items-center space-x-1.5 mt-0.5">
                        <span className="text-[10px] text-slate-400 font-mono px-1 bg-slate-900 rounded border border-slate-800">
                          {sp.ticker}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {CATEGORY_NAMES[sp.category]?.split(' ')[0]}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Sparkline & Current Price */}
                  <div className="text-right">
                    <div className="text-base font-extrabold text-slate-100">
                      {formatKRW(sp.currentPrice)}
                    </div>
                    <div className={`text-xs font-semibold flex items-center justify-end gap-0.5 ${isUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      <span>{formatPercent(priceChange)}</span>
                    </div>
                  </div>
                </div>

                {/* Sparkline chart */}
                <div className="my-3 flex items-center justify-between bg-slate-900/60 px-2.5 py-1.5 rounded-lg border border-slate-800/60">
                  <span className="text-[10px] text-slate-400 font-medium">최근 시세 추이</span>
                  <Sparkline data={sp.priceHistory} width={110} height={26} />
                </div>

                {/* Description */}
                <p className="text-xs text-slate-400 mb-3 line-clamp-2">
                  {sp.description}
                </p>

                {/* Goose Stats Table */}
                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-900/40 p-2.5 rounded-lg border border-slate-800/40 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Egg className="w-3 h-3 text-amber-400" /> 연 배당수익:
                    </span>
                    <strong className="text-amber-300 font-bold">
                      {(sp.dividendYield * 100).toFixed(1)}%
                    </strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Wheat className="w-3 h-3 text-slate-500" /> 월 사료비:
                    </span>
                    <strong className="text-slate-300">
                      {formatKRW(sp.feedCost)}/마리
                    </strong>
                  </div>
                </div>

                {/* Owned Stats */}
                {owned.count > 0 && (
                  <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-lg p-2.5 mb-3 text-xs">
                    <div className="flex justify-between items-center text-emerald-300 font-semibold mb-1">
                      <span>내 농장 보유: {owned.count}마리</span>
                      <span>평가액: {formatKRW(totalValuation)}</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-400 text-[11px]">
                      <span>평단가: {formatKRW(owned.averageBuyPrice)}</span>
                      <span className={profitRate >= 0 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                        수익률: {formatPercent(profitRate)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Button */}
              <button
                onClick={() => setSelectedSpecies(sp)}
                className="w-full py-2 bg-slate-800 hover:bg-amber-500 text-slate-200 hover:text-slate-950 font-bold text-xs rounded-xl transition flex items-center justify-center space-x-1.5 border border-slate-700 hover:border-amber-400"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>매수 / 매도 주문하기</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
