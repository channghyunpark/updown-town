import { GooseSpecies } from '../types/game';

export const INITIAL_GOOSE_SPECIES: GooseSpecies[] = [
  {
    id: 'spy-nest',
    name: 'S&P 500 거위 둥지',
    ticker: 'SPY-NEST',
    category: 'INDEX_NEST',
    basePrice: 500000,
    currentPrice: 500000,
    priceHistory: [460000, 475000, 480000, 490000, 485000, 500000],
    description: '미국 최고 거위 500마리를 모아놓은 전설의 둥지. 장기 우상향의 상징!',
    dividendYield: 0.025, // 2.5%
    volatility: 0.12,
    feedCost: 1500,
    growthRate: 0.008,
    emoji: '🪺',
    color: 'from-emerald-500 to-teal-700',
    quackQuotes: [
      '자본주의가 망하지 않는 한 나는 우상향한다 꽥!',
      '개별 거위 고르기 힘들면 그냥 나를 사 꽥!',
      '워런 버핏 할아버지도 인정한 둥지라구 꽥!'
    ]
  },
  {
    id: 'nv-quack',
    name: '꽥비디아 AI 거위',
    ticker: 'NV-QUACK',
    category: 'GROWTH',
    basePrice: 850000,
    currentPrice: 850000,
    priceHistory: [400000, 520000, 610000, 700000, 780000, 850000],
    description: 'AI 칩을 먹고 황금빛 레이저를 쏘며 날아오르는 테크 황제 거위!',
    dividendYield: 0.003, // 0.3%
    volatility: 0.45,
    feedCost: 8000,
    growthRate: 0.035,
    emoji: '🤖',
    color: 'from-green-500 to-lime-600',
    quackQuotes: [
      '더 많은 GPU 사료가 필요하다 꽥!',
      'AI 시대의 지배자는 바로 나 꽥-!',
      '조정 따윈 없다, 우주로 날아간다 꽥!'
    ]
  },
  {
    id: 'coca-goose',
    name: '코카꽥라 배당 거위',
    ticker: 'COCA-GOOSE',
    category: 'DIVIDEND',
    basePrice: 200000,
    currentPrice: 200000,
    priceHistory: [195000, 198000, 202000, 200000, 201000, 200000],
    description: '60년 동안 단 한 번도 알 낳기를 거르지 않은 전설적인 배당 황제 거위.',
    dividendYield: 0.045, // 4.5%
    volatility: 0.08,
    feedCost: 1000,
    growthRate: 0.004,
    emoji: '🥤',
    color: 'from-red-500 to-rose-700',
    quackQuotes: [
      '전 세계인이 탄산을 마시는 한 내 알은 멈추지 않아 꽥!',
      '주가는 흔들려도 알(배당)은 따뜻하게 나온단다 꽥.',
      '시간이 내 편이다, 복리의 마법을 믿어 꽥!'
    ]
  },
  {
    id: 'o-realty',
    name: '리얼티꽥컴 월배당 거위',
    ticker: 'O-QUACK',
    category: 'DIVIDEND',
    basePrice: 150000,
    currentPrice: 150000,
    priceHistory: [148000, 152000, 149000, 151000, 148000, 150000],
    description: '매달 월세를 꼬박꼬박 물어오는 상업용 건물주 거위! 현금흐름의 신!',
    dividendYield: 0.065, // 6.5%
    volatility: 0.14,
    feedCost: 1200,
    growthRate: 0.003,
    emoji: '🏢',
    color: 'from-amber-500 to-yellow-600',
    quackQuotes: [
      '매달 통장에 알 꽂아주는 재미 쏠쏠하지? 꽥!',
      '건물주 거위의 품격을 보여주마 꽥!',
      '금리가 내려가면 내 몸값은 더 뛴다 꽥!'
    ]
  },
  {
    id: 'tsla-quack',
    name: '테슬꽥 혁신 거위',
    ticker: 'TSLA-QUACK',
    category: 'GROWTH',
    basePrice: 320000,
    currentPrice: 320000,
    priceHistory: [250000, 380000, 280000, 420000, 300000, 320000],
    description: '자율비행과 휴머노이드 깃털을 연구 중인 괴짜 혁신 거위. 롤러코스터 주의!',
    dividendYield: 0.0,
    volatility: 0.55,
    feedCost: 4000,
    growthRate: 0.025,
    emoji: '⚡',
    color: 'from-purple-500 to-indigo-700',
    quackQuotes: [
      '화성 갈 준비는 되었는가 꽥?!',
      '변동성을 견디지 못하면 혁신의 달콤함을 맛볼 수 없다 꽥!',
      '안전벨트 꽉 매라 꽥!'
    ]
  },
  {
    id: 'doge-quack',
    name: '도지꽥 밈 거위',
    ticker: 'DOGE-QUACK',
    category: 'MEME',
    basePrice: 50000,
    currentPrice: 50000,
    priceHistory: [20000, 80000, 15000, 95000, 30000, 50000],
    description: '시세가 10배 폭등할 수도, 깃털 다 뽑혀 알거지가 될 수도 있는 야생의 밈 거위!',
    dividendYield: 0.0,
    volatility: 0.90,
    feedCost: 500,
    growthRate: 0.01,
    emoji: '🐕',
    color: 'from-yellow-400 to-amber-600',
    quackQuotes: [
      '투 더 문! 달나라 가즈아 꽥꽥!',
      '인생은 한 방! 내 깃털을 믿어봐 꽥!',
      '끼에엑!! 숏스퀴즈 온다 꽥!!'
    ]
  },
  {
    id: 'bond-goose',
    name: '미국채 30년 거북 거위',
    ticker: 'TLT-GOOSE',
    category: 'DEFENSIVE',
    basePrice: 100000,
    currentPrice: 100000,
    priceHistory: [98000, 99000, 101000, 100000, 100500, 100000],
    description: '시장 대폭락이 와도 끄떡없는 무적의 방어벽 거위. 꾸준한 이자 알을 낳음.',
    dividendYield: 0.048, // 4.8%
    volatility: 0.06,
    feedCost: 600,
    growthRate: 0.001,
    emoji: '🛡️',
    color: 'from-blue-500 to-slate-700',
    quackQuotes: [
      '위기가 올 때 비로소 내 진가가 드러난다 꽥.',
      '느려도 안전한 게 최고다 꽥.',
      '패닉 셀 하지 말고 내 품으로 오렴 꽥.'
    ]
  }
];
