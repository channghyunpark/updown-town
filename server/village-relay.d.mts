import type { Server } from 'node:http';
export function createVillageRelay(server: Server, options?: {port?: number}): {dispose(): Promise<void>};
export function shareUrls(port: number): string[];
