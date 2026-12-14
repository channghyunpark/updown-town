/*
  Momo Town - Arduino Mega 2560 (Uno A + Uno B 합본)  /  Up-Down Town UI v44용

  Uno A(메인)와 Uno B(언더글로우)가 하던 일을 Mega 한 대가 모두 해요.
  UI와 주고받는 줄은 Uno A와 완전히 같아서 UI 코드는 바꿀 필요가 없어요.

  역할 나누기
    UI(화면)가 게임의 두뇌예요. 아두이노는
      1) 입력을 보내고 (카드 태그, 조이스틱, 버튼, 부지별 실제 층수)
      2) UI가 보내 주는 대로 불을 켜요.

  필요한 라이브러리: FastLED, MFRC522 (by GithubCommunity)

  핀 배치 (Mega)
    RC522 : SDA(SS)=D53, SCK=D52, MOSI=D51, MISO=D50, RST=D49, VCC=3.3V(!), GND
    조이스틱 : VRx=A0, VRy=A1, +5V, GND  (SW는 연결 안 함)
    확인 버튼 : 24mm 아케이드 버튼, 한쪽 다리=D24, 다른 다리=GND  (내부 풀업 사용)
    층수 인식 : 부지1~4 = A5, A4, A3, A2 (코드의 FLOOR_PINS 참고), 각 부지 A접점=5V, B접점=아날로그 핀 + 기준저항 5k(10k 두 개 병렬)로 GND, 층마다 10k
    NeoPixel 위 : D6 -> 330옴 -> 8x32 패널 DIN, 패널 DOUT -> 조이스틱 링 DIN
    NeoPixel 언더글로우 : D7 -> 330옴 -> 언더글로우 8x32 패널 DIN   (Uno B의 D6에 꽂던 선)
    네오픽셀 전원 GND와 Mega GND는 꼭 연결

  UI로 보내는 줄 (115200bps)
    TAG,<uid> / JOY,<L|R|U|D> / BTN / LOTS,<n1>,<n2>,<n3>,<n4>
  UI에서 받는 줄
    ~  /  B,<부지>,<가게>,<층>,<예측>,<선택>,<결과>  /  C  /  M,<U|D|N|I> / A,<0|1>
*/
#include <FastLED.h>
#include <SPI.h>
#include <MFRC522.h>

// ---------------- 설정 ----------------
#define LED_PIN      6
#define PANEL_LEDS   256
#define RING_LEDS    16
#define NUM_LEDS     (PANEL_LEDS + RING_LEDS)
#define MAX_MA       3000        // USB 전원으로만 쓰면 450으로 낮추세요
#define BASE_BRIGHT  200

#define GLOW_PIN     7           // 언더글로우 (예전 Uno B)
#define GLOW_LEDS    256
#define GLOW_MA      1500        // 언더글로우는 은은하게
#define GLOW_BRIGHT  70

#define RFID_SS      53
#define RFID_RST     49

#define BTN_PIN      24          // 아케이드 버튼 -> BTN (조이스틱과 분리)
#define JOY_X        A0
#define JOY_Y        A1
#define NLOT         4
const bool SWAP_AXES = false;    // 좌우와 위아래가 바뀌어 나오면 true
const bool FLIP_UD   = true;     // 위아래가 반대로 나오면 true (지금 보드는 반대라서 true)
const bool FLIP_LOTS = true;     // 패널에서 부지 순서가 4-3-2-1로 보이면 true (왼쪽부터 1-2-3-4가 되게)

// 부지 1~4의 층수 인식 핀. 지금 보드는 배선이 반대로 되어 있어서 왼쪽 부지 1 = A5 ... 오른쪽 부지 4 = A2
const uint8_t FLOOR_PINS[NLOT] = {A5, A4, A3, A2};
// 층 저항 / 기준 저항 조합 (floor_test_copper와 같은 번호)
//   1 : 층 10k + 기준 5k(10k 두 개 병렬)   <- 지금 설정 (층 20k + 기준 10k도 같음)
//   3 : 층 20k + 기준 4.7k
#define PRESET 1
#if PRESET == 1
const int TH[5] = {170, 426, 563, 648, 706};
#define SHORT_LIMIT 790
#else
const int TH[5] = {97, 261, 375, 459, 524};
#define SHORT_LIMIT 640                            // 이보다 크면 꽂는 순간 합선으로 보고 무시
#endif

