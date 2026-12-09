import React from 'react';
import { useGame } from '../context/GameContext';
import { X, Newspaper, AlertTriangle, ArrowRight } from 'lucide-react';

export const MarketEventModal: React.FC = () => {
  const {
    currentEvent,
    isEventModalOpen,
    setIsEventModalOpen,
    monthString
  } = useGame();

  if (!isEventModalOpen || !currentEvent) return null;

  const isBlackSwan = currentEvent.isBlackSwan;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className={`bg-slate-900 border ${isBlackSwan ? 'border-rose-500 shadow-rose-900/40' : 'border-amber-500/40 shadow-amber-900/30'} w-full max-w-lg rounded-2xl p-6 shadow-2xl relative`}>
        
        {/* Close Button */}
        <button
          onClick={() => setIsEventModalOpen(false)}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Newspaper Header */}
        <div className="flex items-center space-x-2 text-xs text-slate-400 border-b border-slate-800 pb-2 mb-4">
          <Newspaper className="w-4 h-4 text-amber-400" />
          <span className="font-bold tracking-wider uppercase">거위 경제 일보 (Goose Financial Times)</span>
          <span className="ml-auto text-slate-500 font-mono">{monthString} 호외</span>
        </div>

        {/* Headline Badge */}
        <div className="mb-2">
          <span className={`text-xs px-2.5 py-1 rounded-full font-extrabold inline-block ${
            isBlackSwan
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse'
              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
          }`}>
            {currentEvent.badge}
          </span>
        </div>

        {/* Main Title */}
        <h3 className="font-black text-xl text-slate-100 leading-snug mb-3">
          {currentEvent.title}
        </h3>

        {/* News Headline */}
        <blockquote className="bg-slate-950/80 border-l-4 border-amber-400 p-3 rounded-r-xl text-xs text-amber-200/90 italic mb-4 leading-relaxed font-serif">
          "{currentEvent.headline}"
        </blockquote>

        {/* Description */}
        <p className="text-xs text-slate-300 leading-relaxed mb-6">
          {currentEvent.description}
        </p>

        {/* Confirm / Continue Button */}
        <button
          onClick={() => setIsEventModalOpen(false)}
          className="w-full py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black rounded-xl shadow-lg transition flex items-center justify-center space-x-2 text-sm"
        >
          <span>시장 확인하고 대응하기</span>
          <ArrowRight className="w-4 h-4" />
        </button>

      </div>
    </div>
  );
};
