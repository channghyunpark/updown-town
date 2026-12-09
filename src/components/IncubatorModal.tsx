import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { formatKRW } from '../utils/format';
import { X, Sparkles, Egg, ArrowRight, HelpCircle } from 'lucide-react';

export const IncubatorModal: React.FC = () => {
  const {
    cash,
    species,
    upgrades,
    isIncubatorOpen,
    setIsIncubatorOpen,
    incubateEggToReinvest
  } = useGame();

  const [selectedTargetSpeciesId, setSelectedTargetSpeciesId] = useState<string>(species[0]?.id || '');
  const [reinvestBudget, setReinvestBudget] = useState<number>(Math.min(cash, 1000000));

  if (!isIncubatorOpen) return null;

  const incubatorLevel = upgrades.find(u => u.id === 'incubator-drip')?.level || 0;
  const bonusMultiplier = 1 + (incubatorLevel * 0.1);
  const targetSpecies = species.find(s => s.id === selectedTargetSpeciesId) || species[0];

  const estimatedGeese = targetSpecies 
    ? Math.floor((reinvestBudget * bonusMultiplier) / targetSpecies.currentPrice)
    : 0;

  const handleIncubate = () => {
    if (reinvestBudget <= 0) return;
    const ok = incubateEggToReinvest(selectedTargetSpeciesId, reinvestBudget);
    if (ok) {
      setIsIncubatorOpen(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-amber-500/40 w-full max-w-lg rounded-2xl p-6 shadow-2xl relative">
        
        {/* Close Button */}
        <button
          onClick={() => setIsIncubatorOpen(false)}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-3 mb-4">
          <div className="text-3xl p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-400">
            🐣
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-slate-100 flex items-center gap-2">
              <span>복리의 마법 인큐베이터</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                DRIP 시스템
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              배당으로 얻은 황금알을 현금으로 쓰지 않고, 새끼 거위로 부화시켜 복리를 누리세요!
            </p>
          </div>
        </div>

        {/* Education Box */}
        <div className="bg-amber-950/20 border border-amber-500/30 p-3.5 rounded-xl mb-5 text-xs text-amber-200/90 space-y-1">
          <div className="font-bold text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>워런 버핏의 스노우볼 원리 (배당 재투자)</span>
          </div>
          <p className="text-slate-300">
            거위가 낳은 황금알을 부화시켜 새로운 거위로 키우면, 다음 달에는 <strong>더 많은 거위가 더 많은 알</strong>을 낳게 됩니다.
          </p>
          {incubatorLevel > 0 && (
            <div className="text-emerald-400 font-semibold pt-1">
              ✨ 인큐베이터 연구 효과: 부화 효율 +{(incubatorLevel * 10)}% 적용 중!
            </div>
          )}
        </div>

        {/* Target Species Selection */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-400 mb-2">
            부화시켜 새로 키울 거위 선택
          </label>
          <div className="grid grid-cols-2 gap-2">
            {species.map(sp => (
              <button
                key={sp.id}
                onClick={() => setSelectedTargetSpeciesId(sp.id)}
                className={`p-2.5 rounded-xl border text-left flex items-center space-x-2 transition ${
                  selectedTargetSpeciesId === sp.id
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-md'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                <span className="text-2xl">{sp.emoji}</span>
                <div className="min-w-0">
                  <div className="font-bold text-xs truncate">{sp.name}</div>
                  <div className="text-[10px] text-slate-400">{formatKRW(sp.currentPrice)}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Reinvestment Budget Amount */}
        <div className="mb-5">
          <div className="flex justify-between items-center text-xs mb-2">
            <span className="text-slate-400 font-semibold">재투자할 자금 설정</span>
            <span className="text-slate-400">
              보유 현금: <strong className="text-emerald-400">{formatKRW(cash)}</strong>
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="range"
              min={0}
              max={Math.max(0, cash)}
              step={100000}
              value={reinvestBudget}
              onChange={(e) => setReinvestBudget(Number(e.target.value))}
              className="flex-1 accent-amber-500"
            />
          </div>

          <div className="flex items-center justify-between mt-2">
            <span className="text-sm font-extrabold text-amber-300">
              {formatKRW(reinvestBudget)}
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setReinvestBudget(Math.floor(cash * 0.25))}
                className="px-2 py-0.5 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700"
              >
                25%
              </button>
              <button
                onClick={() => setReinvestBudget(Math.floor(cash * 0.5))}
                className="px-2 py-0.5 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-300 rounded border border-slate-700"
              >
                50%
              </button>
              <button
                onClick={() => setReinvestBudget(cash)}
                className="px-2 py-0.5 text-[11px] bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded font-bold border border-amber-500/30"
              >
                전액
              </button>
            </div>
          </div>
        </div>

        {/* Expected Hatching Output */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 mb-6 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-xl">
              🐣
            </div>
            <div>
              <span className="text-xs text-slate-400 block">예상 부화 결과</span>
              <span className="text-sm font-bold text-slate-200">
                {targetSpecies?.name} <strong className="text-amber-400 text-base">{estimatedGeese}마리</strong>
              </span>
            </div>
          </div>
          <span className="text-xs text-emerald-400 font-semibold bg-emerald-950/40 px-2 py-1 rounded border border-emerald-500/30">
            복리 씨앗 탄생!
          </span>
        </div>

        {/* Hatch Button */}
        <button
          onClick={handleIncubate}
          disabled={estimatedGeese <= 0 || reinvestBudget <= 0}
          className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-600 text-slate-950 font-extrabold rounded-xl shadow-lg shadow-amber-500/20 transition flex items-center justify-center space-x-2 text-sm"
        >
          <Sparkles className="w-4 h-4" />
          <span>황금알 부화시키기 (새끼 거위 {estimatedGeese}마리 획득)</span>
        </button>

      </div>
    </div>
  );
};
