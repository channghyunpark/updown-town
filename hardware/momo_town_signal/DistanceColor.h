#pragma once
#include <stdint.h>

// Deliberate primary-color jumps; 20mm hysteresis avoids flickering at boundaries.
class DistanceColor {
 public:
  enum Zone : uint8_t { RED, GREEN, BLUE, UNKNOWN };
  void observe(uint16_t mm, bool valid, uint32_t now) {
    if (!valid || mm < 30 || mm > 2000) return;
    if (zone_ == UNKNOWN) zone_ = mm <= 200 ? RED : mm <= 500 ? GREEN : BLUE;
    else if (zone_ == RED) { if (mm > 520) zone_ = BLUE; else if (mm > 220) zone_ = GREEN; }
    else if (zone_ == GREEN) { if (mm < 180) zone_ = RED; else if (mm > 520) zone_ = BLUE; }
    else { if (mm < 180) zone_ = RED; else if (mm < 480) zone_ = GREEN; }
    lastValid_ = now;
  }
  void tick(uint32_t now) { if ((uint32_t)(now - lastValid_) >= 500) zone_ = UNKNOWN; }
  uint16_t hue() const { return zone_ == RED ? 0 : zone_ == GREEN ? 512 : zone_ == BLUE ? 1024 : 256; }
  uint8_t level() const { return zone_ == UNKNOWN ? 16 : 128; }
  Zone zone() const { return zone_; }
 private:
  Zone zone_ = UNKNOWN;
  uint32_t lastValid_ = 0;
};
