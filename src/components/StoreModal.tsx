import React from 'react';
import { useGame } from '../context/GameContext';
import { formatKRW } from '../utils/format';
import { X, Store, Check, ArrowUpRight } from 'lucide-react';

export const StoreModal: React.FC = () => {
  const {
    cash,
    upgrades,
    isStoreOpen,
    setIsStoreOpen,
    buyUpgrade
  } = useGame();

  if (!isStoreOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={() => setIsStoreOpen(false)}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-3 mb-5">
          <div className="text-3xl p-2.5 bg-slate-800 border border-slate-700 rounded-2xl">
            🏬
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-slate-100 flex items-center gap-2">
              <span>농장 장비 & 금융공학 상점</span>
            </h3>
            <p className="text-xs text-slate-400">
              농장 효율을 극대화하고 시장 위기로부터 거위들을 지키는 아이템을 연구하세요.
            </p>
          </div>
        </div>

        {/* Available Cash */}
        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 mb-4 flex justify-between items-center text-xs">
          <span className="text-slate-400 font-semibold">사용 가능 자금</span>
          <span className="text-emerald-400 font-bold text-sm">{formatKRW(cash)}</span>
        </div>

        {/* Upgrade Cards */}
        <div className="space-y-3">
          {upgrades.map(item => {
            const isMax = item.level >= item.maxLevel;
            const canAfford = cash >= item.cost;

            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition ${
                  isMax 
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-80' 
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start space-x-3">
                    <div className="text-2xl p-2 rounded-xl bg-slate-900 border border-slate-800">
                      {item.icon}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-bold text-sm text-slate-100">{item.name}</h4>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                          Lv.{item.level} / {item.maxLevel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                      <div className="text-[11px] text-amber-300 font-semibold mt-1">
                        효과: {item.effectDescription}
                      </div>
                    </div>
                  </div>

                  {/* Buy / Status button */}
                  <div className="text-right whitespace-nowrap">
                    {isMax ? (
                      <span className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                        <Check className="w-3.5 h-3.5" /> 완료
                      </span>
                    ) : (
                      <button
                        onClick={() => buyUpgrade(item.id)}
                        disabled={!canAfford}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 ${
                          canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                            : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        <span>{formatKRW(item.cost)}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
};
