export type StoryCompany = 'icecream' | 'umbrella' | 'toy' | 'bakery' | 'bicycle' | 'solar';
export interface StoryScene { title: string; line: string; observation: string; clue: string; connection: StoryCompany; connectionText: string; prompts: string[]; thought: string }
export interface StoryChapter { id: string; title: string; subtitle: string; image: string; scenes: Record<StoryCompany, StoryScene> }
export const STORY_TITLE: string;
export const STORY_VERSION: string;
export const STORY_COMPANIES: StoryCompany[];
export const STORY_CHAPTERS: StoryChapter[];
export function storyScene(chapter: number, companyId: StoryCompany): StoryScene | undefined;
export function storyFallback(input: { chapter: number; companyId: StoryCompany; answer: string }): { message: string };
