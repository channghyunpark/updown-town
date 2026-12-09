import { MarketEvent } from '../types/game';

export const MARKET_EVENTS: MarketEvent[] = [
  {
    id: 'fed-cut',
    title: '중앙은행 사료 금리 대폭 인하!',
    badge: '호재 🔥',
    headline: '연준, "거위들의 성장을 돕기 위해 사료 금리를 전격 인하합니다"',
    description: '유동성이 폭발하며 성장 거위와 배당 거위들의 식욕과 몸값이 급등합니다.',
    globalEffect: 0.08,
    categoryEffect: {
      GROWTH: 0.18,
      DIVIDEND: 0.07,
      INDEX_NEST: 0.08,
      DEFENSIVE: -0.04
    },
    feedCostMultiplier: 0.85
  },
  {
    id: 'fed-hike',
    title: '인플레이션 발생! 긴급 금리 인상!',
    badge: '악재 📉',
    headline: '곡물 가격 폭등으로 고금리 시대 도래... "사료 다이어트 필요"',
    description: '고평가된 성장 거위들이 휘청이고, 채권 거위와 고배당 거위가 주목받습니다.',
    globalEffect: -0.07,
    categoryEffect: {
      GROWTH: -0.16,
      MEME: -0.25,
      DEFENSIVE: 0.05,
      DIVIDEND: -0.02
    },
    feedCostMultiplier: 1.3
  },
  {
    id: 'ai-revolution',
    title: '거위 언어 통역 AI 칩 대성공!',
    badge: '테크 혁신 🤖',
    headline: '꽥비디아 실적 서프라이즈! "전 세계 거위 농장에 AI 둥지 설치 열풍"',
    description: '성장 기술 거위들의 주가가 성층권을 뚫고 올라갑니다.',
    categoryEffect: {
      GROWTH: 0.28,
      INDEX_NEST: 0.06,
      MEME: 0.15
    }
  },
  {
    id: 'black-swan',
    title: '🚨 블랙 스완(Black Swan) 출현! 글로벌 금융 패닉',
    badge: '블랙스완 ⚠️',
    headline: '전설의 검은 백조가 호수에 나타나 시장 전체가 공포에 휩싸였습니다!',
    description: '모든 자산이 일시적 패닉에 빠지지만, 안전자산 거위만이 든든하게 버팁니다. 저가 매수의 기회일까요?',
    globalEffect: -0.22,
    categoryEffect: {
      GROWTH: -0.32,
      MEME: -0.45,
      DIVIDEND: -0.12,
      DEFENSIVE: 0.12,
      INDEX_NEST: -0.15
    },
    isBlackSwan: true
  },
  {
    id: 'golden-egg-festival',
    title: '풍년 맞이 황금알 대축제 개최!',
    badge: '축제 ✨',
    headline: '올해 거위 농장들의 산란율 역대 최고치 기록! 배당금 파티!',
    description: '모든 배당 거위들이 이번 달 황금알을 2배로 낳습니다!',
    dividendBonusMultiplier: 2.0,
    categoryEffect: {
      DIVIDEND: 0.12,
      INDEX_NEST: 0.05
    }
  },
  {
    id: 'meme-frenzy',
    title: 'SNS 거위 커뮤니티 "도지꽥 결집령"!',
    badge: '밈 광풍 🚀',
    headline: '개미 농부들이 합심하여 공매도 세력을 물리치고 있습니다!',
    description: '밈 거위의 가격이 미친 듯이 요동칩니다! 탈출 타이밍이 관건!',
    categoryEffect: {
      MEME: 0.85
    }
  },
  {
    id: 'calm-market',
    title: '잔잔한 호숫가의 평화로운 하루',
    badge: '안정 🌿',
    headline: '경제 지표가 예상치에 부합하며 거위들이 편안하게 휴식을 취합니다.',
    description: '안정적인 성장이 지속되며 시장이 완만한 상승세를 유지합니다.',
    globalEffect: 0.02,
    feedCostMultiplier: 1.0
  }
];
