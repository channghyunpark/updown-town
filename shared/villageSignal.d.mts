export type SignalKind = 'news' | 'clue' | 'reflection' | 'test' | 'off';
export interface SignalState { phase: 'disconnected' | 'connecting' | 'connected' | 'playing' | 'error'; message: string }
export interface PixelSerialPort { writable: WritableStream<Uint8Array>; open(options: { baudRate: number }): Promise<void>; close(): Promise<void> }
export interface PixelSerialAPI { requestPort(options: { filters: {usbVendorId: number; usbProductId: number}[] }): Promise<PixelSerialPort> }
export const SIGNAL_PROFILES: Record<SignalKind, { label: string; hue: number }>;
export const SIGNAL_FRAME_COUNT: number;
export function signalFrame(kind: SignalKind, frame: number): Uint8Array;
export function signalForEvent(event: unknown): { id: string; kind: SignalKind } | null;
export class VillageSignalConnection {
 constructor(serial: PixelSerialAPI | undefined, onChange: (state: SignalState) => void, options?: {bootDelay?: number; frameDelay?: number});
 state: SignalState;
 connect(): Promise<void>;
 handleEvent(event: unknown): boolean;
 play(kind: SignalKind): Promise<void>;
 disconnect(): Promise<void>;
 dispose(): Promise<void>;
}
