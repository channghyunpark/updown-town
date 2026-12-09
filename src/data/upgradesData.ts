import { FarmUpgrade } from '../types/game';

export const INITIAL_UPGRADES: FarmUpgrade[] = [
  {
    id: 'auto-harvester',
    name: '자동 알 수확 로봇',
    description: '황금알이 낳아지는 즉시 자동으로 수확하여 알 손실을 방지합니다.',
    cost: 1500000,
    level: 0,
    maxLevel: 1,
    icon: '🤖',
    effectDescription: '모든 알 자동 즉시 수집'
  },
  {
    id: 'incubator-drip',
    name: '복리의 마법 인큐베이터 (DRIP)',
    description: '배당알을 즉시 새끼 거위로 부화시킬 때 추가 보너스 성장률(+10%)을 제공합니다.',
    cost: 3000000,
    level: 0,
    maxLevel: 3,
    icon: '🐣',
    effectDescription: '배당 재투자 효율 단계별 +10%'
  },
  {
    id: 'premium-silo',
    name: '스마트 사료 자동 급여통',
    description: '사료 낭비를 줄이고 대량 구매 할인을 통해 턴당 사료비를 20% 영구 절감합니다.',
    cost: 2000000,
    level: 0,
    maxLevel: 2,
    icon: '🌾',
    effectDescription: '사료비 단계별 -20%'
  },
  {
    id: 'hedge-fence',
    name: '블랙스완 방어 울타리 (풋옵션 헤지)',
    description: '예상치 못한 시장 폭락(블랙스완) 발생 시 거위들의 몸값 하락폭을 40% 완충합니다.',
    cost: 5000000,
    level: 0,
    maxLevel: 1,
    icon: '🛡️',
    effectDescription: '시장 폭락 피해 40% 감소'
  }
];
