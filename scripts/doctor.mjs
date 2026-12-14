import { access } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { demoPort, loadDemoEnv, project } from '../server/environment.mjs';

const loadHardware = () => Promise.all([import('serialport'), import('../server/mega-serial.mjs'), import('socket.io')]);

export async function runDoctor({ checkBoard = false, root = project, env = process.env, log = console.log, hardware = loadHardware } = {}) {
  log(`Up–Down Town · Node ${process.version} · ${process.platform}/${process.arch}`);
  if (Number(process.versions.node.split('.')[0]) < 22) { log('[FAIL] Node.js 22 이상이 필요합니다. nvm use 후 npm ci를 실행하세요.'); return 1; }
  let port;
  try { port = demoPort(env.MOMO_DEMO_PORT || ''); }
  catch (error) { log(`[FAIL] ${error.message}`); return 1; }
  try { await access(new URL('.env.local', root)); log('[OK] .env.local 준비됨'); }
  catch { log('[INFO] .env.local이 없습니다. npm run setup으로 준비할 수 있습니다.'); }
  log(env.GEMINI_API_KEY?.trim() ? '[OK] Gemini 키 설정됨 (실제 API 연결은 음성 사용 시 확인)' : '[INFO] Gemini 키 없음: 게임·준비된 글 응답 사용 가능, Gemini 음성은 키 필요');
  log(`[INFO] 게임: http://localhost:${port} · Mac 음성: http://localhost:${port}/mic`);

  let Serial, selectMegaPort, createMegaSerial;
  try {
    const [serial, mega] = await hardware();
    Serial = serial.SerialPort;
    ({ selectMegaPort, createMegaSerial } = mega);
    log('[OK] 서버·USB 의존성 로드됨');
  } catch {
    log('[FAIL] 의존성을 불러올 수 없습니다. 이 폴더에서 npm ci를 실행하세요.');
    return 1;
  }
  let ports;
  try { ports = await Serial.list(); }
  catch (error) { log(`[FAIL] USB 목록을 읽지 못했습니다: ${error.message}`); return 1; }
  const usb = ports.filter(({ path }) => /^\/dev\/(?:cu|tty)\.(?:usbserial|wchusbserial|usbmodem)/.test(path));
  log(usb.length ? '[INFO] 감지된 USB 포트:' : '[INFO] 감지된 USB 포트 없음 (보드 없이 화면으로 실행 가능)');
  for (const item of usb) log(`  ${item.path.replace(/^\/dev\/tty\./, '/dev/cu.')} · ${item.vendorId || '?'}:${item.productId || '?'}`);
  let selected;
  try {
    selected = selectMegaPort(ports, env.MOMO_MEGA_PORT || null);
    log(`[OK] 보드 연결 대상: ${selected.path}`);
  } catch (error) {
    log(`[${checkBoard ? 'FAIL' : 'INFO'}] ${error.message}`);
    log('포트를 직접 지정하려면 .env.local에 MOMO_MEGA_PORT=본인_보드_포트를 설정하세요.');
    return checkBoard ? 1 : 0;
  }
  if (!checkBoard) {
    log('[INFO] USB 목록만 확인했습니다. 실제 보드 확인: npm run doctor -- --board');
    return 0;
  }
  log('[INFO] 보드를 확인합니다. Arduino Serial Monitor와 게임의 보드 연결을 먼저 닫아두세요.');
  const board = createMegaSerial({ Serial, path: selected.path });
  let ready = '';
  try {
    await board.connect({ onLine(line) { if (line === 'READY' || line.startsWith('LOTS,')) ready ||= line; }, onDisconnect() {} });
    log(`[OK] 보드 통신 확인: ${ready} · 115200 bps`);
    return 0;
  } catch (error) {
    log(`[FAIL] 보드 연결 실패: ${error.message}`);
    log('다른 앱의 USB 연결을 닫고, Mega 스케치 업로드와 USB 연결을 확인한 뒤 다시 실행하세요.');
    return 1;
  } finally { await board.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.slice(2).some(arg => arg !== '--board')) throw new Error('사용법: npm run doctor [-- --board]');
    if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('Node.js 22 이상이 필요합니다. nvm use 후 다시 실행하세요.');
    loadDemoEnv();
    process.exitCode = await runDoctor({ checkBoard: process.argv.includes('--board') });
  } catch (error) {
    console.error(`점검 실패: ${error.code || error.message}`);
    process.exitCode = 1;
  }
}
