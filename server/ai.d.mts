import type { IncomingMessage, ServerResponse } from 'node:http';
export function createAiHandler(options?: { apiKey?: string; model?: string; ttsModel?: string }): (req: IncomingMessage, res: ServerResponse, next?: () => void) => Promise<void>;
