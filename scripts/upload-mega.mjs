// npm run upload : Mega를 찾아서 hardware/MomoTown_Mega 스케치를 컴파일하고 업로드해요.
// 필요한 것: arduino-cli (brew install arduino-cli). 처음 한 번은 AVR 코어와 라이브러리를 자동으로 설치해요.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SerialPort } from 'serialport';
import { selectMegaPort } from '../server/mega-serial.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const sketch = fileURLToPath(new URL('../hardware/MomoTown_Mega', import.meta.url));
const FQBN = 'arduino:avr:mega:cpu=atmega2560';
const LIBS = ['FastLED', 'MFRC522'];

const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { cwd: root, encoding: 'utf8', ...opts });
const fail = msg => { console.error(`[FAIL] ${msg}`); process.exit(1); };

if (run('arduino-cli', ['version']).error) fail('arduino-cli가 없어요. 터미널에서 brew install arduino-cli 로 설치한 다음 다시 실행하세요.');

let port;
try { port = selectMegaPort(await SerialPort.list(), process.env.MOMO_MEGA_PORT || null).path; }
catch (error) { fail(`${error.message} (Mega를 USB로 꽂았는지 확인하세요.)`); }
console.log(`[OK] Mega 포트: ${port}`);

const busy = run('lsof', [port]);
if (busy.stdout?.trim()) fail(`다른 프로그램이 이 포트를 쓰고 있어요. 데모 서버(Ctrl + C), Chrome의 보드 연결, Arduino IDE 시리얼 모니터를 끄고 다시 실행하세요.\n${busy.stdout.trim()}`);

if (!/^arduino:avr\s/m.test(run('arduino-cli', ['core', 'list']).stdout || '')) {
  console.log('[..] Arduino AVR 코어 설치 중 (처음 한 번)');
  run('arduino-cli', ['core', 'update-index'], { stdio: 'inherit' });
  if (run('arduino-cli', ['core', 'install', 'arduino:avr'], { stdio: 'inherit' }).status) fail('AVR 코어 설치에 실패했어요.');
}
const installed = run('arduino-cli', ['lib', 'list']).stdout || '';
for (const lib of LIBS) {
  if (new RegExp(`^${lib}\\s`, 'mi').test(installed)) continue;
  console.log(`[..] 라이브러리 ${lib} 설치 중 (처음 한 번)`);
  if (run('arduino-cli', ['lib', 'install', lib], { stdio: 'inherit' }).status) fail(`${lib} 라이브러리 설치에 실패했어요.`);
}

console.log('[..] 컴파일하고 업로드하는 중 (30초~1분)');
const up = run('arduino-cli', ['compile', '--fqbn', FQBN, '--upload', '-p', port, sketch], { stdio: 'inherit' });
if (up.status) fail('업로드에 실패했어요. 위 메시지를 확인하세요. USB를 뽑았다 다시 꽂고 한 번 더 해 보세요.');
console.log('[OK] 업로드 완료! 이제 npm run demo 로 데모를 켜면 돼요.');
