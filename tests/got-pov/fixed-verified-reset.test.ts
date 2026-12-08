import { expect, it } from "vitest";
import { OriginalTacticsHost } from "../../src/got-pov/originalHost";
import { createOriginalCampaign, ORIGINAL_SAVE_KEY, startOriginalEncounter } from "../../src/got-pov/originalCampaign";
import { RELEASE_TUTORIAL_SAVE_KEY } from "../../src/got-prologue/tutorialPersistence";

it("does not install a fixed reset without a verified save and never writes the tutorial", () => {
  const previous = JSON.stringify(startOriginalEncounter(createOriginalCampaign()));
  const archived = "an existing forest checkpoint";
  const values = new Map([[ORIGINAL_SAVE_KEY, previous], [RELEASE_TUTORIAL_SAVE_KEY, archived]]);
  const keys: string[] = [];
  let quota = true;
  const host = new OriginalTacticsHost({
    storage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => { keys.push(key); if (quota) throw new DOMException("Full", "QuotaExceededError"); values.set(key, value); },
      removeItem: key => { values.delete(key); }
    },
    reducedMotion: true, onStatus: () => {}, onScreenChange: () => {}, onExit: () => {},
    confirm: () => {}, playClips: () => {}, cancelPresentation: () => {}
  });
  const controller = host.controller, campaign = host.campaign;
  expect(host.resetVerified()).toBe(false);
  expect(host.screen).toBe("battle");
  expect(host.controller).toBe(controller);
  expect(host.campaign).toBe(campaign);
  expect(values.get(ORIGINAL_SAVE_KEY)).toBe(previous);
  expect(values.get(RELEASE_TUTORIAL_SAVE_KEY)).toBe(archived);
  quota = false;
  expect(host.resetVerified()).toBe(true);
  expect(host.screen).toBe("briefing");
  expect(JSON.parse(values.get(ORIGINAL_SAVE_KEY)!).screen).toBe("briefing");
  expect(values.get(RELEASE_TUTORIAL_SAVE_KEY)).toBe(archived);
  expect(keys).toEqual([ORIGINAL_SAVE_KEY, ORIGINAL_SAVE_KEY]);
});
