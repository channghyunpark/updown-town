import { Memory, reflectionFallback } from '../shared/storyMemory.mjs';
import scenarios from '../shared/scenarios.json';
import { Level, Predictions, ShopId } from './townGame';
import { storyFallback } from '../shared/story.mjs';

export type AiTask = 'assess' | 'news' | 'question' | 'reflect' | 'story' | 'storyReflect';
export interface AiRequest { task: AiTask; level: Level; round?: number; predictions?: Predictions; answer?: string; mode?: 'observe'; context?: string; chapter?: number; companyId?: ShopId; memory?: Memory; reflection?: 'short' | 'long'; history?: { role: 'user' | 'assistant'; text: string }[] }
export interface AiReply { source: 'gemini' | 'template'; reason?: string; title?: string; body?: string; question?: string; message?: string; feedback?: string; concept?: string; level?: Level }
export function localReply(input: AiRequest): AiReply {
  if (input.task === 'storyReflect') return { source: 'template', ...reflectionFallback({ chapter: input.chapter ?? 0, companyId: input.companyId ?? 'bicycle', memory: input.memory, reflection: input.reflection }) };
  if (input.task === 'story') return { source: 'template', ...storyFallback({ chapter: input.chapter ?? 0, companyId: input.companyId ?? 'bicycle', answer: input.answer ?? '' }) };
  if (input.task === 'assess') return { source: 'template', level: input.answer === 'more' ? 'explorer' : 'beginner', message: '손님과 가게의 관계를 마을에서 함께 알아보자!' };
  const event = scenarios[input.round || 0];
  const incorrect = (Object.keys(event.changes) as ShopId[]).some(id => input.predictions?.[id] !== (event.changes[id] > 0 ? 'up' : 'down'));
  if (input.task === 'news') return { source: 'template', title: event.title, body: event.news, question: '이 소식이 가게의 손님에게 어떤 영향을 줄까요?' };
  if (input.task === 'question') return { source: 'template', question: incorrect ? '예상과 달랐던 가게가 있네. 어떤 소식이 손님에게 영향을 줬을까?' : '네 예상과 같은 변화가 생겼어! 어떤 소식을 보고 그렇게 생각했어?' };
  return { source: 'template', feedback: '네 생각을 들려줘서 고마워. 가게마다 손님이 달라지는 이유를 함께 살펴보자.', concept: event.concept, level: input.level };
}
function validReply(task: AiTask, value: AiReply) {
  if (!value || !['gemini', 'template'].includes(value.source)) return false;
  const text = (key: keyof AiReply) => typeof value[key] === 'string' && String(value[key]).trim().length > 0;
  if (task === 'news') return text('title') && text('body') && text('question');
  if (task === 'question') return text('question');
  if (task === 'story' || task === 'storyReflect') return text('message') && String(value.message).length <= 400;
  return ['beginner', 'explorer'].includes(value.level || '') && (task === 'assess' ? text('message') : text('feedback') && text('concept'));
}
export async function requestAi(input: AiRequest, signal?: AbortSignal): Promise<AiReply> {
  try {
    const response = await fetch('/api/ai/assist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(22000)]) : AbortSignal.timeout(22000) });
    if (!response.ok) throw new Error('request-failed');
    const data = await response.json() as AiReply;
    if (!validReply(input.task, data)) throw new Error('invalid-response');
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    return { ...localReply(input), reason: 'network' };
  }
}
