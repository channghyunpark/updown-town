export const SIGNAL_PROFILES = {
  news: { label: '새로운 마을 소식', hue: 30 },
  clue: { label: '새로운 단서', hue: 110 },
  reflection: { label: '돌아보는 시간', hue: 185 },
  test: { label: '연결 시험', hue: 150 },
  off: { label: '불빛 정리', hue: 30 },
};
export const SIGNAL_FRAME_COUNT = 90;
// Existing UNO firmware: 255, 254, hue, band0...band31. Heights never include sentinels.
export function signalFrame(kind, frame) {
  if (!Object.hasOwn(SIGNAL_PROFILES, kind) || !Number.isInteger(frame) || frame < 0) throw new Error('invalid-signal');
  const bytes = new Uint8Array(35);
  bytes.set([255, 254, SIGNAL_PROFILES[kind].hue]);
  const amplitude = kind === 'off' || frame >= 60 ? 0 : Math.pow(Math.sin(Math.PI * (frame % 20) / 19), 2) * 6;
  for (let x = 0; x < 32; x++) bytes[x + 3] = Math.round(amplitude * (.3 + .7 * Math.pow(Math.cos((x - 15.5) / 32 * Math.PI), 2)));
  return bytes;
}
export function signalForEvent(event) {
  if (!event || event.type !== 'village-alert' || typeof event.id !== 'string' || !event.id || event.id.length > 120 || !['news', 'clue', 'reflection'].includes(event.kind)) return null;
  return { id: event.id, kind: event.kind };
}
export class VillageSignalConnection {
  constructor(serial, onChange, { bootDelay = 1700, frameDelay = 40 } = {}) {
    this.serial = serial; this.onChange = onChange; this.bootDelay = bootDelay; this.frameDelay = frameDelay;
    this.port = null; this.writer = null; this.generation = 0; this.task = Promise.resolve(); this.seen = new Set(); this.state = { phase: 'disconnected', message: 'USB로 연결하면 마을의 변화를 빛으로 알려줘요.' };
    this.lost = async event => {
      if (!this.port || event.target !== this.port && event.port !== this.port) return;
      ++this.generation; await this.task; await this.closePort();
      this.update('error', 'USB 보드 연결이 끊겼어요. 다시 연결하면 새 소식부터 받아요.');
    };
    this.serial?.addEventListener?.('disconnect', this.lost);
  }
  update(phase, message) { this.state = { phase, message }; this.onChange(this.state); }
  async connect() {
    if (!this.serial || this.state.phase !== 'disconnected' && this.state.phase !== 'error') return;
    this.update('connecting', 'USB 보드를 선택해 주세요.');
    const generation = ++this.generation;
    try {
      const port = await this.serial.requestPort({ filters: [{ usbVendorId: 0x2341, usbProductId: 0x0043 }] });
      if (generation !== this.generation) return;
      await port.open({ baudRate: 115200 });
      if (generation !== this.generation) { try { await port.close(); } catch {} return; }
      this.port = port;
      this.writer = port.writable.getWriter();
      this.update('connecting', 'UNO가 준비되는 중이에요…');
      await new Promise(resolve => setTimeout(resolve, this.bootDelay));
      if (generation !== this.generation) return;
      this.seen.clear();
      this.update('connected', 'USB 포트가 열렸어요. 빛 시험으로 패널 동작을 확인해 주세요.');
    } catch (error) {
      await this.closePort();
      if (generation !== this.generation) return;
      this.update(error?.name === 'NotFoundError' ? 'disconnected' : 'error', error?.name === 'NotFoundError' ? '보드 선택을 취소했어요.' : error?.code === 'UNO_NOT_UNIQUE' ? error.message : '연결하지 못했어요. Arduino 시리얼 모니터 등 포트를 쓰는 앱을 닫고 다시 연결해 주세요.');
    }
  }
  handleEvent(raw) {
    const event = signalForEvent(raw);
    if (!event || !this.writer || !['connected', 'playing'].includes(this.state.phase) || this.seen.has(event.id)) return false;
    if (this.seen.size >= 200) this.seen.delete(this.seen.values().next().value);
    this.seen.add(event.id); void this.play(event.kind); return true;
  }
  async play(kind) {
    if (!Object.hasOwn(SIGNAL_PROFILES, kind) || !this.writer || !['connected', 'playing'].includes(this.state.phase)) return;
    const generation = ++this.generation;
    const prior = this.task;
    this.task = (async () => {
      await prior;
      if (generation !== this.generation || !this.writer) return;
      this.update('playing', `${SIGNAL_PROFILES[kind].label} · 보드로 빛 신호를 보내고 있어요.`);
      try {
        const frames = kind === 'off' ? 35 : SIGNAL_FRAME_COUNT;
        for (let frame = 0; frame < frames; frame++) {
          if (generation !== this.generation || !this.writer) return;
          await this.writer.write(signalFrame(kind, frame));
          if (this.frameDelay) await new Promise(resolve => setTimeout(resolve, this.frameDelay));
        }
        if (generation === this.generation) this.update('connected', `${SIGNAL_PROFILES[kind].label} 신호를 전송했어요. 화면과 별개로 실제 패널도 확인해 주세요.`);
      } catch {
        if (generation !== this.generation) return;
        ++this.generation;
        await this.closePort();
        this.update('error', 'USB 전송이 끊겼어요. 케이블과 포트 사용 상태를 확인한 뒤 다시 연결해 주세요.');
      }
    })();
    await this.task;
  }
  async closePort() {
    const writer = this.writer, port = this.port;
    this.writer = null; this.port = null;
    try { writer?.releaseLock(); } catch {}
    try { await port?.close(); } catch {}
  }
  async disconnect() {
    if (this.state.phase === 'connecting') return;
    if (this.writer && ['playing', 'connected'].includes(this.state.phase)) await this.play('off');
    ++this.generation; await this.task; await this.closePort(); this.seen.clear();
    this.update('disconnected', 'USB 연결을 해제했어요. 다시 연결하면 새 소식부터 받아요.');
  }
  async dispose() { this.serial?.removeEventListener?.('disconnect', this.lost); ++this.generation; await this.task; await this.closePort(); }
}
