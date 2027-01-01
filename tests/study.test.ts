import test from "node:test";
import assert from "node:assert/strict";
import { defaults, shouldAdvance, timeLabel, toggleDay, pulse } from "../src/study";

test("Feedback keeps original settings and distinguishes correct and wrong answers", () => {
  const upgraded = {...defaults, sound:true, vibrate:true};
  assert.equal(upgraded.soundStyle, "classic");
  assert.equal(pulse(upgraded.vibrationStyle, true), 30);
  assert.equal(pulse(upgraded.vibrationStyle, false), 80);
  for (const style of ["light", "double", "strong"]) {
    assert.notDeepEqual(pulse(style, true), pulse(style, false));
  }
});

test("Study defaults keep manual video, silent feedback and manual progression", () => {
  for (const flag of [defaults.enabled, defaults.autoplay, defaults.vibrate, defaults.sound, defaults.autoNext])
    assert.equal(flag, false);
  assert.equal(shouldAdvance(defaults, true, false), false);
  const auto = {...defaults, autoNext: true};
  assert.equal(shouldAdvance(auto, true, false), true);
  assert.equal(shouldAdvance(auto, false, false), false);
  assert.equal(shouldAdvance({...auto, stopOnError:false}, false, false), true);
  assert.equal(shouldAdvance(auto, true, true), false);
});

test("Local reminders keep at least one weekday and use 24-hour time", () => {
  assert.equal(timeLabel(defaults.minute), "16:00");
  assert.equal(timeLabel(3), "00:03");
  assert.equal(timeLabel(1439), "23:59");
  assert.equal(toggleDay(toggleDay(defaults.days, 5), 6), 31);
  for (let i=0; i<7; i++) assert.equal(toggleDay(1<<i, i), 1<<i);
});
