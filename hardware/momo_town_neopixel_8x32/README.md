# 8×32 WS2812 추가 — 두 번째 UNO / Nano

두 패널을 **서로 다른 보드**에서 동시에 구동합니다.

- 기존 UNO: 32×16 RGB 패널 + TOF200C. 기존 배선과 펌웨어 유지.
- 추가 UNO 또는 Nano 5V: 이 폴더의 스케치로 8×32 WS2812 RGB 256개 제어.
- 두 보드를 컴퓨터에 각각 USB로 연결. 보드끼리 TX/RX를 직접 연결하지 않습니다.

UNO R3의 SRAM은 2KB입니다. 기존 RGB 패널 버퍼 768바이트와 NeoPixel 256개의 RGB 버퍼 768바이트에 기존 센서·통신 상태를 합치면, 현재 구성에서 한 UNO에 두 라이브러리를 함께 올릴 수 없습니다. 새 보드로 분리하면 RGB 패널의 주기적 갱신과 WS2812의 인터럽트 중지도 분리됩니다.

## 1. 연결 — 전원을 끄고 작업

**아래 D6는 추가 보드의 핀입니다. 기존 UNO의 D6는 기존 RGB 패널에 이미 사용 중입니다.**

| 8×32 WS2812 | 연결 |
| --- | --- |
| `5V` | 별도 정전압 5V 전원의 `+`에 직접 연결 |
| `GND` | 외부 전원 `−`와 추가 UNO/Nano `GND`를 공통 연결 |
| `DIN` | **추가 UNO/Nano D6 → 330Ω 직렬 저항 → DIN** |
| `DOUT` 또는 출력 화살표 쪽 | 다른 패널을 이어 붙이지 않으면 연결하지 않음 |

패널의 **입력 화살표/DIN 쪽**에 연결합니다. 저항은 DIN 가까이 둡니다. 패널의 5V–GND 사이에는 **500–1000µF, 정격 6.3V 이상** 전해 커패시터를 연결합니다. 커패시터 `+`는 5V, `−`는 GND입니다. 데이터선은 짧게 배선합니다.

```text
추가 UNO/Nano D6 ── 330Ω ── DIN [WS2812 8×32]
추가 UNO/Nano GND ───┬───── GND
외부 5V 전원 − ──────┘
외부 5V 전원 + ──────────── 5V
                          │ │
                      500–1000µF
                         +   −
```

추가 보드는 USB로 전원을 공급합니다. 패널 256개를 UNO 5V 핀/USB에서 급전하지 않습니다. 외부 전원의 +5V를 USB로 연결된 UNO의 5V 핀에 추가로 연결하지 않습니다. 두 패널이 같은 외부 전원을 사용한다면 각 패널로 전원을 분기하고 GND를 공통으로 연결합니다.

전원 용량·배선은 실제 패널 사양과 최대 밝기에 맞춥니다. 일반적인 60mA/픽셀 가정에서는 최대 흰색 256개가 약 15.4A이지만 제품마다 다릅니다. 기본 코드는 밝기 24/255로 제한하며, 이 제한이 적절한 외부 전원과 배선을 대신하지는 않습니다.

## 2. 업로드

1. Arduino IDE 라이브러리 관리자에서 **Adafruit NeoPixel by Adafruit** 설치.
2. `momo_town_neopixel_8x32.ino` 열기. `MatrixLayout.h`, `SignalReceiver.h`가 같은 폴더에 있어야 합니다.
3. 보드: **Arduino Uno** 또는 실제 **Arduino Nano** 모델 선택. Nano는 보드에 따라 Processor의 ATmega328P / Old Bootloader를 선택합니다.
4. **추가 보드의 포트**를 선택해 업로드합니다. 기존 TOF 보드에는 이 스케치를 올리지 않습니다.
5. 부팅 시 LED는 꺼진 상태입니다. 시리얼 모니터 115200에서 `NEO8X32 READY`가 보이면 새 펌웨어가 준비된 것입니다.

실제 보드 업로드와 256개 픽셀의 배선·점등 시험은 별도로 진행해야 합니다. 이 작업에서는 코드 컴파일과 모의 통신만 검증했습니다.

## 3. 새 패널만 시험

시리얼 모니터와 앱의 USB 연결을 닫습니다. 아래 Node 명령은 **전체 goose 프로젝트 안에서** 실행합니다. 펌웨어 ZIP만 Arduino IDE로 연 경우에는 원래 프로젝트의 시험 도구를 사용합니다.

```sh
node hardware/momo_town_neopixel_8x32/test_panels.mjs --list
node hardware/momo_town_neopixel_8x32/test_panels.mjs --neo-port /dev/cu.NEO_PORT --seconds 12
```

`/dev/cu.NEO_PORT`는 실제 추가 보드의 포트로 바꿉니다. 8×8 구역이 왼쪽부터 빨강 → 초록 → 파랑 → 노랑으로 2초씩 차례로 켜집니다. Ctrl+C 또는 시간 만료 시 0 높이 프레임을 보내고 종료합니다. 케이블 분리 등 전송 실패 시 소등은 보장되지 않습니다.

