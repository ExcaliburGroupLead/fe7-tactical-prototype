import { describe, expect, it } from "vitest";
import { CAST, PASSAGES, nextPassage, visibleHistory } from "../../src/got-story/kingsLanding/story";
describe("King's Landing isolated cinematic", () => {
  it("advances monotonically to a single terminal stage", () => {
    let index=0;
    for(let i=1;i<=PASSAGES.length;i++){ index=nextPassage(index); expect(index).toBe(i); }
    expect(nextPassage(index)).toBe(index);
  });
  it("keeps Journal limited to seen passages, and preserves narration/speech separation", () => {
    expect(visibleHistory(0)).toEqual([PASSAGES[0]]);
    expect(visibleHistory(2)).toEqual(PASSAGES.slice(0,3));
    expect(visibleHistory(PASSAGES.length)).toEqual(PASSAGES);
    expect(PASSAGES.filter(p=>p.kind==="speech").map(p=>CAST[p.speaker])).toEqual(["Jaime Lannister","Eddard Stark"]);
    expect(PASSAGES[PASSAGES.length-1].text).toMatch(/injuring his leg/);
  });
});
