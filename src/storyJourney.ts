import { readVersionedSave, versionedKey } from './appVersion';
import { publishVillageAlert } from './villageEvents';
import { useState } from 'react';
import { STORY_CHAPTERS, STORY_COMPANIES, STORY_VERSION } from '../shared/story.mjs';
import { ShopId } from './townGame';
export const STORY_JOURNEY_KEY = 'momo-story-journey-v1';
interface Journey { version: string; chapter: number; visited: string[] }
export const createStoryJourney = (): Journey => ({ version: STORY_VERSION, chapter: 0, visited: [] });
function load(): Journey {
  try {
    const value = JSON.parse(readVersionedSave(STORY_JOURNEY_KEY) || 'null');
    if (value?.version !== STORY_VERSION || !Number.isInteger(value.chapter) || value.chapter < 0 || value.chapter >= STORY_CHAPTERS.length || !Array.isArray(value.visited)) return createStoryJourney();
    const allowed = new Set(STORY_CHAPTERS.flatMap((_, i) => STORY_COMPANIES.map(id => `${i}:${id}`)));
    return { version: STORY_VERSION, chapter: value.chapter, visited: [...new Set<string>(value.visited.filter((key: unknown) => typeof key === 'string' && allowed.has(key)))] };
  } catch { return createStoryJourney(); }
}
export function useStoryJourney() {
  const [journey, setJourney] = useState(load);
  const [saveOk, setSaveOk] = useState(true);
  function update(next: Journey) {
    setJourney(next);
    try { localStorage.setItem(versionedKey(STORY_JOURNEY_KEY), JSON.stringify(next)); setSaveOk(true); } catch { setSaveOk(false); }
  }
  return {
    ...journey, saveOk,
    setChapter: (chapter: number) => { if (Number.isInteger(chapter) && chapter >= 0 && chapter < STORY_CHAPTERS.length) { if (chapter === journey.chapter) return; update({ ...journey, chapter }); publishVillageAlert('news', `story-${chapter}`); } },
    visit: (id: ShopId) => { const key = `${journey.chapter}:${id}`; if (!journey.visited.includes(key)) update({ ...journey, visited: [...journey.visited, key] }); },
  };
}
