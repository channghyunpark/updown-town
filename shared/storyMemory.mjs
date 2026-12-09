import { STORY_CHAPTERS, STORY_COMPANIES } from './story.mjs';
export const ALBUM_KEY = 'momo-sunlight-album-v1';
export const ALBUM_VERSION = 1;
const text = value => typeof value === 'string' && value.length <= 300;
const place = value => Number.isInteger(value.chapter) && value.chapter >= 0 && value.chapter < STORY_CHAPTERS.length && STORY_COMPANIES.includes(value.companyId);
const time = value => Number.isFinite(value) && value >= 0;
export const noteId = (chapter, companyId) => `${chapter}:${companyId}`;
export function toMemory(note) {
  return Object.fromEntries(['chapter', 'companyId', 'noticed', 'thought', 'wonder'].map(key => [key, note[key]]));
}
export function validMemory(value) {
  return Boolean(value && place(value) && text(value.noticed) && value.noticed.trim() && text(value.thought) && value.thought.trim() && text(value.wonder));
}
function validRevisit(value, earliest) {
  return value && Number.isInteger(value.chapter) && value.chapter >= earliest && value.chapter < STORY_CHAPTERS.length && ['same', 'changed', 'unsure'].includes(value.stance) && text(value.thought) && value.thought.trim() && text(value.reason) && value.reason.trim() && text(value.wonder) && time(value.createdAt);
}
export function decodeAlbum(raw) {
  try {
    const value = JSON.parse(raw || 'null');
    if (value?.version !== ALBUM_VERSION || !Array.isArray(value.notes)) return [];
    const notes = new Map();
    for (const note of value.notes.slice(0, 18)) {
      if (!validMemory(note) || note.id !== noteId(note.chapter, note.companyId) || !time(note.createdAt)) continue;
      notes.set(note.id, { id: note.id, chapter: note.chapter, companyId: note.companyId, noticed: note.noticed, thought: note.thought, wonder: note.wonder, createdAt: note.createdAt, revisits: Array.isArray(note.revisits) ? note.revisits.filter(r => validRevisit(r, note.chapter)).slice(-3).map(({chapter, stance, thought, reason, wonder, createdAt}) => ({chapter, stance, thought, reason, wonder, createdAt})) : [] });
    }
    return [...notes.values()];
  } catch { return []; }
}
export function upsertNote(notes, input, now = Date.now()) {
  if (!validMemory(input)) return notes;
  const id = noteId(input.chapter, input.companyId), existing = notes.find(note => note.id === id);
  // Preserve the first saved thought for genuine before/after comparisons.
  if (existing) return notes;
  const note = { id, chapter: input.chapter, companyId: input.companyId, noticed: input.noticed.trim(), thought: input.thought.trim(), wonder: input.wonder.trim(), createdAt: now, revisits: [] };
  return [...notes, note].slice(-18);
}
export function addRevisit(notes, id, input, now = Date.now()) {
  const note = notes.find(n => n.id === id);
  if (!note || !validRevisit({ ...input, createdAt: now }, note.chapter)) return notes;
  return notes.map(n => n.id === id ? { ...n, revisits: [...n.revisits.filter(r => r.chapter !== input.chapter), { chapter: input.chapter, stance: input.stance, thought: input.thought.trim(), reason: input.reason.trim(), wonder: input.wonder.trim(), createdAt: now }].slice(-3) } : n);
}
export function reflectionFallback({ chapter, companyId, memory, reflection }) {
  const scene = STORY_CHAPTERS[chapter]?.scenes[companyId];
  if (!scene || !validMemory(memory)) return { message: '지금 장면에서 눈에 들어온 흔적을 함께 살펴보자.' };
  if (reflection === 'long') return { message: `${scene.clue} 예전 장면과 비교해 같은 생각이 들 수도, 다른 생각이 들 수도 있어. 지금 생각에 영향을 준 흔적은 무엇이야?` };
  return { message: `${scene.clue} 전에 남긴 생각과 이 흔적을 함께 보면 어떤 이야기가 떠올라? 생각을 바꾸지 않아도 괜찮아.` };
}
