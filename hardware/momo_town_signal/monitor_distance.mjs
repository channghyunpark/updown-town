#!/usr/bin/env node
// Read-only by default. --led-test explicitly enables a bounded constant pattern.
import { SerialPort } from 'serialport';
import { startBrightnessTest } from './brightness_test.mjs';
const args = process.argv.slice(2);
function argument(name) { const index = args.indexOf(name); return index < 0 ? undefined : args[index + 1]; }
const seconds = Number(argument('--seconds') ?? 0);
if (!Number.isFinite(seconds) || seconds < 0) throw new Error('--seconds must be a nonnegative number');
const ports = await SerialPort.list();
if (args.includes('--list')) { for (const port of ports) console.log(`${port.path} ${port.vendorId ?? ''}:${port.productId ?? ''}`); process.exit(0); }
const candidates = ports.filter(port => ['2341', '2a03'].includes(port.vendorId?.toLowerCase()) && port.productId?.toLowerCase() === '0043');
const path = argument('--port') ?? (candidates.length === 1 ? candidates[0].path : undefined);
if (!path) throw new Error('UNO를 하나 연결하거나 --port /dev/cu.usbmodem... 을 지정하세요.');
const port = new SerialPort({ path, baudRate: 115200, autoOpen: false, lock: true });
let buffer = '', readings = 0, timer, ledTest;
let closing = false;
function close() {
  if (closing) return; closing = true; clearTimeout(timer);
  if (!readings) console.error('TOF 출력이 없습니다. 거리 출력이 추가된 최신 스케치를 업로드했는지 확인하세요.');
  if (ledTest) void ledTest.stop().then(() => { if (port.isOpen) port.close(); });
  else if (port.isOpen) port.close();
}
function failed(error) { console.error(`포트 오류: ${error.message}\n앱 USB 연결과 Arduino 시리얼 모니터를 닫고 다시 실행하세요.`); process.exitCode = 1; close(); }
port.on('error', failed);
port.on('data', data => {
  buffer += data.toString('utf8');
  const lines = buffer.split('\n'); buffer = lines.pop().slice(-1024);
  for (const line of lines) if (line.startsWith('TOF ')) { ++readings; console.log(line.trim()); }
});
process.on('SIGINT', close); process.on('SIGTERM', close);
port.open(error => {
  if (error) return failed(error);
  console.log(`${path} · 115200bps · Ctrl+C로 종료 (연결 시 UNO가 재시작될 수 있습니다)`);
  if (args.includes('--led-test')) {
    console.log('LED 고정 2줄 시험: 패널 외부 5V 전원·공통 GND 필요. 센서와 손 사이를 10~80cm로 바꾸세요.');
    ledTest = startBrightnessTest(port, { onError: failed });
  }
  if (seconds) timer = setTimeout(close, seconds * 1000);
});
