# Up Down Town · Fidelity 03 데모

현재 데모 실행과 개발에 필요한 파일을 모은 저장소입니다. 화면에서 투자 학습 게임을 체험하고, 같은 Wi-Fi의 아이패드와 Mac을 연결해 음성·Arduino Mega 보드를 함께 사용할 수 있습니다. 보드 없이도 화면 조작으로 실행됩니다.

## 시작하기

Node.js 22 이상이 필요합니다. nvm을 사용한다면 `nvm use`로 버전을 맞춥니다.

```bash
git clone --depth 1 https://github.com/channghyunpark/updown-town.git
cd updown-town
npm ci
npm run setup
npm run doctor
npm run demo
```

Mac에서 `http://127.0.0.1:5173`을 엽니다. 아이패드에서는 같은 Wi-Fi에 연결한 뒤 터미널에 표시된 iPad 주소를 엽니다. `npm run dev`와 `npm start`도 같은 데모를 실행합니다. 별도 빌드는 필요하지 않습니다.

`npm run setup`은 `.env.local`이 없을 때만 만들고 기존 설정은 보존합니다. `npm run doctor`는 Node·의존성·설정·USB 포트를 확인하며 보드 포트를 열지 않습니다. 처음 받는 팀원은 [팀원 세팅 안내](docs/team-setup.md)의 순서대로 진행하면 됩니다.

이미 받은 저장소를 업데이트할 때는 실행 중인 서버를 `Ctrl+C`로 종료한 뒤 아래를 실행합니다. 작업 중인 변경사항은 먼저 커밋하거나 보관합니다.

```bash
git switch main
git pull --ff-only
npm ci
npm run setup
npm run doctor
npm run dev
```

## 음성과 보드 연결

1. Mac Chrome에서 `http://127.0.0.1:5173/mic`을 열고 **Enable microphone & speaker**를 누릅니다.
2. 아이패드에서 데모를 열고 **Try Ask Momo**로 음성을 체험합니다. 아이패드의 질문 녹음과 음성 재생은 Mac이 담당합니다.
3. 보드를 연결하려면 [Mega 스케치](hardware/MomoTown_Mega/MomoTown_Mega.ino)를 업로드하고 **Connect Mega**를 누릅니다.

일반 Mega와 현재 보드의 USB 시리얼 연결은 자동 감지합니다. 팀원마다 다른 USB 포트 이름을 저장소에 고정하지 않습니다. 보드 준비 신호까지 확인하려면 게임의 보드 연결과 Arduino Serial Monitor를 닫은 뒤 `npm run doctor -- --board`를 실행합니다. 이 점검은 완료 후 USB 포트를 반환합니다.

자세한 실행 순서, 카드 등록, 핀 배치와 연결 문제 해결은 [데모 안내](docs/mega-demo.md)를 참고하세요.

Gemini를 사용하려면 `npm run setup`으로 준비한 `.env.local`에 본인 키와 프로젝트에서 사용할 수 있는 모델을 설정합니다. 키가 없으면 글 질문에 준비된 응답을 사용하고, Mac의 Gemini 음성 인식·생성은 키가 필요합니다. 환경 설정을 바꾼 뒤 서버를 재시작합니다.

`MOMO_DEMO_PORT`로 기본 포트를 변경하고, Mega가 여러 대라면 `MOMO_MEGA_PORT`로 USB 포트를 지정합니다.

## 파일 구성

| 경로 | 용도 |
| --- | --- |
| `Up-Down-Town_Fidelity-03.html` | 게임 화면·로직·포함 이미지 |
| `assets/` | 제공된 원본 로고와 브랜드 스타일 참고 파일 |
| `client/` | 아이패드 연결과 Mac 마이크·스피커 스크립트 |
| `server/` | 데모 HTTP 서버, 음성 API, Socket.IO, Mega USB 연결 |
| `scripts/` | 팀원 환경 준비와 USB 연결 점검 |
| `hardware/MomoTown_Mega/` | 현재 Mega 보드 스케치 |
| `docs/mega-demo.md` | 시연·하드웨어 연결 안내 |
| `docs/team-setup.md` | 새 팀원 설치·업데이트·연결 문제 해결 |
| `tests/` | 데모 페이지·음성 API·보드 릴레이 테스트 |

현재 화면은 제공된 로고의 라벤더를 유지하고 하드웨어의 파우더 블루·아이보리·오렌지를 연결한 테마를 사용합니다. 로고와 브랜드 스타일은 HTML에 포함되어 있습니다. 색상과 적용 원칙은 [브랜드 가이드](docs/brand-guide.md)를 참고하세요.

## 팀 개발과 확인

작업 브랜치를 만들고 테스트를 통과한 뒤 Pull Request로 공유합니다.

```bash
git switch -c feature/작업명
npm test
```

자동 테스트는 모의 Gemini·보드로 연결 계약을 확인합니다. 실제 마이크 권한, Gemini 응답, USB 보드 동작은 시연 환경에서 확인합니다. `.env.local`, `node_modules/`, 임시 출력과 로컬 보관 자료는 Git에 포함하지 않습니다.

PR과 `main` 푸시에서는 GitHub Actions가 macOS·Linux의 Node 22 환경에서 의존성 설치, 초기 설정, 기본 점검, 테스트를 실행합니다. CI에는 API 키나 실제 보드가 필요하지 않습니다.

이전 React UI, 과거 HTML, 발표·전시 자료와 버전 ZIP은 [정리 전 보관 태그](https://github.com/channghyunpark/updown-town/tree/archive-before-demo-cleanup-2026-12-09)에서 볼 수 있습니다. 새로 받을 때 위의 `--depth 1` 옵션을 사용하면 현재 데모 파일만 내려받습니다.
