import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  GooseSpecies, 
  OwnedGoose, 
  EggReward, 
  FarmUpgrade, 
  MarketEvent, 
  HistoryPoint,
  EggType
} from '../types/game';
import { INITIAL_GOOSE_SPECIES } from '../data/gooseData';
import { MARKET_EVENTS } from '../data/eventsData';
import { INITIAL_UPGRADES } from '../data/upgradesData';
import { fireGoldenEggConfetti, fireCelebrationConfetti } from '../utils/effects';

interface GameContextType {
  cash: number;
  turn: number;
  monthString: string;
  species: GooseSpecies[];
  ownedGeese: Record<string, OwnedGoose>;
  upgrades: FarmUpgrade[];
  activeEggs: EggReward[];
  history: HistoryPoint[];
  currentEvent: MarketEvent | null;
  isEventModalOpen: boolean;
  setIsEventModalOpen: (open: boolean) => void;
  selectedSpecies: GooseSpecies | null;
  setSelectedSpecies: (species: GooseSpecies | null) => void;
  isIncubatorOpen: boolean;
  setIsIncubatorOpen: (open: boolean) => void;
  isStoreOpen: boolean;
  setIsStoreOpen: (open: boolean) => void;
  isHelpOpen: boolean;
  setIsHelpOpen: (open: boolean) => void;
  isVictory: boolean;
  isGameOver: boolean;
  toastMessage: string | null;
  
  // Computed
  totalPortfolioValue: number;
  totalAssets: number;
  monthlyFeedCost: number;
  estimatedMonthlyDividends: number;
  targetWealth: number;
  progressPercent: number;

