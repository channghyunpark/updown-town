export const PROFILE_COLORS = [
  { id: 'pink', label: '분홍', value: '#ff98bc' },
  { id: 'yellow', label: '노랑', value: '#ffda63' },
  { id: 'green', label: '초록', value: '#82cfa6' },
  { id: 'blue', label: '파랑', value: '#8bb6ff' },
  { id: 'purple', label: '보라', value: '#b5a0f0' },
] as const;
export type ProfileColor = typeof PROFILE_COLORS[number]['id'];
export const isProfileColor = (color: unknown): color is ProfileColor => PROFILE_COLORS.some(item => item.id === color);
export const profileColorValue = (color: ProfileColor) => PROFILE_COLORS.find(item => item.id === color)!.value;
export const isOnboardingStep = (step: unknown): step is number => Number.isInteger(step) && Number(step) >= 0 && Number(step) <= 3;
