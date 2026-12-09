import { AppVersion } from './appVersion';
import { createSession } from './townGame';
import { SESSION_STORAGE_KEY } from './sessionStorage';
import { createStoryJourney, STORY_JOURNEY_KEY } from './storyJourney';
import { freshV3, V3_KEY } from './townV3';

export function restartVersion(version: AppVersion): boolean {
  try {
    // Write fresh saves rather than removing keys, so legacy migration cannot revive old progress.
    if (version === 'ver3') localStorage.setItem(V3_KEY, JSON.stringify({ version: 1, state: freshV3() }));
    else {
      localStorage.setItem(`${version}:${SESSION_STORAGE_KEY}`, JSON.stringify({ version: 1, state: createSession() }));
      localStorage.setItem(`${version}:${STORY_JOURNEY_KEY}`, JSON.stringify(createStoryJourney()));
    }
    return true;
  } catch { return false; }
}