// UI COMPANIES.led 와 같은 색 (Ice Cream, Restaurant, Theme Park, Bicycle)
const CRGB SHOP_COLOR[4] = { CRGB(255, 70, 130), CRGB(255, 80, 0), CRGB(40, 130, 255), CRGB(150, 70, 255) };

// ---------------- 상태 ----------------
CRGB leds[NUM_LEDS];
CRGB glow[GLOW_LEDS];
CLEDController *panelCtl, *glowCtl;
MFRC522 rfid(RFID_SS, RFID_RST);

uint8_t floors[NLOT] = {0, 0, 0, 0};
uint8_t candFloor[NLOT] = {0, 0, 0, 0};
unsigned long candSince[NLOT] = {0, 0, 0, 0};

// UI가 정해 주는 부지별 불 상태
int8_t  lotShop[NLOT]   = {-1, -1, -1, -1};
uint8_t lotPred[NLOT]   = {0, 0, 0, 0};
uint8_t lotActive[NLOT] = {0, 0, 0, 0};
int8_t  lotRes[NLOT]    = {0, 0, 0, 0};
unsigned long activeSince[NLOT] = {0, 0, 0, 0};

unsigned long pauseUntil = 0, lastJoy = 0, lastRx = 0;
int joyCX = 512, joyCY = 512;
bool btnPrev = HIGH;

// 언더글로우 분위기 (I 대기, U 상승장, D 하락장, N 뉴스)
char glowMode = 'I', glowBefore = 'I';
unsigned long newsAt = 0;
bool alertActive = false;
unsigned long alertAt = 0;
const unsigned long ALERT_MS = 6000;
CRGB alertColor() { return (millis() - alertAt) % 1000 < 500 ? CRGB(255, 0, 0) : CRGB::Black; }

// 오름 = 빨강, 내림 = 파랑 (한국 주식 색, 화면과 같음)
const CRGB UP_COL = CRGB(255, 40, 60), DOWN_COL = CRGB(40, 110, 255);

// ---------------- 패널 ----------------
uint16_t XY(uint8_t x, uint8_t y) { return (x % 2 == 0) ? x * 8 + y : x * 8 + (7 - y); }
void fillLot(uint8_t lot, CRGB c) {
  uint8_t p = FLIP_LOTS ? (NLOT - 1 - lot) : lot;   // 패널 위 실제 위치
  for (uint8_t x = p * 8; x < p * 8 + 8; x++)
    for (uint8_t y = 0; y < 8; y++) leds[XY(x, y)] = c;
}
void fillRing(CRGB c) { for (uint8_t i = 0; i < RING_LEDS; i++) leds[PANEL_LEDS + i] = c; }

// ---------------- 층수 ----------------
uint8_t readFloors(uint8_t lot) {
  int v[9];
  for (uint8_t i = 0; i < 9; i++) v[i] = analogRead(FLOOR_PINS[lot]);
  for (uint8_t i = 1; i < 9; i++) { int k = v[i], j = i; while (j > 0 && v[j - 1] > k) { v[j] = v[j - 1]; j--; } v[j] = k; }
  int m = v[4];                                     // 중앙값
  if (m > SHORT_LIMIT) return 255;
  uint8_t n = 0;
  while (n < 5 && m >= TH[n]) n++;
  return n;
}
void sendLots() {
  Serial.println(F("CAPS,ALERT"));
  Serial.print(F("LOTS"));
  for (uint8_t l = 0; l < NLOT; l++) { Serial.print(','); Serial.print(floors[l]); }
  Serial.println();
}
void updateFloors() {
  static unsigned long lastSend = 0;
  bool changed = false;
  for (uint8_t l = 0; l < NLOT; l++) {
    uint8_t n = readFloors(l);
    if (n == 255) { candSince[l] = millis(); continue; }
    if (n != candFloor[l]) { candFloor[l] = n; candSince[l] = millis(); }
    if (candFloor[l] != floors[l] && millis() - candSince[l] > 500) { floors[l] = candFloor[l]; changed = true; }
  }
  if (changed || millis() - lastSend > 2000) { lastSend = millis(); sendLots(); }
}