  // Actions
  buyGoose: (speciesId: string, count: number) => boolean;
  sellGoose: (speciesId: string, count: number) => boolean;
  harvestEgg: (eggId: string) => void;
  harvestAllEggs: () => void;
  incubateEggToReinvest: (speciesId: string, eggBudget: number) => boolean;
  buyUpgrade: (upgradeId: string) => boolean;
  advanceTurn: () => void;
  resetGame: () => void;
  clickGoose: (species: GooseSpecies) => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

const STARTING_CASH = 10000000; // 1,000만 원
const TARGET_WEALTH = 1000000000; // 은퇴 목표: 10억 원 (황금알만으로 파이어족!)

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cash, setCash] = useState<number>(STARTING_CASH);
  const [turn, setTurn] = useState<number>(1);
  const [species, setSpecies] = useState<GooseSpecies[]>(INITIAL_GOOSE_SPECIES);
  const [ownedGeese, setOwnedGeese] = useState<Record<string, OwnedGoose>>({
    'spy-nest': {
      speciesId: 'spy-nest',
      count: 2,
      averageBuyPrice: 500000,
      totalEggsLaid: 0,
      accumulatedDividends: 0,
      health: 100
    },
    'coca-goose': {
      speciesId: 'coca-goose',
      count: 5,
      averageBuyPrice: 200000,
      totalEggsLaid: 0,
      accumulatedDividends: 0,
      health: 100
    }
  });
  const [upgrades, setUpgrades] = useState<FarmUpgrade[]>(INITIAL_UPGRADES);
  const [activeEggs, setActiveEggs] = useState<EggReward[]>([]);
  const [currentEvent, setCurrentEvent] = useState<MarketEvent | null>(MARKET_EVENTS[0]);
  const [isEventModalOpen, setIsEventModalOpen] = useState<boolean>(false);
  const [selectedSpecies, setSelectedSpecies] = useState<GooseSpecies | null>(null);
  const [isIncubatorOpen, setIsIncubatorOpen] = useState<boolean>(false);
  const [isStoreOpen, setIsStoreOpen] = useState<boolean>(false);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isVictory, setIsVictory] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);

  // Initial history
  const [history, setHistory] = useState<HistoryPoint[]>([
    {
      turn: 1,
      monthString: '1년차 1월',
      totalAssets: STARTING_CASH,
      cash: 8000000,
      gooseValuation: 2000000,
      dividendEarnings: 0
    }
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // Convert turn to string: e.g. Year X Month Y
  const year = Math.floor((turn - 1) / 12) + 1;
  const month = ((turn - 1) % 12) + 1;
  const monthString = `${year}년차 ${month}월`;

  // Upgrades effect calculation
  const autoHarvestUpgrade = upgrades.find(u => u.id === 'auto-harvester')?.level || 0;
  const incubatorLevel = upgrades.find(u => u.id === 'incubator-drip')?.level || 0;
  const siloLevel = upgrades.find(u => u.id === 'premium-silo')?.level || 0;
  const hedgeLevel = upgrades.find(u => u.id === 'hedge-fence')?.level || 0;

  const feedDiscountRate = Math.min(0.6, siloLevel * 0.2); // max 40~60% discount

  // Computed values
  const totalPortfolioValue = species.reduce((acc, item) => {
    const owned = ownedGeese[item.id]?.count || 0;
    return acc + owned * item.currentPrice;
  }, 0);

  const totalEggsOnScreenValue = activeEggs.reduce((acc, egg) => acc + egg.value, 0);
  const totalAssets = cash + totalPortfolioValue + totalEggsOnScreenValue;

  const monthlyFeedCost = species.reduce((acc, item) => {
    const owned = ownedGeese[item.id]?.count || 0;
    const discounted = item.feedCost * (1 - feedDiscountRate);
    return acc + owned * discounted;
  }, 0);

  const estimatedMonthlyDividends = species.reduce((acc, item) => {
    const owned = ownedGeese[item.id]?.count || 0;
    if (owned <= 0 || item.dividendYield <= 0) return acc;
    // monthly dividend yield = (annual yield / 12)
    return acc + Math.floor((owned * item.currentPrice * item.dividendYield) / 12);
  }, 0);

  const progressPercent = Math.min(100, Math.max(0, (totalAssets / TARGET_WEALTH) * 100));

  // Check victory condition
  useEffect(() => {
    if (totalAssets >= TARGET_WEALTH && !isVictory) {
      setIsVictory(true);
      fireCelebrationConfetti();
      showToast('🎉 축하합니다! 은퇴 목표 10억 원을 달성하여 영원한 황금알 파이어족이 되었습니다!');
    }
  }, [totalAssets, isVictory]);

  // Handle clicking a goose on the field
  const clickGoose = (sp: GooseSpecies) => {
    const quotes = sp.quackQuotes;
    const quote = quotes[Math.floor(Math.random() * quotes.length)];
    showToast(`🪿 [${sp.name}]: "${quote}"`);
  };

  // Buy Goose
  const buyGoose = (speciesId: string, count: number): boolean => {
    if (count <= 0) return false;
    const target = species.find(s => s.id === speciesId);
    if (!target) return false;

    const totalPrice = target.currentPrice * count;
    if (cash < totalPrice) {
      showToast(`❌ 현금이 부족합니다! (필요: ${totalPrice.toLocaleString()}원)`);
      return false;
    }

    setCash(prev => prev - totalPrice);
    setOwnedGeese(prev => {
      const current = prev[speciesId] || {
        speciesId,
        count: 0,
        averageBuyPrice: 0,
        totalEggsLaid: 0,
        accumulatedDividends: 0,
        health: 100
      };
      const newTotalCount = current.count + count;
      const newAvg = Math.floor(
        (current.count * current.averageBuyPrice + count * target.currentPrice) / newTotalCount
      );
      return {
        ...prev,
        [speciesId]: {
          ...current,
          count: newTotalCount,
          averageBuyPrice: newAvg
        }
      };
    });

    showToast(`✅ ${target.name} ${count}마리를 입양했습니다!`);
    return true;
  };

  // Sell Goose
  const sellGoose = (speciesId: string, count: number): boolean => {
    if (count <= 0) return false;
    const target = species.find(s => s.id === speciesId);
    const owned = ownedGeese[speciesId];
    if (!target || !owned || owned.count < count) {
      showToast(`❌ 분양할 거위가 부족합니다!`);
      return false;
    }

    const totalRevenue = target.currentPrice * count;
    setCash(prev => prev + totalRevenue);
    setOwnedGeese(prev => {
      const remaining = owned.count - count;
      return {
        ...prev,
        [speciesId]: {
          ...owned,
          count: remaining
        }
      };
    });

    showToast(`💰 ${target.name} ${count}마리를 분양하여 ${totalRevenue.toLocaleString()}원을 회수했습니다.`);
    return true;
  };

  // Harvest specific egg
  const harvestEgg = (eggId: string) => {
    const egg = activeEggs.find(e => e.id === eggId);
    if (!egg) return;

    setCash(prev => prev + egg.value);
    setActiveEggs(prev => prev.filter(e => e.id !== eggId));
    
    if (egg.type === 'GOLDEN' || egg.type === 'DIAMOND') {
      fireGoldenEggConfetti();
      showToast(`✨ 황금알 수확! +${egg.value.toLocaleString()}원의 배당 현금 확보!`);
    } else {
      showToast(`🥚 알 수확! +${egg.value.toLocaleString()}원`);
    }
  };

  // Harvest all eggs
  const harvestAllEggs = () => {
    if (activeEggs.length === 0) return;
    const totalVal = activeEggs.reduce((acc, e) => acc + e.value, 0);
    setCash(prev => prev + totalVal);
    setActiveEggs([]);
    fireGoldenEggConfetti();
    showToast(`✨ 모든 알을 한 번에 수확했습니다! (+${totalVal.toLocaleString()}원)`);
  };

  // DRIP (배당 재투자): 알 가치를 써서 추가 거위 부화
  const incubateEggToReinvest = (speciesId: string, eggBudget: number): boolean => {
    const target = species.find(s => s.id === speciesId);
    if (!target || eggBudget <= 0) return false;
    if (cash < eggBudget) {
      showToast('❌ 재투자할 현금이 부족합니다.');
      return false;
    }

    // Incubator bonus discount
    const bonusEfficiency = 1 + (incubatorLevel * 0.1);
    const effectiveBudget = eggBudget * bonusEfficiency;
    const geeseToAdd = Math.floor(effectiveBudget / target.currentPrice);

    if (geeseToAdd <= 0) {
      showToast(`❌ ${target.name} 1마리를 부화하기에 자금이 부족합니다. (필요: ${(target.currentPrice / bonusEfficiency).toLocaleString()}원)`);
      return false;
    }

    const actualCostDeducted = Math.floor(geeseToAdd * (target.currentPrice / bonusEfficiency));
    setCash(prev => prev - actualCostDeducted);

    setOwnedGeese(prev => {
      const current = prev[speciesId] || {
        speciesId,
        count: 0,
        averageBuyPrice: target.currentPrice,
        totalEggsLaid: 0,
        accumulatedDividends: 0,
        health: 100
      };
      return {
        ...prev,
        [speciesId]: {
          ...current,
          count: current.count + geeseToAdd
        }
      };
    });

    fireGoldenEggConfetti();
    showToast(`🐣 DRIP 마법 발동! 알 수익으로 ${target.name} ${geeseToAdd}마리를 새로 부화시켰습니다! (보너스 효율 ${(incubatorLevel * 10)}% 적용)`);
    return true;
  };

  // Buy Farm Upgrade
  const buyUpgrade = (upgradeId: string): boolean => {
    const item = upgrades.find(u => u.id === upgradeId);
    if (!item) return false;
    if (item.level >= item.maxLevel) {
      showToast('이미 최대 레벨입니다!');
      return false;
    }
    if (cash < item.cost) {
      showToast(`❌ 자금이 부족합니다! (필요: ${item.cost.toLocaleString()}원)`);
      return false;
    }

    setCash(prev => prev - item.cost);
    setUpgrades(prev => prev.map(u => {
      if (u.id === upgradeId) {
        return { ...u, level: u.level + 1, cost: Math.floor(u.cost * 1.8) };
      }
      return u;
    }));

    showToast(`🛠️ [${item.name}] 업그레이드 완료!`);
    return true;
  };

  // Advance to Next Turn (Month)
  const advanceTurn = () => {
    // 1. 사료비 결제
    if (cash < monthlyFeedCost) {
      showToast(`⚠️ 사료비가 부족하여 현금이 마이너스가 되었습니다! 긴급 융자 발생.`);
    }
    const newCashAfterFeed = cash - monthlyFeedCost;

    // 2. 새로운 매크로 시장 이벤트 추첨
    const eventIndex = Math.floor(Math.random() * MARKET_EVENTS.length);
    const nextEvent = MARKET_EVENTS[eventIndex];
    setCurrentEvent(nextEvent);
    setIsEventModalOpen(true);

    // 3. 거위 시세 업데이트
    const updatedSpecies = species.map(sp => {
      // 기본 랜덤 요동 (-5% ~ +5%)
      let changeRate = (Math.random() * 0.1 - 0.05) * sp.volatility;
      // 기본 기대 성장률 반영
      changeRate += sp.growthRate;
      // 전체 시장 이벤트 영향
      if (nextEvent.globalEffect) {
        changeRate += nextEvent.globalEffect;
      }
      // 카테고리별 특수 영향
      if (nextEvent.categoryEffect && nextEvent.categoryEffect[sp.category]) {
        changeRate += nextEvent.categoryEffect[sp.category]!;
      }

      // 블랙스완 헤지 울타리 보호
      if (nextEvent.isBlackSwan && hedgeLevel > 0 && changeRate < 0) {
        changeRate = changeRate * 0.6; // 40% 완충
      }

      const newPrice = Math.max(1000, Math.floor(sp.currentPrice * (1 + changeRate)));
      const newHistory = [...sp.priceHistory.slice(-11), newPrice];

      return {
        ...sp,
        currentPrice: newPrice,
        priceHistory: newHistory
      };
    });
    setSpecies(updatedSpecies);

    // 4. 배당(알) 낳기!
    const newEggs: EggReward[] = [];
    let totalDividendsEarnedThisTurn = 0;

    updatedSpecies.forEach(sp => {
      const owned = ownedGeese[sp.id];
      if (!owned || owned.count <= 0) return;

      // 배당 알 생산 계산
      let dividendMultiplier = 1.0;
      if (nextEvent.dividendBonusMultiplier) {
        dividendMultiplier = nextEvent.dividendBonusMultiplier;
      }

      const totalValuation = owned.count * sp.currentPrice;
      const baseMonthlyDiv = (totalValuation * sp.dividendYield) / 12 * dividendMultiplier;

      if (baseMonthlyDiv > 0) {
        totalDividendsEarnedThisTurn += Math.floor(baseMonthlyDiv);

        // 배당금 규모에 따라 알 개수 및 타입 결정
        const eggCountToSpawn = Math.min(6, Math.max(1, Math.floor(owned.count / 3) + 1));
        const valPerEgg = Math.floor(baseMonthlyDiv / eggCountToSpawn);

        for (let i = 0; i < eggCountToSpawn; i++) {
          let eggType: EggType = 'REGULAR';
          if (valPerEgg > 100000) eggType = 'DIAMOND';
          else if (valPerEgg > 20000 || sp.category === 'DIVIDEND') eggType = 'GOLDEN';

          newEggs.push({
            id: `egg-${turn}-${sp.id}-${i}-${Date.now()}`,
            type: eggType,
            value: valPerEgg,
            speciesId: sp.id,
            speciesName: sp.name,
            x: 10 + Math.random() * 80,
            y: 20 + Math.random() * 60
          });
        }
      }
    });

    let finalCash = newCashAfterFeed;
    // 만약 자동 수확기 업그레이드가 있으면 즉시 수확
    if (autoHarvestUpgrade > 0) {
      finalCash += totalDividendsEarnedThisTurn;
      setActiveEggs([]);
      showToast(`🤖 자동 수확 로봇이 이번 달 황금알(${totalDividendsEarnedThisTurn.toLocaleString()}원)을 모두 계좌에 입금했습니다!`);
    } else {
      setActiveEggs(prev => [...prev, ...newEggs]);
    }

    setCash(finalCash);

    // Update owned geese stats
    setOwnedGeese(prev => {
      const copy = { ...prev };
      Object.keys(copy).forEach(k => {
        copy[k] = {
          ...copy[k],
          totalEggsLaid: copy[k].totalEggsLaid + (copy[k].count > 0 ? 1 : 0)
        };
      });
      return copy;
    });

    // 5. 역사 기록 저장
    const currentTurnNumber = turn + 1;
    const nextYear = Math.floor((currentTurnNumber - 1) / 12) + 1;
    const nextMonth = ((currentTurnNumber - 1) % 12) + 1;
    const nextMonthString = `${nextYear}년차 ${nextMonth}월`;

    const nextPortfolioVal = updatedSpecies.reduce((acc, item) => {
      const owned = ownedGeese[item.id]?.count || 0;
      return acc + owned * item.currentPrice;
    }, 0);

    const nextTotalAsset = finalCash + nextPortfolioVal;

    setHistory(prev => [
      ...prev,
      {
        turn: currentTurnNumber,
        monthString: nextMonthString,
        totalAssets: nextTotalAsset,
        cash: finalCash,
        gooseValuation: nextPortfolioVal,
        dividendEarnings: totalDividendsEarnedThisTurn
      }
    ]);

    setTurn(currentTurnNumber);
  };

  const resetGame = () => {
    setCash(STARTING_CASH);
    setTurn(1);
    setSpecies(INITIAL_GOOSE_SPECIES);
    setOwnedGeese({
      'spy-nest': {
        speciesId: 'spy-nest',
        count: 2,
        averageBuyPrice: 500000,
        totalEggsLaid: 0,
        accumulatedDividends: 0,
        health: 100
      },
      'coca-goose': {
        speciesId: 'coca-goose',
        count: 5,
        averageBuyPrice: 200000,
        totalEggsLaid: 0,
        accumulatedDividends: 0,
        health: 100
      }
    });
    setUpgrades(INITIAL_UPGRADES);
    setActiveEggs([]);
    setCurrentEvent(MARKET_EVENTS[0]);
    setIsVictory(false);
    setIsGameOver(false);
    setHistory([
      {
        turn: 1,
        monthString: '1년차 1월',
        totalAssets: STARTING_CASH,
        cash: 8000000,
        gooseValuation: 2000000,
        dividendEarnings: 0
      }
    ]);
    showToast('새로운 거위 농장 투자를 시작합니다!');
  };

  return (
    <GameContext.Provider
      value={{
        cash,
        turn,
        monthString,
        species,
        ownedGeese,
        upgrades,
        activeEggs,
        history,
        currentEvent,
        isEventModalOpen,
        setIsEventModalOpen,
        selectedSpecies,
        setSelectedSpecies,
        isIncubatorOpen,
        setIsIncubatorOpen,
        isStoreOpen,
        setIsStoreOpen,
        isHelpOpen,
        setIsHelpOpen,
        isVictory,
        isGameOver,
        toastMessage,
        totalPortfolioValue,
        totalAssets,
        monthlyFeedCost,
        estimatedMonthlyDividends,
        targetWealth: TARGET_WEALTH,
        progressPercent,
        buyGoose,
        sellGoose,
        harvestEgg,
        harvestAllEggs,
        incubateEggToReinvest,
        buyUpgrade,
        advanceTurn,
        resetGame,
        clickGoose
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
