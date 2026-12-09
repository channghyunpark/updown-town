import React, { useState, useEffect } from 'react';
import { useGame } from '../context/GameContext';
import { formatKRW } from '../utils/format';
import { X, Plus, Minus, ArrowUpDown, ShoppingCart, DollarSign } from 'lucide-react';

export const TradeModal: React.FC = () => {
  const {
    cash,
    selectedSpecies,
    setSelectedSpecies,
    ownedGeese,
    buyGoose,
    sellGoose
  } = useGame();

  const [tradeType, setTradeType] = useState<'BUY' | 'SELL'>('BUY');
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    setQuantity(1);
  }, [selectedSpecies, tradeType]);

  if (!selectedSpecies) return null;

  const owned = ownedGeese[selectedSpecies.id] || { count: 0, averageBuyPrice: 0 };
  const currentPrice = selectedSpecies.currentPrice;
  const totalCostOrRevenue = currentPrice * quantity;

  // Max calculations
  const maxBuy = Math.max(0, Math.floor(cash / currentPrice));
  const maxSell = owned.count;

  const handleMaxClick = () => {
    if (tradeType === 'BUY') {
      setQuantity(Math.max(1, maxBuy));
    } else {
      setQuantity(Math.max(1, maxSell));
    }
  };

  const handleExecute = () => {
    if (quantity <= 0) return;
    if (tradeType === 'BUY') {
      const ok = buyGoose(selectedSpecies.id, quantity);
      if (ok) setSelectedSpecies(null);
    } else {
      const ok = sellGoose(selectedSpecies.id, quantity);
      if (ok) setSelectedSpecies(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl p-6 shadow-2xl relative">
        
        {/* Close Button */}
        <button
          onClick={() => setSelectedSpecies(null)}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-100 p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-5">
          <div className="text-3xl p-2 bg-slate-800 rounded-xl border border-slate-700">
            {selectedSpecies.emoji}
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-100">{selectedSpecies.name}</h3>
            <p className="text-xs text-slate-400">
              현재 시세: <strong className="text-amber-400 font-bold">{formatKRW(currentPrice)}</strong> / 마리
            </p>
          </div>
        </div>

        {/* Buy / Sell Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 mb-5">
          <button
            onClick={() => setTradeType('BUY')}
            className={`py-2 text-xs font-bold rounded-lg transition ${
              tradeType === 'BUY'
                ? 'bg-rose-500 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            매수 (입양)
          </button>
          <button
            onClick={() => setTradeType('SELL')}
            className={`py-2 text-xs font-bold rounded-lg transition ${
              tradeType === 'SELL'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            매도 (분양)
          </button>
        </div>

        {/* Balance Info */}
        <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800/80 mb-5 text-xs space-y-1.5">
          <div className="flex justify-between text-slate-400">
            <span>보유 중인 거위</span>
            <strong className="text-slate-200 font-bold">{owned.count} 마리</strong>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>주문 가능 현금</span>
            <strong className="text-emerald-400 font-bold">{formatKRW(cash)}</strong>
          </div>
          {tradeType === 'BUY' && (
            <div className="flex justify-between text-slate-400">
              <span>최대 매수 가능 수량</span>
              <strong className="text-amber-300 font-semibold">{maxBuy} 마리</strong>
            </div>
          )}
        </div>

        {/* Quantity Controls */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-400 mb-2">
            거래 수량 (마리)
          </label>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition border border-slate-700"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl py-2 px-3 text-center text-slate-100 font-bold focus:outline-none focus:border-amber-400"
            />
            <button
              onClick={() => setQuantity(prev => prev + 1)}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition border border-slate-700"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Quick preset buttons */}
          <div className="flex gap-2 mt-2">
            {[1, 5, 10].map(val => (
              <button
                key={val}
                onClick={() => setQuantity(val)}
                className="flex-1 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
              >
                +{val}마리
              </button>
            ))}
            <button
              onClick={handleMaxClick}
              className="flex-1 py-1 text-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold rounded-lg border border-amber-500/30"
            >
              최대치
            </button>
          </div>
        </div>

        {/* Total Cost / Revenue calculation */}
        <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 mb-6">
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-400 font-medium">
              {tradeType === 'BUY' ? '총 결제 금액' : '총 회수 금액'}
            </span>
            <span className={`text-lg font-extrabold ${tradeType === 'BUY' ? 'text-rose-400' : 'text-blue-400'}`}>
              {formatKRW(totalCostOrRevenue)}
            </span>
          </div>
          {tradeType === 'BUY' && (
            <p className="text-[11px] text-slate-500 mt-1">
              * 매달 턴마다 총 {formatKRW(selectedSpecies.feedCost * quantity)}의 사료비가 소요됩니다.
            </p>
          )}
        </div>

        {/* Confirm Trade Button */}
        <button
          onClick={handleExecute}
          disabled={tradeType === 'BUY' ? (cash < totalCostOrRevenue || quantity <= 0) : (owned.count < quantity || quantity <= 0)}
          className={`w-full py-3 rounded-xl font-extrabold text-sm transition shadow-lg flex items-center justify-center space-x-2 ${
            tradeType === 'BUY'
              ? 'bg-rose-500 hover:bg-rose-600 disabled:bg-slate-800 disabled:text-slate-600 text-white shadow-rose-500/20'
              : 'bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-600 text-white shadow-blue-500/20'
          }`}
        >
          {tradeType === 'BUY' ? (
            <>
              <ShoppingCart className="w-4 h-4" />
              <span>{selectedSpecies.name} {quantity}마리 매수하기</span>
            </>
          ) : (
            <>
              <DollarSign className="w-4 h-4" />
              <span>{selectedSpecies.name} {quantity}마리 매도하기</span>
            </>
          )}
        </button>

      </div>
    </div>
  );
};
