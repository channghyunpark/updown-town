export function formatKRW(amount: number): string {
  if (Math.abs(amount) >= 100000000) {
    const eok = Math.floor(amount / 100000000);
    const man = Math.floor((amount % 100000000) / 10000);
    if (man === 0) return `${eok.toLocaleString()}억 원`;
    return `${eok.toLocaleString()}억 ${man.toLocaleString()}만 원`;
  }
  if (Math.abs(amount) >= 10000) {
    const man = Math.floor(amount / 10000);
    const remainder = Math.floor(amount % 10000);
    if (remainder === 0) return `${man.toLocaleString()}만 원`;
    return `${man.toLocaleString()}만 ${remainder.toLocaleString()}원`;
  }
  return `${Math.floor(amount).toLocaleString()}원`;
}

export function formatPercent(rate: number): string {
  const sign = rate > 0 ? '+' : '';
  return `${sign}${(rate * 100).toFixed(1)}%`;
}
