import { describe, expect, it } from "vitest";
import { createStoryTapGesture, type StoryTapPoint } from "../../src/got-story/storyTap";
const point = (overrides: Partial<StoryTapPoint> = {}): StoryTapPoint => ({pointerId: 1, isPrimary: true, button: 0, clientX: 20, clientY: 150, timeStamp: 100, ...overrides});
const release = (overrides: Partial<StoryTapPoint> = {}) => point({timeStamp: 150, ...overrides});

describe("forward-only scene taps", () => {
  it("advances on release without requiring a compatibility click", () => {
    const tap = createStoryTapGesture(); tap.down(point(), true, "story:1");
    expect(tap.up(release(), true, "story:1")).toBe(true);
  });
  it("never advances twice if the canvas also emits a compatibility click", () => {
    const tap = createStoryTapGesture(); tap.down(point(), true, "story:1");
    expect(tap.up(release(), true, "story:1")).toBe(true);
    expect(tap.click({...release({timeStamp: 160}), detail: 1}, true)).toBe(false);
    expect(tap.click({...release({timeStamp: 450}), detail: 1}, true)).toBe(false);
  });
  it("does not advance when a lesson becomes ready during its own input", () => {
    const tap = createStoryTapGesture(); tap.down(point(), false, "story:1");
    expect(tap.up(release(), true, "story:1")).toBe(false);
    expect(tap.click({...release(), detail: 1}, true)).toBe(false);
  });
  it("respects control, menu, selected-text and ending gates at both ends", () => {
    for (const [before, after] of [[false, true], [true, false], [false, false]]) {
      const tap = createStoryTapGesture(); tap.down(point(), before, "story:1");
      expect(tap.up(release(), after, "story:1")).toBe(false);
    }
  });
  it("does not advance another passage if it changed during a held pointer", () => {
    const tap = createStoryTapGesture(); tap.down(point(), true, "story:1");
    expect(tap.up(release(), true, "story:2")).toBe(false);
  });
  it("rejects drags, including a drag which returns to the starting point", () => {
    const tap = createStoryTapGesture(); tap.down(point(), true, "story:1"); tap.move(point({clientX: 50}));
    expect(tap.up(release(), true, "story:1")).toBe(false);
    expect(tap.click({...release(), detail: 1}, true)).toBe(false);
  });
  it("rejects distant releases and long presses", () => {
    for (const end of [release({clientX: 60}), release({timeStamp: 1000})]) {
      const tap = createStoryTapGesture(); tap.down(point(), true, "story:1");
      expect(tap.up(end, true, "story:1")).toBe(false);
    }
  });
  it("rejects multiple fingers and canceled gestures", () => {
    const tap = createStoryTapGesture(); tap.down(point(), true, "story:1");
    tap.down(point({pointerId: 2, isPrimary: false}), true, "story:1");
    expect(tap.up(release(), true, "story:1")).toBe(false);
    tap.down(point(), true, "story:1"); tap.cancel(release());
    expect(tap.up(release(), true, "story:1")).toBe(false);
  });
  it("rejects nonprimary buttons and unpaired releases", () => {
    const tap = createStoryTapGesture();
    expect(tap.up(release(), true, "story:1")).toBe(false);
    tap.down(point({button: 2}), true, "story:1");
    expect(tap.up(release({button: 2}), true, "story:1")).toBe(false);
  });
  it("keeps keyboard and nonpointer click fallback", () => {
    const tap = createStoryTapGesture();
    expect(tap.click({...point(), detail: 1}, true)).toBe(true);
    tap.down(point(), true, "story:1"); tap.up(release(), true, "story:1");
    expect(tap.click({...release(), detail: 0}, true)).toBe(true);
    expect(tap.click({...release(), detail: 0}, false)).toBe(false);
  });
  it("allows a new deliberate tap after the passage is ready", () => {
    const tap = createStoryTapGesture(); tap.down(point(), true, "story:1"); tap.up(release(), true, "story:1");
    tap.down(point({timeStamp: 200}), true, "story:2");
    expect(tap.up(release({timeStamp: 250}), true, "story:2")).toBe(true);
  });
});