// ---------------- 입력 ----------------
void checkTag() {
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  Serial.print(F("TAG,"));
  for (uint8_t i = 0; i < 4; i++) { if (rfid.uid.uidByte[i] < 0x10) Serial.print('0'); Serial.print(rfid.uid.uidByte[i], HEX); }
  Serial.println();
  rfid.PICC_HaltA();
}
void handleInput() {
  // 조이스틱: 한 번 기울이면 300ms 동안 다음 입력을 안 받음
  if (millis() - lastJoy > 300) {
    int ax = analogRead(JOY_X) - joyCX, ay = analogRead(JOY_Y) - joyCY;
    int dx = SWAP_AXES ? ay : ax, dy = SWAP_AXES ? ax : ay;
    if (FLIP_UD) dy = -dy;
    if (abs(dx) > 250 || abs(dy) > 250) {
      lastJoy = millis();
      if (abs(dy) >= abs(dx)) Serial.println(dy > 0 ? F("JOY,U") : F("JOY,D"));
      else                    Serial.println(dx > 0 ? F("JOY,R") : F("JOY,L"));
    }
  }
  // 버튼: 누르는 순간 한 번만 BTN (30ms 안의 떨림은 무시)
  static unsigned long btnChanged = 0;
  bool b = digitalRead(BTN_PIN);
  if (b != btnPrev && millis() - btnChanged > 30) {
    btnChanged = millis();
    btnPrev = b;
    if (b == LOW) Serial.println(F("BTN"));
  }
}

// ---------------- 언더글로우 (예전 Uno B) ----------------
void setGlow(char c) {
  if (c == 'N') { if (glowMode != 'N') glowBefore = glowMode; newsAt = millis(); glowMode = 'N'; }
  else if (c == 'I' || c == 'U' || c == 'D') glowMode = c;
}
void wave(uint8_t hue, int8_t dir) {
  uint8_t t = millis() / 12;
  for (uint8_t x = 0; x < 32; x++) {
    uint8_t v = sin8(x * 16 + t * dir);
    v = scale8(v, 200) + 30;
    for (uint8_t y = 0; y < 8; y++) glow[XY(x, y)] = CHSV(hue, 220, v);
  }
}
void drawGlow() {
  if (glowMode == 'N' && millis() - newsAt > 3000) glowMode = glowBefore;
  if (glowMode == 'U') wave(0, 1);               // 빨강, 오른쪽으로
  else if (glowMode == 'D') wave(160, -1);       // 파랑, 왼쪽으로
  else if (glowMode == 'N') {                    // 흰 빛이 한 줄로 흐름
    fadeToBlackBy(glow, GLOW_LEDS, 40);
    uint8_t x = (millis() / 40) % 32;
    for (uint8_t y = 0; y < 8; y++) glow[XY(x, y)] = CRGB(255, 240, 200);
  } else {                                       // 대기: 숨쉬는 보라
    uint8_t v = beatsin8(12, 30, 120);
    fill_solid(glow, GLOW_LEDS, CHSV(190, 200, v));
  }
}

// ---------------- UI에서 받기 ----------------
void handleLine(char *s) {
  if (s[0] == 'C' && s[1] == 0) {
    alertActive = false;
    for (uint8_t l = 0; l < NLOT; l++) { lotShop[l] = -1; lotPred[l] = 0; lotActive[l] = 0; lotRes[l] = 0; }
    setGlow('I'); return;
  }
  if (s[0] == 'M' && s[1] == ',') { setGlow(s[2]); return; }
  if (s[0] == 'A' && s[1] == ',' && (s[2] == '0' || s[2] == '1') && s[3] == 0) {
    alertActive = s[2] == '1'; alertAt = millis(); return;
  }
  if (s[0] == 'B' && s[1] == ',') {
    int v[6] = {0, -1, 0, 0, 0, 0}; uint8_t k = 0; char *p = s + 2;
    while (*p && k < 6) { v[k++] = atoi(p); while (*p && *p != ',') p++; if (*p == ',') p++; }
    if (k < 6) return;                               // 깨진 줄은 무시
    int l = v[0]; if (l < 0 || l >= NLOT || v[1] < -1 || v[1] > 3) return;
    if (v[4] != lotActive[l] || v[1] != lotShop[l]) activeSince[l] = millis();
    lotShop[l] = v[1]; lotPred[l] = v[3]; lotActive[l] = v[4]; lotRes[l] = v[5];
  }
}
void handlePC() {
  static char line[32]; static uint8_t n = 0;
  while (Serial.available()) {
    char c = Serial.read();
    lastRx = millis();
    if (c == '~') { pauseUntil = millis() + 80; continue; }
    if (c == '\r') continue;
    if (c != '\n') { if (n < sizeof(line) - 1) line[n++] = c; continue; }
    line[n] = 0; n = 0; handleLine(line);
  }
}

