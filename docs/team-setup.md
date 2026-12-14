# 팀원 세팅: Mac + iPad + Mega

## 처음 받는 경우

Node.js 22 이상이 필요합니다. nvm을 사용한다면 복제한 폴더에서 `nvm use`로 `.nvmrc`의 버전을 선택합니다.

```bash
git clone --depth 1 https://github.com/channghyunpark/updown-town.git
cd updown-town
npm ci
npm run setup
npm run doctor
npm run dev
```

`npm ci`는 저장소의 잠금 파일을 기준으로 의존성을 설치합니다. `npm run setup`은 `.env.local`이 없을 때만 `.env.example`을 복사합니다. 기존 키·포트·모델 설정은 덮어쓰지 않습니다.

Mac에서 터미널의 **Mac preview** 주소를 엽니다. iPad는 같은 Wi-Fi에 연결하고 **iPad on the same Wi-Fi** 주소를 엽니다. 다른 팀원의 Mac 주소를 그대로 쓰지 말고, 본인이 실행한 터미널의 주소를 사용합니다. 서버 종료는 그 터미널에서 `Ctrl+C`입니다.

## 역할별 연결

| 장치 | 할 일 |
| --- | --- |
| Mac 터미널 | `npm run dev`를 실행하고 열린 채로 유지 |
| Mac Chrome | `http://localhost:5173/mic`에서 **Enable microphone & speaker** 클릭 후 권한 허용 |
| Mac USB | Mega 보드를 연결하고 Arduino Serial Monitor는 닫기 |
| iPad 또는 게임 화면 | **Play**, **Connect Mega**, 처음에는 홈의 **Card setup**으로 RFID 카드 등록 |

포트를 변경했다면 `/mic` 주소도 같은 포트를 사용합니다. 게임 탭 하나가 보드를 사용하며, 다른 게임 탭의 연결은 닫아야 합니다. 카드 등록은 Mac 서버의 `.local-state/cards.json`에 저장되어 같은 서버를 쓰는 브라우저·접속 주소가 달라져도 불러옵니다. Card setup의 **Saved on this Mac** 표시를 확인합니다. 학습 진행은 브라우저·접속 주소별로 저장됩니다.

투자 중에는 작은 **Light alert** 버튼으로 보드의 붉은 점멸 시나리오를 실행할 수 있습니다. 6초 후 원래 조명으로 복귀하며 앱의 투자 데이터는 바뀌지 않습니다. 새 조명 기능은 최신 Mega 스케치를 한 번 업로드해야 합니다.

## 음성 설정

게임과 준비된 글 응답은 키 없이 사용할 수 있습니다. Gemini 음성이 필요하면 각자의 `.env.local`에서 `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TTS_MODEL`을 설정합니다. 모델은 해당 Google 프로젝트에서 실제 사용할 수 있는 것으로 선택합니다. `.env.local`과 실제 키는 Git에 포함하지 않습니다.

설정 수정 후에는 서버를 종료하고 다시 실행합니다. `/mic`을 새로고침해 음성을 켠 뒤 게임에서 **Try Ask Momo** 또는 **Ask Momo**를 사용합니다. `doctor`의 키 확인은 값의 존재만 검사하며 실제 API 성공 여부는 음성을 사용할 때 확인합니다.

## USB 보드 확인

기본 점검은 포트를 열거나 보드에 명령을 보내지 않습니다.

```bash
npm run doctor
```

보드의 `READY` 또는 정상 `LOTS` 신호까지 확인하려면 게임의 **Disconnect Mega**를 누르고 Arduino Serial Monitor도 닫은 뒤 실행합니다. 포트를 열면서 보드가 재시작될 수 있습니다.

```bash
npm run doctor -- --board
```

`[OK] 보드 통신 확인`이 나오면 점검이 끝나고 USB 포트는 닫힙니다. 게임에서 **Connect Mega**를 누르면 됩니다. 보드가 없는 상태에서도 기본 `doctor`와 게임은 실행할 수 있지만 `--board` 점검은 실패로 종료합니다.

자동 감지는 공식 Mega를 우선하고, 없으면 호환 USB 시리얼 보드 하나를 선택합니다. 포트 경로는 컴퓨터마다 달라집니다. 여러 보드가 있거나 자동으로 선택되지 않으면 `doctor`가 표시한 본인 포트를 `.env.local`에 지정합니다.

```dotenv
# 예시입니다. 본인의 doctor 결과로 바꾸세요.
MOMO_MEGA_PORT=/dev/cu.usbserial-example
```

USB 포트와 달리 화면을 여는 HTTP 포트는 기본 `5173`입니다. 필요하면 `.env.local`에 `MOMO_DEMO_PORT=5174`처럼 지정합니다. 터미널에 직접 지정한 환경변수가 `.env.local`보다 우선합니다.

## 스케치를 새 보드에 업로드할 때

Arduino IDE에서 [MomoTown_Mega.ino](../hardware/MomoTown_Mega/MomoTown_Mega.ino)를 열고 **Arduino Mega or Mega 2560** 및 해당 USB 포트를 선택합니다. FastLED와 MFRC522가 필요하며 SPI는 AVR 코어에 포함됩니다. 참고로 연결을 확인한 Mac에는 Arduino AVR 코어 `1.8.7`, FastLED `3.10.10`, MFRC522 `1.4.12`가 설치되어 있습니다.

게임의 USB 연결을 끊고 업로드합니다. 업로드가 끝나면 Serial Monitor를 닫고 `npm run doctor -- --board`로 통신을 확인한 뒤 게임을 연결합니다. 배선과 전원 설정은 스케치 상단 주석, 자세한 조작은 [데모 안내](mega-demo.md)를 따릅니다.

## 업데이트 받기

실행 중인 서버를 `Ctrl+C`로 종료하고, 작업 중인 변경사항은 커밋하거나 보관한 뒤 실행합니다.

```bash
git switch main
git pull --ff-only
npm ci
npm run setup
npm run doctor
npm run dev
```

기존 `.env.local`은 보존됩니다. 서버 코드는 재시작해야 반영되고, 게임·마이크 탭도 새로고침합니다.

## 문제가 생겼을 때

| 증상 | 확인·해결 |
| --- | --- |
| Node 버전 또는 의존성 오류 | `node -v` 확인, `nvm use` 후 `npm ci` |
| 보드를 찾지 못함 | Mac USB 연결 후 `npm run doctor`, 후보가 여러 개면 본인 포트를 지정 |
| 포트를 열 수 없거나 잠김 | Arduino Serial Monitor·다른 게임 탭·다른 서버의 USB 연결을 닫고 재시도 |
| `READY`·`LOTS` 시간 초과 | 업로드한 스케치와 Mega 보드 선택을 확인하고 `doctor -- --board` 재실행 |
| HTTP 포트 사용 중 | 먼저 실행한 서버를 `Ctrl+C`로 종료하거나 `MOMO_DEMO_PORT` 변경 |
| iPad 접속 실패 | 같은 Wi-Fi와 현재 터미널의 iPad 주소, Mac의 Node 방화벽 허용 상태 확인 |
| 마이크가 반응하지 않음 | Mac의 localhost `/mic`에서 권한과 Enable 상태 확인, 다른 Mac 음성 탭 닫기 |
| 음성 API 실패 | `.env.local`의 키·프로젝트 사용 가능 모델을 확인하고 서버 재시작 |

문제 공유 시 `npm run doctor` 출력과 오류 문구를 함께 전달하면 됩니다. 기본 점검은 키 값을 출력하지 않습니다.
