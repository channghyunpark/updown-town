import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { GooseSpecies } from '../types/game';
import { formatKRW } from '../utils/format';
import { Egg, Sparkles, Feather, Volume2 } from 'lucide-react';

export const FarmView: React.FC = () => {
  const {
    species,
    ownedGeese,
    activeEggs,
    harvestEgg,
    harvestAllEggs,
    clickGoose
  } = useGame();

  // Floating text feedback when collecting eggs
  const [floatingTexts, setFloatingTexts] = useState<{ id: number; text: string; x: number; y: number }[]>([]);

  const handleEggClick = (e: React.MouseEvent, eggId: string, value: number) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setFloatingTexts(prev => [
      ...prev,
      {
        id,
        text: `+${formatKRW(value)}`,
        x: rect.left,
        y: rect.top
      }
    ]);
    setTimeout(() => {
      setFloatingTexts(prev => prev.filter(item => item.id !== id));
    }, 1200);

    harvestEgg(eggId);
  };

  // Compute total geese count
  const totalGeeseCount = Object.values(ownedGeese).reduce((acc, g) => acc + g.count, 0);

  // Group owned species for visualization
  const activeSpeciesList = species.filter(s => (ownedGeese[s.id]?.count || 0) > 0);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-emerald-800/40 shadow-2xl bg-gradient-to-b from-sky-900 via-emerald-950 to-green-950 min-h-[380px] p-6 flex flex-col justify-between">
      
      {/* Background decorations: Clouds & Sun & Pond */}
      <div className="absolute top-4 left-8 text-3xl opacity-30 select-none pointer-events-none">☁️</div>
      <div className="absolute top-8 right-24 text-2xl opacity-20 select-none pointer-events-none">☁️</div>
      <div className="absolute top-4 right-6 text-4xl opacity-80 select-none pointer-events-none">☀️</div>

      {/* Pond Area */}
      <div className="absolute bottom-6 right-8 w-64 h-32 rounded-full bg-cyan-700/30 border-2 border-cyan-500/30 backdrop-blur-sm pointer-events-none flex items-center justify-center">
        <span className="text-cyan-300/40 text-xs font-semibold tracking-wider">잔잔한 배당 호수 🌊</span>
      </div>

      {/* Top Farm Info Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 backdrop-blur-md p-3 rounded-xl border border-emerald-500/20 max-w-xl">
        <div className="flex items-center space-x-2">
          <span className="text-lg">🏡</span>
          <div>
            <h2 className="font-bold text-sm text-emerald-200">내 거위 농장 목초지</h2>
            <p className="text-xs text-slate-300">
              총 <strong className="text-amber-400 font-bold">{totalGeeseCount}마리</strong>의 거위가 황금알을 낳고 있습니다.
            </p>
          </div>
        </div>

        {activeEggs.length > 0 ? (
          <button
            onClick={harvestAllEggs}
            className="px-3 py-1.5 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-extrabold text-xs rounded-lg shadow-md flex items-center space-x-1 transition active:scale-95 animate-pulse"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>알 {activeEggs.length}개 전부 줍기</span>
          </button>
        ) : (
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Egg className="w-3 h-3 text-slate-500" /> 다음 달에 알을 낳습니다
          </span>
        )}
      </div>

      {/* Pasture Canvas: Geese roaming around */}
      <div className="relative z-10 my-4 flex-1 flex flex-wrap items-center content-center gap-6 p-4">
        {totalGeeseCount === 0 ? (
          <div className="w-full text-center py-10 bg-slate-900/60 rounded-xl border border-dashed border-slate-700">
            <p className="text-4xl mb-2">🪹</p>
            <p className="text-slate-300 font-bold text-sm">농장에 거위가 한 마리도 없습니다!</p>
            <p className="text-slate-400 text-xs mt-1">
              아래 <span className="text-amber-300 font-semibold">[거위 거래소]</span>에서 첫 번째 황금알 거위를 분양받아보세요.
            </p>
          </div>
        ) : (
          activeSpeciesList.map((sp) => {
            const count = ownedGeese[sp.id]?.count || 0;
            // Render flock of this species
            return (
              <div
                key={sp.id}
                onClick={() => clickGoose(sp)}
                className="group relative cursor-pointer bg-slate-900/70 hover:bg-slate-800/90 border border-slate-700/60 hover:border-amber-400/60 p-3 rounded-2xl backdrop-blur-sm transition-all duration-300 transform hover:-translate-y-1 hover:shadow-xl hover:shadow-amber-500/10 flex items-center space-x-3"
              >
                {/* Goose avatar & animation */}
                <div className="relative">
                  <div className="text-3xl sm:text-4xl filter drop-shadow animate-wiggle select-none">
                    🪿
                  </div>
                  <span className="absolute -top-1 -right-1 text-xs bg-slate-950 border border-slate-700 px-1.5 py-0.2 rounded-full">
                    {sp.emoji}
                  </span>
                </div>

                <div>
                  <div className="flex items-center space-x-1.5">
                    <span className="font-bold text-xs sm:text-sm text-slate-100 group-hover:text-amber-300 transition">
                      {sp.name}
                    </span>
                    <Volume2 className="w-3 h-3 text-slate-500 group-hover:text-amber-400 opacity-0 group-hover:opacity-100 transition" />
                  </div>
                  <div className="flex items-center space-x-2 text-[11px] text-slate-400 mt-0.5">
                    <span className="bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-semibold">
                      {count}마리
                    </span>
                    <span>시세 {formatKRW(sp.currentPrice)}</span>
                  </div>
                </div>

                {/* Click tooltip hint */}
                <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 bg-slate-950 text-amber-300 text-[10px] px-2 py-0.5 rounded shadow pointer-events-none opacity-0 group-hover:opacity-100 transition whitespace-nowrap border border-slate-800 z-20">
                  클릭해서 거위와 대화 꽥!
                </div>
              </div>
            );
          })
        )}

        {/* Eggs spawned on the pasture */}
        {activeEggs.map((egg) => (
          <div
            key={egg.id}
            onClick={(e) => handleEggClick(e, egg.id, egg.value)}
            style={{
              position: 'absolute',
              left: `${egg.x}%`,
              top: `${egg.y}%`,
            }}
            className="group cursor-pointer transform -translate-x-1/2 -translate-y-1/2 transition active:scale-125 z-20"
          >
            <div className="relative">
              {egg.type === 'DIAMOND' ? (
                <div className="text-3xl animate-bounce filter drop-shadow-[0_0_12px_rgba(56,189,248,0.8)]">
                  💎🥚
                </div>
              ) : egg.type === 'GOLDEN' ? (
                <div className="text-3xl animate-bounce filter drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]">
                  ✨🥚
                </div>
              ) : (
                <div className="text-2xl animate-bounce-slow filter drop-shadow">
                  🥚
                </div>
              )}

              {/* Value Badge on hover */}
              <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-slate-950/90 text-amber-300 font-extrabold text-[10px] px-2 py-0.5 rounded shadow whitespace-nowrap border border-amber-500/40 pointer-events-none">
                +{formatKRW(egg.value)}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Pasture Details & Tips */}
      <div className="relative z-10 flex flex-wrap items-center justify-between text-xs text-slate-400 border-t border-emerald-800/30 pt-3">
        <span className="flex items-center gap-1.5">
          <Feather className="w-3.5 h-3.5 text-emerald-400" />
          <span>팁: 거위를 클릭하면 각 종목의 특색 있는 조언을 들을 수 있습니다!</span>
        </span>
        <span className="text-slate-400">
          💡 알은 줍지 않아도 다음 턴으로 누적되며, <strong className="text-amber-300">DRIP 부화기</strong>로 바로 재투자할 수 있습니다.
        </span>
      </div>

      {/* Floating Texts on Click */}
      {floatingTexts.map(item => (
        <div
          key={item.id}
          className="fixed pointer-events-none text-amber-300 font-black text-sm z-50 animate-bounce transition-opacity"
          style={{ left: item.x, top: item.y - 20 }}
        >
          {item.text}
        </div>
      ))}
    </div>
  );
};