표시 위치가 어긋나면 스케치 위쪽 옵션을 실제 패널에 맞춥니다.

- `COLUMN_MAJOR = false`: 가로 32개씩 행을 따라 연결된 패널(기본).
- `COLUMN_MAJOR = true`: 세로 8개씩 열을 따라 연결된 패널.
- `SERPENTINE = true`: 지그재그 배선. 순방향 반복 배선이면 `false`.
- `FLIP_X`, `FLIP_Y`: 좌우/상하 반전.
- 색 순서가 다르면 `NEO_GRB`를 제품의 RGB 순서로 변경.

256개 픽셀 좌표는 16가지 배열 옵션 모두에서 중복·누락 없이 0–255로 매핑되는지 C++ 테스트로 확인했습니다. 실제 제품의 첫 픽셀 위치와 배선 방향은 이 시험으로 판단합니다.

## 4. 두 패널 + 거리 센서를 함께 시험

두 보드를 모두 USB로 연결하고 각 포트를 확인합니다. 아래 경로는 실제 값으로 바꿉니다.

```sh
node hardware/momo_town_neopixel_8x32/test_panels.mjs \
  --rgb-port /dev/cu.RGB_PORT \
  --neo-port /dev/cu.NEO_PORT \
  --seconds 20
```

고정 높이 신호를 두 패널에 동시에 보냅니다. 기존 TOF 센서에서 손/흰 종이를 **10cm → 35cm → 70cm**로 옮겨 빨강 → 초록 → 파랑 전환을 확인합니다. 기존 UNO의 TOF 텍스트에서 색을 받아 새 패널에도 전달합니다. 새 패널의 밝기는 독립적인 24/255 제한을 사용하므로 두 패널의 실제 밝기는 다릅니다.

## 5. 프로젝트 앱에서 사용

두 포트를 환경변수로 지정해 서버를 실행합니다.

```sh
TOWN_RGB_PORT=/dev/cu.RGB_PORT \
TOWN_NEOPIXEL_PORT=/dev/cu.NEO_PORT \
npm run dev
```

아이패드 또는 컴퓨터의 기존 앱에서 ‘컴퓨터 USB 보드 연결’ 후 ‘빛 시험’을 실행합니다. 서버가 두 보드를 열고 같은 높이 신호를 전달합니다. 새 보드의 `NEO8X32 READY` 식별과 매 프레임의 `NEO8X32 ACK`를 확인하므로 잘못된 펌웨어나 응답 없음은 연결/전송 실패로 처리합니다.

환경변수를 지정하지 않으면 기존 단일 UNO 방식이 유지됩니다. Nano/CH340 등은 추가 보드의 실제 포트를 명시하면 사용할 수 있습니다. USB 포트 경로는 재연결 시 바뀔 수 있습니다.

이 통합은 프로젝트의 Socket.IO 마을 신호등 릴레이에 적용합니다. **`up_down_town_ui_v11.html` 단독 파일의 `S,...`/`R,...` 텍스트 프로토콜과는 다릅니다.** 단독 v11을 실물과 연결하려면 그 입력·결과 명령을 이 릴레이로 변환하는 추가 연결이 필요합니다.

## 통신과 검증

- PC → 두 보드: 115200bps, `[255,254,hue,height0,...,height31]` 35바이트.
- 기존 32×16 높이 0–16을 새 패널의 0–8로 축소. 0 높이는 소등.
- 추가 보드: 완전한 프레임 수신 → 256개 픽셀 전송 → `NEO8X32 ACK`.
- NeoPixel 전송 중 약 7.7ms 동안 AVR UART 인터럽트가 정지하므로 서버는 **ACK를 받은 뒤** 다음 프레임을 보냅니다. 임의 시리얼 도구로 연속 스트리밍하지 않습니다.
- 기존 보드의 `TOF ... hue=...`가 700ms 이내에 수신되면 새 보드의 색에 반영합니다. 오래된 값이면 원래 앱 hue를 사용합니다.
- 부팅은 소등. 정상 종료는 명시적 0 높이 프레임. 자동 통신 타임아웃 소등은 없으며, USB 분리 시 마지막 표시가 남을 수 있습니다.
- UNO/Nano 컴파일, 좌표 매핑, 프레임 파서, ACK 대기·타임아웃·포트 정리·TOF 색 복사 및 기존 앱 테스트를 확인합니다. 실제 점등 확인과 펌웨어 업로드는 포함하지 않습니다.

참고: [Adafruit 배선 권장 사항](https://learn.adafruit.com/adafruit-neopixel-uberguide/best-practices), [전원 계산](https://learn.adafruit.com/adafruit-neopixel-uberguide/powering-neopixels), [NeoPixel RAM 사용](https://learn.adafruit.com/adafruit-neopixel-uberguide/arduino-library-use), [UNO 공식 사양](https://store.arduino.cc/products/arduino-uno-rev3).
