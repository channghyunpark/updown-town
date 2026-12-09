#pragma once
#include <stdint.h>

class SignalReceiver {
 public:
  uint8_t hue = 30, heights[32] = {};
  bool feed(uint8_t value, uint32_t now) {
    if (state_ && (uint32_t)(now - lastByte_) > 100) state_ = 0;
    lastByte_ = now;
    if (state_ == 0) { if (value == 255) state_ = 1; return false; }
    if (state_ == 1) { state_ = value == 254 ? 2 : value == 255 ? 1 : 0; return false; }
    if (state_ == 2) { pendingHue_ = value; index_ = 0; state_ = 3; return false; }
    if (value > 16) { state_ = value == 255 ? 1 : 0; return false; }
    pending_[index_++] = value;
    if (index_ != 32) return false;
    hue = pendingHue_;
    for (uint8_t i = 0; i < 32; ++i) heights[i] = pending_[i];
    state_ = 0;
    return true;
  }
 private:
  uint8_t state_ = 0, index_ = 0, pendingHue_ = 0, pending_[32] = {};
  uint32_t lastByte_ = 0;
};
