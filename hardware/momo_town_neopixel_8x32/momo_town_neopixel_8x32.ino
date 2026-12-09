// SECOND UNO/Nano only. The original UNO keeps the HUB75 panel and TOF sensor.
#include <Adafruit_NeoPixel.h>
#include "SignalReceiver.h"
#include "MatrixLayout.h"

const uint8_t DATA_PIN = 6;
const uint16_t PIXEL_COUNT = 256;
const uint8_t BRIGHTNESS_LIMIT = 24;  // fixed cap; external 5V still required
const bool COLUMN_MAJOR = false;    // true: serpentine columns of 8 pixels
const bool SERPENTINE = true;
const bool FLIP_X = false;
const bool FLIP_Y = false;

Adafruit_NeoPixel pixels(PIXEL_COUNT, DATA_PIN, NEO_GRB + NEO_KHZ800);
SignalReceiver receiver;
uint32_t lastReady = 0;
bool haveFrame = false;

void drawFrame() {
  pixels.clear();
  const uint32_t color = pixels.ColorHSV((uint16_t)receiver.hue << 8, 255, 255);
  for (uint8_t x = 0; x < 32; ++x) {
    const uint8_t height = height8(receiver.heights[x]);
    for (uint8_t y = 0; y < height; ++y)
      pixels.setPixelColor(matrixIndex(x, y, COLUMN_MAJOR, SERPENTINE, FLIP_X, FLIP_Y), color);
  }
  // ~7.7ms with interrupts disabled on AVR. Host MUST wait for the ACK below.
  pixels.show();
  haveFrame = true;
  Serial.println(F("NEO8X32 ACK"));
}

void setup() {
  Serial.begin(115200);
  pixels.begin();
  if (!pixels.getPixels()) {
    Serial.println(F("NEO8X32 ERROR MEMORY"));
    while (true) {}  // never acknowledge a frame without a valid buffer
  }
  pixels.setBrightness(BRIGHTNESS_LIMIT);
  pixels.clear();
  pixels.show();
  Serial.println(F("NEO8X32 READY"));
  lastReady = millis();
}

void loop() {
  while (Serial.available()) {
    if (receiver.feed((uint8_t)Serial.read(), millis())) drawFrame();
  }
  const uint32_t now = millis();
  // Repeat identification before the first frame, including boards that do not
  // automatically reset when their USB serial port is opened.
  if (!haveFrame && (uint32_t)(now - lastReady) >= 1000) {
    lastReady = now;
    Serial.println(F("NEO8X32 READY"));
  }
  // Only render complete host frames. An asynchronous watchdog show() could
  // interrupt reception of the first packet after an idle period on AVR.
  // A zero-height frame explicitly turns all pixels off.
}
