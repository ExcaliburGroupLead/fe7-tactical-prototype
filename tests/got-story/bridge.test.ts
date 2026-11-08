import { describe, expect, it } from "vitest";
import { readStoryMessage, STORY_CONTENT, STORY_NEXT, STORY_BACK, type StoryChapter } from "../../src/got-story/bridge";
const source = {};
const origin = "https://private.example";
const message = (chapter: StoryChapter, type: string, extra: object) => ({ type, version: 1, chapter, contentId: STORY_CONTENT[chapter], ...extra });
const read = (chapter: StoryChapter, data: unknown, sender: unknown = source, from = origin) =>
  readStoryMessage({ source: sender, origin: from, data }, source, origin, chapter);

describe("isolated chapter bridge", () => {
  for (const chapter of ["wolves", "secrets"] as const) {
    it(`${chapter} accepts only its fixed completion and backward routes`, () => {
      expect(read(chapter, message(chapter, "got-story-complete", { target: STORY_NEXT[chapter] })))
        .toEqual({ type: "complete", target: STORY_NEXT[chapter] });
      expect(read(chapter, message(chapter, "got-story-navigate", { target: STORY_BACK[chapter] })))
        .toEqual({ type: "navigate", target: STORY_BACK[chapter] });
      for (const target of ["https://evil.example", "javascript:alert(1)", "home", "", null]) {
        expect(read(chapter, message(chapter, "got-story-complete", { target }))).toBeUndefined();
        expect(read(chapter, message(chapter, "got-story-navigate", { target }))).toBeUndefined();
      }
    });
    it(`${chapter} accepts bounded heights and rejects command fields`, () => {
      expect(read(chapter, message(chapter, "got-story-height", { height: 812.2 }))).toEqual({ type: "height", height: 813 });
      for (const height of [319, 4001, NaN, Infinity, "800", null])
        expect(read(chapter, message(chapter, "got-story-height", { height }))).toBeUndefined();
      expect(read(chapter, message(chapter, "got-story-height", { height: 800, command: "reset" }))).toBeUndefined();
    });
  }
  it("rejects stale frames, foreign or opaque origins and a missing expected frame", () => {
    const data = message("wolves", "got-story-complete", { target: "secrets" });
    expect(read("wolves", data, {})).toBeUndefined();
    expect(read("wolves", data, source, "https://other.example")).toBeUndefined();
    expect(read("wolves", data, source, "null")).toBeUndefined();
    expect(readStoryMessage({ data, source, origin }, null, origin, "wolves")).toBeUndefined();
    expect(readStoryMessage({ data, source, origin: "null" }, source, "null", "wolves")).toBeUndefined();
  });
  it("rejects wrong chapters, content versions, malformed shapes and hidden fields", () => {
    const data = message("wolves", "got-story-complete", { target: "secrets" });
    const candidates = [null, [], "complete", { ...data, chapter: "secrets" }, { ...data, contentId: "old" },
      { ...data, version: 2 }, { ...data, type: "got-prologue-complete" }, { ...data, url: "/bad" },
      { ...data, [Symbol("hidden")]: true }, Object.create(data), { ...data, target: "tactics" }];
    for (const candidate of candidates) expect(read("wolves", candidate)).toBeUndefined();
    expect(read("secrets", data)).toBeUndefined();
  });
});
