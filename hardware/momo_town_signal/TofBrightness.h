#pragma once
#include <Arduino.h>
#include <Wire.h>
#include <VL53L0X.h>  // Pololu VL53L0X, not VL6180X
#include "DistanceBrightness.h"
#include "DistanceColor.h"

class TofBrightness {
 public:
  bool begin() {
    Wire.begin();  // UNO R3: SDA=A4, SCL=A5. INT and SHUT are not driven.
    Wire.setClock(100000);
#ifdef WIRE_HAS_TIMEOUT
    Wire.setWireTimeout(3000, true);
#endif
    sensor_.setTimeout(50);
    ready_ = sensor_.init();
    if (ready_) ready_ = sensor_.setMeasurementTimingBudget(20000);
    if (ready_) sensor_.startContinuous(50);
    return ready_;
  }
  void update(uint32_t now) {
    if (ready_ && (uint32_t)(now - lastPoll_) >= 20) {
      lastPoll_ = now;
      // Poll data-ready before readRangeContinuousMillimeters(), avoiding a range wait
      // that could fill the UNO's small serial RX buffer while LED frames arrive.
      const uint8_t status = sensor_.readReg(VL53L0X::RESULT_INTERRUPT_STATUS);
      if (sensor_.last_status) ready_ = false;
      else if (status & 0x07) {
        const uint16_t mm = sensor_.readRangeContinuousMillimeters();
        lastMm_ = mm;
        lastSample_ = now;
        haveSample_ = true;
        sampleValid_ = !sensor_.timeoutOccurred() && sensor_.last_status == 0 && mm >= 30 && mm <= 2000;
        curve_.observe(mm, sampleValid_, now);
        color_.observe(mm, sampleValid_, now);
      }
#ifdef WIRE_HAS_TIMEOUT
      if (Wire.getWireTimeoutFlag()) { Wire.clearWireTimeoutFlag(); ready_ = false; }
#endif
    }
    curve_.tick(now);
    color_.tick(now);
  }
  uint8_t scale(uint8_t value) const { return curve_.scale(value); }
  uint8_t level() const { return curve_.level(); }
  uint16_t colorHue() const { return color_.hue(); }
  uint8_t colorLevel() const { return color_.level(); }
  bool sensorReady() const { return ready_; }
  uint16_t millimeters() const { return lastMm_; }
  bool rangeValid(uint32_t now) const { return ready_ && haveSample_ && sampleValid_ && (uint32_t)(now - lastSample_) < DistanceBrightness::STALE_MS; }
  uint32_t sampleAge(uint32_t now) const { return haveSample_ ? (uint32_t)(now - lastSample_) : UINT32_MAX; }
 private:
  VL53L0X sensor_;
  DistanceBrightness curve_;
  DistanceColor color_;
  uint32_t lastPoll_ = 0;
  bool ready_ = false;
  uint16_t lastMm_ = 0;
  uint32_t lastSample_ = 0;
  bool haveSample_ = false, sampleValid_ = false;
};