// ---------------- 화면 ----------------
// LED를 켜는 동안(약 8ms)은 시리얼을 못 받아요. 화면에서 뭔가 오고 있으면 잠깐 미뤄요.
bool canShow() { return !(millis() < pauseUntil || Serial.available() || millis() - lastRx < 25); }

void renderPanel() {
  uint8_t pulse = beatsin8(40, 60, 255);
  int8_t act = -1;
  for (uint8_t l = 0; l < NLOT; l++) {
    int8_t s = lotShop[l];
    CRGB c = CRGB::Black;
    if (s >= 0) {
      unsigned long t = millis() - activeSince[l];
      if (lotRes[l] != 0) c = lotRes[l] > 0 ? UP_COL : DOWN_COL;   // 결과: 오름 빨강, 내림 파랑
      else if (lotActive[l] == 2) { c = SHOP_COLOR[s]; c.nscale8(t < 500 ? 255 : beatsin8(90, 30, 255)); act = l; }  // 자리 고르는 중
      else if (lotActive[l] == 1) { c = SHOP_COLOR[s]; c.nscale8(t < 500 ? 255 : (floors[l] ? 255 : pulse)); act = l; }
      else if (floors[l] > 0) { c = SHOP_COLOR[s]; c.nscale8(70 + floors[l] * 37); }   // 다른 가게: 층 많을수록 밝게
    }
    fillLot(l, c);
  }
  CRGB r;
  if (act < 0) { r = CRGB(120, 60, 255); r.nscale8(pulse); }   // 태그 기다림
  else if (lotPred[act] == 1) r = UP_COL;                       // Up
  else if (lotPred[act] == 2) r = DOWN_COL;                     // Down
  else r = SHOP_COLOR[lotShop[act]];
  fillRing(r);
  if (alertActive) fill_solid(leds, NUM_LEDS, alertColor());
  // 패널만 따로 켜기 (전류 제한 적용)
  panelCtl->showLeds(calculate_max_brightness_for_power_mW(leds, NUM_LEDS, BASE_BRIGHT, 5UL * MAX_MA));
}

void renderGlow() {
  if (alertActive) fill_solid(glow, GLOW_LEDS, alertColor()); else drawGlow();
  glowCtl->showLeds(calculate_max_brightness_for_power_mW(glow, GLOW_LEDS, GLOW_BRIGHT, 5UL * GLOW_MA));
}

void setup() {
  Serial.begin(115200);
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(RFID_SS, OUTPUT);                       // Mega SPI 안정용
  delay(50);
  joyCX = analogRead(JOY_X); joyCY = analogRead(JOY_Y);
  SPI.begin();
  rfid.PCD_Init();
  panelCtl = &FastLED.addLeds<WS2812B, LED_PIN, GRB>(leds, NUM_LEDS);
  glowCtl  = &FastLED.addLeds<WS2812B, GLOW_PIN, GRB>(glow, GLOW_LEDS);
  Serial.println(F("CAPS,ALERT"));
  Serial.println(F("READY"));
}

void loop() {
  handlePC();
  if (alertActive && millis() - alertAt >= ALERT_MS) alertActive = false;
  checkTag();
  handleInput();
  updateFloors();
  // 패널과 언더글로우를 15ms마다 번갈아 켜요 (한 번에 하나씩이라 멈춤 시간이 Uno 때와 같음)
  static unsigned long lastDraw = 0;
  static bool glowTurn = false;
  if (millis() - lastDraw > 15 && canShow()) {
    lastDraw = millis();
    if (glowTurn) renderGlow(); else renderPanel();
    glowTurn = !glowTurn;
  }
}
