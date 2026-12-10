import test from "node:test";
import assert from "node:assert/strict";
import { filterSliderToHz, filterHzToSlider } from "../js/audio/filter-scale.js";

test("DJ filter slider uses a logarithmic scale across 100 Hz to 18 kHz", () => {
  assert.equal(filterSliderToHz(0), 100);
  assert.equal(filterSliderToHz(100), 18000);
  assert.ok(filterSliderToHz(50) > 1300 && filterSliderToHz(50) < 1400);
  assert.ok(filterSliderToHz(75) > filterSliderToHz(50));
});

test("DJ filter Hz values round-trip to a stable slider percentage", () => {
  for (const percent of [0, 10, 25, 50, 75, 90, 100]) {
    assert.ok(Math.abs(filterHzToSlider(filterSliderToHz(percent)) - percent) <= 1);
  }
});

test("DJ filter mapping clamps values to the supported cutoff range", () => {
  assert.equal(filterSliderToHz(-5), 100);
  assert.equal(filterSliderToHz(200), 18000);
  assert.equal(filterHzToSlider(0), 0);
  assert.equal(filterHzToSlider(99999), 100);
});
