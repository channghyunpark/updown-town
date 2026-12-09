#pragma once
#include <stdint.h>

// Logical coordinates: x=0..31 left-to-right, y=0..7 top-to-bottom.
// Panels vary: change these options in the sketch after checking pixel order.
inline uint16_t matrixIndex(uint8_t x, uint8_t y, bool columns,
                            bool serpentine, bool flipX, bool flipY) {
  if (flipX) x = 31 - x;
  if (flipY) y = 7 - y;
  const uint8_t major = columns ? x : y;
  uint8_t minor = columns ? y : x;
  const uint8_t stride = columns ? 8 : 32;
  if (serpentine && (major & 1)) minor = stride - 1 - minor;
  return (uint16_t)major * stride + minor;
}

inline uint8_t height8(uint8_t height16) {
  return height16 > 16 ? 8 : (height16 + 1) / 2;
}
