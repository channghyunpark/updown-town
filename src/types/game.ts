export type GooseCategory = 
  | 'DIVIDEND'       // 배당 거위: 알을 많이 낳지만 가격 상승은 완만
  | 'GROWTH'         // 성장 거위: 알은 적지만 몸값(주가) 상승 잠재력 큼
  | 'DEFENSIVE'      // 방어 거위: 시장 위기에도 하락폭 적고 안전
  | 'MEME'           // 밈 거위: 극단적 변동성 (초대박 or 쪽박)
  | 'INDEX_NEST';    // ETF 지수 거위: 전체 시장 평균을 따르는 안정형

export interface GooseSpecies {
  id: string;
  name: string;
  ticker: string;
  category: GooseCategory;
  basePrice: number;
  currentPrice: number;
  priceHistory: number[]; // 최근 12턴 시세 추이
  description: string;
  dividendYield: number; // 연 배당수익률 (예: 0.08 = 8%)
  volatility: number;    // 변동성 지수 (0.1 ~ 0.8)
  feedCost: number;      // 턴당 마리당 사료비 (원)
  growthRate: number;    // 기본 성장 기대치
  emoji: string;
  color: string;
  quackQuotes: string[]; // 클릭 시 나오는 거위의 주식 한마디
}

export interface OwnedGoose {
  speciesId: string;
  count: number;
  averageBuyPrice: number;
  totalEggsLaid: number;
  accumulatedDividends: number;
  health: number; // 0 ~ 100 건강도
}

export type EggType = 'REGULAR' | 'GOLDEN' | 'DIAMOND';

export interface EggReward {
  id: string;
  type: EggType;
  value: number; // 현금 가치
  speciesId: string;
  speciesName: string;
  x: number; // 농장 화면 x 좌표 %
  y: number; // 농장 화면 y 좌표 %
}

export interface FarmUpgrade {
  id: string;
  name: string;
  description: string;
  cost: number;
  level: number;
  maxLevel: number;
  icon: string;
  effectDescription: string;
}

export interface MarketEvent {
  id: string;
  title: string;
  badge: string;
  description: string;
  headline: string;
  categoryEffect?: { [key in GooseCategory]?: number }; // 카테고리별 주가 변동률 (-0.3 ~ +0.5 등)
  globalEffect?: number; // 전체 시장 변동률
  feedCostMultiplier?: number;
  dividendBonusMultiplier?: number;
  isBlackSwan?: boolean;
}

export interface HistoryPoint {
  turn: number;
  monthString: string;
  totalAssets: number;
  cash: number;
  gooseValuation: number;
  dividendEarnings: number;
}

export interface GameSettings {
  targetRetirementWealth: number; // 은퇴 목표액 (예: 10억 원)
  startingCash: number;           // 시작 현금 (예: 10,000,000원)
  totalTargetMonths: number;      // 목표 기간 (예: 120개월 = 10년)
}
