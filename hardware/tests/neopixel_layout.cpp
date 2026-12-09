#include <assert.h>
#include "../momo_town_neopixel_8x32/MatrixLayout.h"

int main() {
  for (int config = 0; config < 16; ++config) {
    bool seen[256] = {};
    for (uint8_t x = 0; x < 32; ++x) for (uint8_t y = 0; y < 8; ++y) {
      const uint16_t index = matrixIndex(x, y, config & 1, config & 2, config & 4, config & 8);
      assert(index < 256 && !seen[index]); seen[index] = true;
    }
  }
  assert(matrixIndex(0, 0, false, true, false, false) == 0);
  assert(matrixIndex(0, 1, false, true, false, false) == 63);
  assert(matrixIndex(1, 0, true, true, false, false) == 15);
  assert(height8(0) == 0 && height8(1) == 1 && height8(6) == 3);
  assert(height8(15) == 8 && height8(16) == 8 && height8(255) == 8);
}
