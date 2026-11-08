import { describe, expect, it, vi } from "vitest";
import { OriginalTacticsHost } from "../../src/got-pov/originalHost";
import { promotionTrialsService } from "../../src/got-pov/promotionTrialsService";
import { createPromotionTrialsCampaign, PROMOTION_TRIALS_SAVE_KEY, savePromotionTrialsCampaign, startPromotionTrialsEncounter } from "../../src/got-pov/promotionTrialsCampaign";
import type { SaveStorage } from "../../src/got-pov/persistence";

class Storage implements SaveStorage {
  values = new Map<string,string>(); writes = 0; failRead = false; failWrite = false;
  getItem(key: string) { if(this.failRead) throw Error("read denied"); return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.writes++; if(this.failWrite) throw Error("quota"); this.values.set(key,value); }
  removeItem(key: string) { this.values.delete(key); }
}
function setup(full = false) {
  const storage = new Storage(); const initial = startPromotionTrialsEncounter(createPromotionTrialsCampaign(full ? "full" : "wounded"));
  savePromotionTrialsCampaign(storage,initial);
  const options = {storage, reducedMotion: true, onStatus: vi.fn(), onScreenChange: vi.fn(), onExit: vi.fn(), confirm: vi.fn(), playClips: vi.fn(), cancelPresentation: vi.fn()};
  return {storage,options,initial,host: new OriginalTacticsHost(options,promotionTrialsService)};
}
function preview(host: ReturnType<typeof setup>["host"]) {
  const control = host.controller; control.clickTile({x:1,y:1}); control.clickTile({x:1,y:1}); control.mode = "items"; control.beginPromotion("seal");
}

describe("independent promotion case host lifecycle", () => {
  it("keeps completion copy independent of the persistence outcome", () => {
    expect(promotionTrialsService.presentation!.completedText).not.toMatch(/saved|stored/i);
    expect(promotionTrialsService.presentation!.completedText).toContain("No next map or carryover");
  });
  for(const full of [false,true]) {
    it(`saves preview without promotion or serialized UI and resumes actual case ${full}`, () => {
      const {host,storage,initial}=setup(full); preview(host); const live=JSON.stringify(host.battle);
      host.save(); expect(JSON.stringify(host.battle)).toBe(live);
      expect(host.campaign.battle).toEqual(initial.battle); expect(host.controller.mode).toBe("promotion-confirm");
      const saved=storage.values.get(PROMOTION_TRIALS_SAVE_KEY); host.leave(); host.load();
      expect(host.controller.mode).toBe("idle"); expect(host.campaign.caseId).toBe(full?"full":"wounded");
      expect(host.battle).toEqual(initial.battle); expect(storage.values.get(PROMOTION_TRIALS_SAVE_KEY)).toBe(saved);
      expect(host.stageCount).toBe(1); expect(host.name).toContain(full?"Full HP":"Wounded"); expect(promotionTrialsService.next).toBeUndefined();
    });
    it(`does not replay commit on save/Home/load/status/receipt interruption ${full}`, () => {
      const {host,storage,options}=setup(full); preview(host); host.controller.confirmPromotion(); host.save();
      const committed=JSON.stringify(host.battle), raw=storage.values.get(PROMOTION_TRIALS_SAVE_KEY);
      for(let count=0;count<3;count++) {host.leave();host.load();host.save();host.announceStatus();expect(JSON.stringify(host.battle)).toBe(committed);expect(storage.values.get(PROMOTION_TRIALS_SAVE_KEY)).toBe(raw);}
      expect(options.playClips).not.toHaveBeenCalled(); expect(host.controller.mode).toBe("idle");
      expect(host.battle.units.candidate.stats.hp).toBe(full?23:18); expect(host.battle.progression!.operationSequence).toBe(1);
      expect(()=>host.controller.confirmPromotion()).toThrow();
    });
  }
  it("checkpoint replay waits for confirmation then restores same independent case", () => {
    const {host,options,initial}=setup(true); preview(host); host.controller.confirmPromotion();host.save();
    const committed=JSON.stringify(host.battle);host.retry();expect(JSON.stringify(host.battle)).toBe(committed);
    expect(options.confirm).toHaveBeenCalledWith("Replay from checkpoint?",expect.stringContaining("exact starting HP"),expect.any(Function));
    options.confirm.mock.calls[0][2](); expect(host.battle).toEqual(initial.battle);expect(host.campaign.caseId).toBe("full");expect(host.controller.mode).toBe("idle");
  });
  it("protects unknown/future and all historical bytes through session actions until explicit reset", () => {
    const {storage,options}=setup(); storage.values.set(PROMOTION_TRIALS_SAVE_KEY,'{"schemaVersion":99,"future":true}');
    for(const key of ["got-company-trials:progression:v2","got-original:save:v1","got-pov:release:v1"]) storage.values.set(key,`untouched ${key}`);
    const before=new Map(storage.values), host=new OriginalTacticsHost(options,promotionTrialsService);expect(host.screen).toBe("recovery");
    host.save();host.leave();host.save();expect(storage.values).toEqual(before);
    host.reset(createPromotionTrialsCampaign("full"));expect(host.campaign.caseId).toBe("full");expect(host.screen).toBe("briefing");
    for(const [key,value] of before) if(key!==PROMOTION_TRIALS_SAVE_KEY) expect(storage.values.get(key)).toBe(value);
  });
  it("unavailable reads prevent writes, while quota failure retains one committed session result", () => {
    const {storage,options}=setup();storage.failRead=true;const blocked=new OriginalTacticsHost(options,promotionTrialsService);const writes=storage.writes;
    blocked.save();expect(storage.writes).toBe(writes);storage.failRead=false;blocked.load();
    preview(blocked);blocked.controller.confirmPromotion();const committed=JSON.stringify(blocked.battle);storage.failWrite=true;blocked.save();
    expect(options.onStatus).toHaveBeenLastCalledWith(expect.stringContaining("save failed"),expect.any(String));
    blocked.leave();expect(JSON.stringify(blocked.battle)).toBe(committed);storage.failWrite=false;blocked.save();blocked.load();expect(JSON.stringify(blocked.battle)).toBe(committed);
  });
});
