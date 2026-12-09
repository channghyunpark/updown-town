import type { StoryCompany } from './story.mjs';
export interface Memory { chapter: number; companyId: StoryCompany; noticed: string; thought: string; wonder: string }
export interface Revisit { chapter: number; stance: 'same' | 'changed' | 'unsure'; thought: string; reason: string; wonder: string; createdAt: number }
export interface StoryNote extends Memory { id: string; createdAt: number; revisits: Revisit[] }
export const ALBUM_KEY: string;
export const ALBUM_VERSION: number;
export function noteId(chapter: number, companyId: StoryCompany): string;
export function toMemory(note: Memory): Memory;
export function validMemory(value: unknown): boolean;
export function decodeAlbum(raw: string | null): StoryNote[];
export function upsertNote(notes: StoryNote[], input: Memory, now?: number): StoryNote[];
export function addRevisit(notes: StoryNote[], id: string, input: Omit<Revisit, 'createdAt'>, now?: number): StoryNote[];
export function reflectionFallback(input: { chapter: number; companyId: StoryCompany; memory?: Memory; reflection?: 'short' | 'long' }): { message: string };
