import { Company, SHOPS, ShopId, TownSession } from './townGame';
export const sectors = [{ id: 'all', label: '전체 기업' }, { id: 'food', label: '먹거리' }, { id: 'life', label: '생활' }, { id: 'energy', label: '에너지' }] as const;
export type SectorFilter = typeof sectors[number]['id'];
export function filterCompanies(query: string, sector: SectorFilter): Company[] {
  const q = query.trim().toLocaleLowerCase();
  return SHOPS.filter(company => (sector === 'all' || company.sector === sector) && `${company.name} ${company.shortName} ${company.business} ${company.sectorLabel}`.toLocaleLowerCase().includes(q));
}
export function companyHistory(state: TownSession, id: ShopId): number[] {
  return [10, ...state.records.map(record => record.after[id])];
}
export function marketChange(state: TownSession, id: ShopId): number | null {
  const last = state.records[state.records.length - 1];
  return last ? Math.round((last.after[id] - last.before[id]) / last.before[id] * 100) : null;
}
