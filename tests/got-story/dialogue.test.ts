import { describe, expect, it } from "vitest";
import { STORY as WOLVES } from "../../src/got-wolves/story";
import { STORY as SECRETS, EXCHANGES } from "../../src/got-secrets/story";
describe("explicit chapter narration and speech", () => {
  it("never attributes third-person narration to its viewpoint character", () => {
    for (const line of [WOLVES.judgment.lines[0], WOLVES.judgment.lines[1], WOLVES.ghost.lines[0], WOLVES.home.lines[6], SECRETS.tower.lines[0], SECRETS.secret.lines[1]])
      expect(line.kind).toBe("narration");
  });
  it("keeps embedded reported conversation as narration, with exact words intact", () => {
    expect(SECRETS.push.lines[0].kind).toBe("narration");
    expect(SECRETS.push.lines[0].text).toBe("Jaime reaches down and pulls Bran back onto the sill. He asks the boy's age. Seven, Bran answers, trying to steady his breath.");
    expect(WOLVES.lesson.lines[0].kind).toBe("narration");
  });
  it("labels direct authored speech and overheard exchanges separately", () => {
    expect(WOLVES.judgment.lines[2]).toMatchObject({kind:"speech",speaker:"Eddard Stark"});
    expect(WOLVES.plea.lines[1]).toMatchObject({kind:"speech",speaker:"Jon Snow"});
    expect(SECRETS.arrival.lines[1]).toMatchObject({kind:"speech",speaker:"Robert"});
    expect(SECRETS.letter.lines[1]).toMatchObject({kind:"speech",speaker:"Catelyn"});
    expect(EXCHANGES.map(line => [line.kind,line.speaker])).toEqual([["speech","Cersei"],["speech","Jaime"],["speech","Cersei"]]);
    for (const beat of [...Object.values(WOLVES),...Object.values(SECRETS)]) for (const line of beat.lines)
      expect(["narration","speech"]).toContain(line.kind);
  });
});
