#pragma once
#include <stdint.h>

// Pure logic: brightness is a multiplier, never a command to light an empty pixel.
class DistanceBrightness {
 public:
  static const uint16_t NEAR_MM = 100, FAR_MM = 800;
  static const uint8_t MIN_LEVEL = 16, MAX_LEVEL = 160;
  static const uint32_t STALE_MS = 500, STEP_MS = 20;

  void observe(uint16_t mm, bool valid, uint32_t now) {
    if (!valid || mm < 30 || mm > 2000) return;
    filtered_ = haveRange_ ? (3UL * filtered_ + mm) / 4 : mm;
    haveRange_ = true;
    lastValid_ = now;
    const uint16_t distance = filtered_ < NEAR_MM ? NEAR_MM : filtered_ > FAR_MM ? FAR_MM : filtered_;
    target_ = MAX_LEVEL - (uint32_t)(distance - NEAR_MM) * (MAX_LEVEL - MIN_LEVEL) / (FAR_MM - NEAR_MM);
  }
  void tick(uint32_t now) {
    if (!haveRange_ || (uint32_t)(now - lastValid_) >= STALE_MS) {
      target_ = MIN_LEVEL;
      haveRange_ = false;
    }
    if ((uint32_t)(now - lastStep_) < STEP_MS) return;
    lastStep_ = now;
    int16_t delta = (int16_t)target_ - level_;
    int16_t step = delta / 4;
    if (delta && !step) step = delta > 0 ? 1 : -1;
    level_ = (uint8_t)(level_ + step);
  }
  uint8_t level() const { return level_; }
  uint8_t scale(uint8_t value) const { return (uint16_t)value * level_ / 255; }
 private:
  uint16_t filtered_ = 0;
  uint32_t lastValid_ = 0, lastStep_ = 0;
  uint8_t target_ = MIN_LEVEL, level_ = MIN_LEVEL;
  bool haveRange_ = false;
};
