import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OriginalTacticsHost, type HostOptions, type TacticsCampaignShape } from "../../src/got-pov/originalHost";
import { createOriginalCampaign, ORIGINAL_SAVE_KEY, saveOriginalCampaign, startOriginalEncounter } from "../../src/got-pov/originalCampaign";
import { createPromotionTrialsCampaign, PROMOTION_TRIALS_SAVE_KEY, savePromotionTrialsCampaign, startPromotionTrialsEncounter } from "../../src/got-pov/promotionTrialsCampaign";
import { promotionTrialsService } from "../../src/got-pov/promotionTrialsService";
import type { SaveStorage } from "../../src/got-pov/persistence";
import { ViewNode, viewDocument } from "../helpers/original-view-dom";

class Storage implements SaveStorage {
  values = new Map<string, string>(); writes = 0;
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.writes++; this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
// Captured through the unchanged successful view/host route at 3b00ae59,
// before the P0a controller implementation; pins the serialized v1 payload.
const successHash = {
  wait: "d2a79e9985775540a2fb3ea9c7cca390ee3e6283809984472ee879f0ea527ed5",
  combat: "9f1f7ab03c1e13db52eeb15a0af0a2738de863dc082009aaab2b4c92e6f8938f"
};
let dom: ReturnType<typeof viewDocument>;
const cleanup: Array<() => void> = [];
beforeEach(() => { vi.useFakeTimers(); dom = viewDocument(); vi.stubGlobal("document", dom); });
afterEach(() => { cleanup.splice(0).forEach(fn => fn()); vi.useRealTimers(); vi.unstubAllGlobals(); });
function options(storage: Storage) {
  return { storage, reducedMotion: true, onStatus: vi.fn(), onScreenChange: vi.fn(), onExit: vi.fn(), confirm: vi.fn(), playClips: vi.fn<HostOptions["playClips"]>(), cancelPresentation: vi.fn() };
}
function mount<T extends TacticsCampaignShape>(host: OriginalTacticsHost<T>) {
  const root = new ViewNode("main"); dom.body.append(root); host.render(root.asElement());
  cleanup.push(() => host.destroyView());
  return root;
}
function button(root: ViewNode, id: string) {
  const found = root.querySelector(`#${id}`); expect(found, id).not.toBeNull(); expect(found!.disabled, id).toBe(false); return found!;
}
function assertNoReceipts<T extends TacticsCampaignShape>(host: OriginalTacticsHost<T>, root: ViewNode) {
  expect(root.querySelector("#original-progression-results")).toBeNull();
  expect(root.querySelector("#original-promotion-receipt")).toBeNull();
  host.openJournal(); expect(root.querySelector("#original-session-log")).toBeNull();
  root.querySelector("#original-journal-dialog")!.close();
}

describe("actual view dispatch to host atomic completion (Node adapter, not browser acceptance)", () => {
  for (const action of ["wait", "combat"] as const) it(`preserves successful ${action} save bytes and save-before-playback ordering`, () => {
    const storage = new Storage(); saveOriginalCampaign(storage, startOriginalEncounter(createOriginalCampaign()));
    const opts = options(storage), host = new OriginalTacticsHost(opts), c = host.controller;
    for (const unit of Object.values(c.state.units)) if (unit.faction === "player") unit.hasActed = unit.id !== "knight";
    c.clickTile({x:2,y:4}); c.clickTile(action === "combat" ? {x:3,y:3} : {x:2,y:4});
    if (action === "combat") { c.chooseWeapon("knight-armorslayer"); c.clickTile({x:4,y:3}); }
    const writes = storage.writes;
    const writesAtPlayback: number[] = [];
    opts.playClips.mockImplementation(() => { writesAtPlayback.push(storage.writes); });
    const root = mount(host); button(root, action === "combat" ? "pov-confirm-attack" : "original-wait").click();
    expect(root.querySelector("#original-error")!.textContent).toBe("");
    expect(storage.writes).toBe(writes + 1); expect(c.state.phase).toBe("enemy");
    expect(writesAtPlayback).toEqual(action === "combat" ? [writes + 1] : []);
    expect(createHash("sha256").update(storage.values.get(ORIGINAL_SAVE_KEY)!).digest("hex")).toBe(successHash[action]);
  });
  for (const action of ["wait", "combat"] as const) it(`does not publish failed last-ready ${action}; same rendered intent recovers once`, () => {
    const storage = new Storage(); saveOriginalCampaign(storage, startOriginalEncounter(createOriginalCampaign()));
    const opts = options(storage), host = new OriginalTacticsHost(opts), c = host.controller;
    for (const unit of Object.values(c.state.units)) if (unit.faction === "player") unit.hasActed = unit.id !== "knight";
    c.clickTile({x:2,y:4}); c.clickTile(action === "combat" ? {x:3,y:3} : {x:2,y:4});
    if (action === "combat") { c.chooseWeapon("knight-armorslayer"); c.clickTile({x:4,y:3}); }
    // Unsupported state exercises the existing guard; this is not saved poison support.
    c.state.units.bandit.statuses = [{type:"poison", turns:2}];
    const root = mount(host), intent = button(root, action === "combat" ? "pov-confirm-attack" : "original-wait");
    const before = JSON.stringify(c.state), campaign = JSON.stringify(host.campaign), bytes = storage.values.get(ORIGINAL_SAVE_KEY), writes = storage.writes;
    intent.click();
    expect(root.querySelector("#original-error")!.textContent).toContain("Status timing has not been validated");
    expect(JSON.stringify(c.state)).toBe(before); expect(JSON.stringify(host.campaign)).toBe(campaign);
    expect(storage.writes).toBe(writes); expect(storage.values.get(ORIGINAL_SAVE_KEY)).toBe(bytes); expect(opts.playClips).not.toHaveBeenCalled();
    assertNoReceipts(host, root);
    c.state.units.bandit.statuses = [];
    intent.click(); expect(storage.writes).toBe(writes + 1); expect(c.state.phase).toBe("enemy");
    expect(createHash("sha256").update(storage.values.get(ORIGINAL_SAVE_KEY)!).digest("hex")).toBe(successHash[action]);
    expect(opts.playClips).toHaveBeenCalledTimes(action === "combat" ? 1 : 0);
    host.openJournal(); expect(root.querySelector("#original-session-log")!.children).toHaveLength(1);
    root.querySelector("#original-journal-dialog")!.close();
    if (action === "combat") opts.playClips.mock.calls[0][1]();
    intent.click(); expect(storage.writes).toBe(writes + 1);
  });

  for (const action of ["wait", "promotion"] as const) it(`keeps valid history-cap ${action} failure out of saves and receipts`, () => {
    const storage = new Storage(); savePromotionTrialsCampaign(storage, startPromotionTrialsEncounter(createPromotionTrialsCampaign()));
    const opts = options(storage), host = new OriginalTacticsHost(opts, promotionTrialsService), c = host.controller;
    c.state.units.ally.hasActed = true;
    c.clickTile({x:1,y:1}); c.clickTile({x:1,y:1});
    if (action === "promotion") { c.mode = "items"; c.beginPromotion("seal"); }
    const root = mount(host), intent = button(root, action === "promotion" ? "original-confirm-promotion" : "original-wait");
    c.state.log = Array.from({length:action === "promotion" ? 4999 : 5000}, (_, i) => `Existing history ${i}`);
    const before = JSON.stringify(c.state), campaign = JSON.stringify(host.campaign), bytes = storage.values.get(PROMOTION_TRIALS_SAVE_KEY), writes = storage.writes;
    intent.click();
    expect(root.querySelector("#original-error")!.textContent).toContain("Invalid original battle history");
    expect(JSON.stringify(c.state)).toBe(before); expect(JSON.stringify(host.campaign)).toBe(campaign);
    expect(storage.writes).toBe(writes); expect(storage.values.get(PROMOTION_TRIALS_SAVE_KEY)).toBe(bytes); expect(opts.playClips).not.toHaveBeenCalled();
    assertNoReceipts(host, root);
    c.state.log.pop(); intent.click();
    expect(storage.writes).toBe(writes + 1); expect(c.state.phase).toBe("enemy"); expect(c.state.log).toHaveLength(5000);
    expect(c.state.progression!.operationSequence).toBe(action === "promotion" ? 1 : 0);
    if (action === "promotion") expect(root.querySelector("#original-promotion-receipt")).not.toBeNull();
    const saved = storage.values.get(PROMOTION_TRIALS_SAVE_KEY); intent.click(); expect(storage.writes).toBe(writes + 1);
    host.destroyView(); host.load(); host.save(); expect(storage.values.get(PROMOTION_TRIALS_SAVE_KEY)).toBe(saved);
  });
});
