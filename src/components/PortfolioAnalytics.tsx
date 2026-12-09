import React from 'react';
import { useGame } from '../context/GameContext';
import { formatKRW } from '../utils/format';
import { TrendingUp, PieChart, Coins } from 'lucide-react';

export const PortfolioAnalytics: React.FC = () => {
  const {
    cash,
    species,
    ownedGeese,
    history,
    totalPortfolioValue,
    totalAssets
  } = useGame();

  // Calculate allocations
  const allocations = species.map(sp => {
    const count = ownedGeese[sp.id]?.count || 0;
    const value = count * sp.currentPrice;
    const percent = totalAssets > 0 ? (value / totalAssets) * 100 : 0;
    return {
      species: sp,
      value,
      percent
    };
  }).filter(item => item.value > 0);

  const cashPercent = totalAssets > 0 ? (cash / totalAssets) * 100 : 0;

  // Total cumulative dividends earned
  const totalDividendsEarned = history.reduce((acc, h) => acc + h.dividendEarnings, 0);

  // Simple SVG Line Chart for History
  const historyData = history.slice(-15);
  const minAsset = Math.min(...historyData.map(h => h.totalAssets));
  const maxAsset = Math.max(...historyData.map(h => h.totalAssets));
  const assetRange = maxAsset - minAsset || 1;

  const svgWidth = 460;
  const svgHeight = 120;

  const points = historyData.map((h, i) => {
    const x = historyData.length > 1 ? (i / (historyData.length - 1)) * (svgWidth - 20) + 10 : svgWidth / 2;
    const y = svgHeight - 15 - ((h.totalAssets - minAsset) / assetRange) * (svgHeight - 30);
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-2">
          <TrendingUp className="w-5 h-5 text-amber-400" />
          <h2 className="text-base font-bold text-slate-100">자산 성장 곡선 및 포트폴리오 비중</h2>
        </div>
        <div className="text-xs text-slate-400 flex items-center gap-1.5">
          <Coins className="w-4 h-4 text-amber-400" />
          <span>누적 배당알 수익: <strong className="text-amber-300">{formatKRW(totalDividendsEarned)}</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart */}
        <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between">
          <div className="flex justify-between items-center text-xs mb-2">
            <span className="text-slate-400 font-semibold">총 자산 추이 (최근 15개월)</span>
            <span className="text-amber-300 font-bold">{formatKRW(totalAssets)}</span>
          </div>

          <div className="w-full overflow-hidden flex items-center justify-center my-2">
            {historyData.length > 1 ? (
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-28 overflow-visible">
                {/* Gradient area under line */}
                <defs>
                  <linearGradient id="assetGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <polygon
                  fill="url(#assetGradient)"
                  points={`10,${svgHeight - 10} ${points} ${svgWidth - 10},${svgHeight - 10}`}
                />
                <polyline
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points}
                />
              </svg>
            ) : (
              <p className="text-xs text-slate-500 py-6">다음 달을 진행하면 자산 추이가 기록됩니다.</p>
            )}
          </div>

          <div className="flex justify-between text-[11px] text-slate-500 border-t border-slate-800/60 pt-2">
            <span>시작 시점: {history[0]?.monthString}</span>
            <span>현재: {history[history.length - 1]?.monthString}</span>
          </div>
        </div>

        {/* Portfolio Allocation Bars */}
        <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80 flex flex-col justify-between">
          <div className="flex justify-between items-center text-xs mb-3">
            <span className="text-slate-400 font-semibold flex items-center gap-1.5">
              <PieChart className="w-4 h-4 text-emerald-400" /> 자산 배분 비중
            </span>
            <span className="text-slate-400">총 {allocations.length + (cash > 0 ? 1 : 0)}개 자산군</span>
          </div>

          {/* Allocation Bar */}
          <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden flex mb-4 border border-slate-700">
            {cashPercent > 0 && (
              <div
                style={{ width: `${cashPercent}%` }}
                className="bg-emerald-500 h-full transition-all duration-300"
                title={`현금: ${cashPercent.toFixed(1)}%`}
              />
            )}
            {allocations.map((item, idx) => {
              const colors = ['bg-amber-400', 'bg-blue-400', 'bg-purple-400', 'bg-rose-400', 'bg-teal-400', 'bg-indigo-400'];
              return (
                <div
                  key={item.species.id}
                  style={{ width: `${item.percent}%` }}
                  className={`${colors[idx % colors.length]} h-full transition-all duration-300`}
                  title={`${item.species.name}: ${item.percent.toFixed(1)}%`}
                />
              );
            })}
          </div>

          {/* Legend Items */}
          <div className="space-y-1.5 text-xs max-h-28 overflow-y-auto pr-1">
            <div className="flex justify-between items-center text-slate-300">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                <span>현금 자산</span>
              </div>
              <span className="font-semibold text-emerald-400">
                {formatKRW(cash)} ({cashPercent.toFixed(1)}%)
              </span>
            </div>

            {allocations.map(item => (
              <div key={item.species.id} className="flex justify-between items-center text-slate-300">
                <div className="flex items-center space-x-2 truncate">
                  <span>{item.species.emoji}</span>
                  <span className="truncate">{item.species.name}</span>
                </div>
                <span className="font-semibold text-slate-200 whitespace-nowrap">
                  {formatKRW(item.value)} ({item.percent.toFixed(1)}%)
                </span>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
};
