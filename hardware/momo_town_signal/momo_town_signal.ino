// Compatibility implementation from the recorded UNO pin map and 35-byte protocol.
// The original EQ .ino was not available; this is not a byte-for-byte restoration.
#include <RGBmatrixPanel.h>
#include "TofBrightness.h"
#include "SignalReceiver.h"

// Set to 0 for silent production firmware. Incoming 35-byte LED frames are unchanged.
#define TOF_TELEMETRY 1

RGBmatrixPanel matrix(8, 9, 10, 13, 12, A0, false);  // single buffer: UNO RAM
TofBrightness distanceLight;
SignalReceiver receiver;
uint16_t smoothHeight[32] = {};  // Q8 heights, no float buffers
uint32_t lastRender = 0;

void reportDistance(uint32_t now) {
#if TOF_TELEMETRY
  static uint32_t lastReport = 0;
  if ((uint32_t)(now - lastReport) < 200) return;
  lastReport = now;
  char line[80];
  const int length = snprintf(line, sizeof(line),
    "TOF mm=%u valid=%u sensor=%u brightness=%u hue=%u\n",
    distanceLight.millimeters(), (unsigned)distanceLight.rangeValid(now),
    (unsigned)distanceLight.sensorReady(), (unsigned)distanceLight.colorLevel(),
    (unsigned)distanceLight.colorHue());
  // Never wait for terminal output while receiving LED packets.
  if (length > 0 && length < (int)sizeof(line) && Serial.availableForWrite() >= length)
    Serial.write((const uint8_t*)line, length);
#endif
}

void receiveFrames() {
  // Bound work so even a continuous sender leaves time for sensor/render updates.
  uint8_t budget = 64;
  while (budget-- && Serial.available()) receiver.feed((uint8_t)Serial.read(), millis());
}

void setup() {
  Serial.begin(115200);
  distanceLight.begin();  // Failure leaves conservative brightness; LED service continues.
  matrix.begin();
  matrix.fillScreen(0);
  // Sensor telemetry goes only UNO -> computer; LED input remains binary.
}

void loop() {
  receiveFrames();
  const uint32_t now = millis();
  distanceLight.update(now);
  reportDistance(now);
  receiveFrames();
  if ((uint32_t)(now - lastRender) < 20) return;
  lastRender = now;
  // The app still chooses the bar heights. Distance now chooses saturated color,
  // with constant V=128 while valid (no distance-based brightness ramp).
  const uint16_t color = matrix.ColorHSV(distanceLight.colorHue(), 255, distanceLight.colorLevel(), false);
  for (uint8_t x = 0; x < 32; ++x) {
    const int16_t delta = ((uint16_t)receiver.heights[x] << 8) - smoothHeight[x];
    int16_t step = delta / 4;
    if (delta && !step) step = delta > 0 ? 1 : -1;
    smoothHeight[x] += step;
    const uint8_t height = (smoothHeight[x] + 128) >> 8;
    for (uint8_t y = 0; y < 16; ++y) matrix.drawPixel(x, y, y < height ? color : 0);
    receiveFrames();
  }
}
