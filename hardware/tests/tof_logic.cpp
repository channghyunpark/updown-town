#include <assert.h>
#include "../momo_town_signal/DistanceBrightness.h"
#include "../momo_town_signal/SignalReceiver.h"
#include "../momo_town_signal/DistanceColor.h"

int main() {
  DistanceColor color;
  assert(color.zone() == DistanceColor::UNKNOWN && color.level() == 16);
  color.observe(80, true, 1); assert(color.hue() == 0 && color.level() == 128);
  color.observe(210, true, 2); assert(color.hue() == 0);
  color.observe(221, true, 3); assert(color.hue() == 512 && color.level() == 128);
  color.observe(190, true, 4); assert(color.hue() == 512);
  color.observe(179, true, 5); assert(color.hue() == 0);
  color.observe(700, true, 6); assert(color.hue() == 1024 && color.level() == 128);
  color.observe(490, true, 7); assert(color.hue() == 1024);
  color.observe(479, true, 8); assert(color.hue() == 512);
  color.observe(520, true, 9); assert(color.hue() == 512);
  color.observe(521, true, 10); assert(color.hue() == 1024);
  color.observe(80, true, 11); assert(color.hue() == 0); // large jumps cross both boundaries
  color.observe(0, true, 12); color.observe(65535, true, 13); color.observe(700, false, 14);
  assert(color.hue() == 0); color.tick(511); assert(color.level() == 16 && color.hue() == 256);
  color.observe(350, true, 512); assert(color.hue() == 512 && color.level() == 128);
  color.observe(700, true, 0xfffffff0UL); color.tick(25); assert(color.hue() == 1024);
  color.tick(600); assert(color.zone() == DistanceColor::UNKNOWN);
  DistanceBrightness light;
  assert(light.level() == 16 && light.scale(0) == 0);
  for (uint32_t t = 0; t < 2000; t += 20) {
    light.observe(50, true, t); light.tick(t);
    assert(light.level() >= 16 && light.level() <= 160);
  }
  assert(light.level() == 160);
  // Invalid values never become near-distance brightness commands.
  for (uint32_t t = 2000; t < 5000; t += 20) {
    light.observe(0, true, t); light.observe(65535, true, t); light.observe(100, false, t); light.tick(t);
  }
  assert(light.level() == 16 && light.scale(255) == 16 && light.scale(0) == 0);
  for (uint32_t t = 5000; t < 7000; t += 20) { light.observe(2000, true, t); light.tick(t); }
  assert(light.level() == 16);
  for (uint32_t t = 7000; t < 10000; t += 20) { light.observe(100, true, t); light.tick(t); }
  assert(light.level() == 160);
  // Millis rollover must not trigger an invalid bright step or disable scheduling.
  DistanceBrightness wrapped;
  wrapped.observe(100, true, 0xfffffff0UL); wrapped.tick(0xfffffff0UL);
  wrapped.observe(100, true, 25); wrapped.tick(25); assert(wrapped.level() > 16);
  for (uint32_t t = 600; t < 3000; t += 20) wrapped.tick(t);
  assert(wrapped.level() == 16);

  SignalReceiver rx;
  assert(!rx.feed(42, 0)); assert(!rx.feed(255, 1)); assert(!rx.feed(254, 2)); assert(!rx.feed(255, 3));
  for (int i = 0; i < 31; ++i) { assert(!rx.feed(6, i + 4)); assert(rx.heights[i] == 0); }
  assert(rx.feed(6, 35)); assert(rx.hue == 255 && rx.heights[31] == 6);
  rx.feed(255, 40); rx.feed(254, 41); rx.feed(30, 42); rx.feed(17, 43);
  assert(rx.hue == 255 && rx.heights[0] == 6);
  rx.feed(255, 50); rx.feed(254, 51); rx.feed(30, 52); rx.feed(0, 200); // stalled partial packet
  assert(rx.heights[0] == 6);
  rx.feed(255, 201); rx.feed(254, 202); rx.feed(30, 203);
  for (int i = 0; i < 32; ++i) rx.feed(0, 204 + i);
  assert(rx.hue == 30 && rx.heights[0] == 0 && rx.heights[31] == 0);
}
