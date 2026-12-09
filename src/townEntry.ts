export interface TownEntryOrigin { left: number; top: number; width: number; height: number }
export const TOWN_ENTRY_DURATION = 1350;
export const TOWN_ENTRY_ARRIVAL = 540;

// Keep the town's proportions while moving from its actual rectangle into the viewport.
export function townEntryCamera(origin: TownEntryOrigin, viewport: { width: number; height: number }) {
  if (![origin.left, origin.top, origin.width, origin.height, viewport.width, viewport.height].every(Number.isFinite)
    || origin.width <= 0 || origin.height <= 0 || viewport.width <= 0 || viewport.height <= 0) return null;
  const cover = Math.max(viewport.width / origin.width, viewport.height / origin.height);
  const transform = (scale: number) => `translate(${(viewport.width - origin.width * scale) / 2}px, ${(viewport.height - origin.height * scale) / 2}px) scale(${scale})`;
  return {
    start: `translate(${origin.left}px, ${origin.top}px) scale(1)`,
    approach: transform(cover * 1.12),
    inside: transform(cover * 1.58),
  };
}
