import { describe, expect, it, vi } from "vitest";
import { OriginalTacticsHost, originalCampaignService, type HostOptions, type TacticsCampaignService, type TacticsCampaignShape } from "../../src/got-pov/originalHost";
import { companyTrialsService } from "../../src/got-pov/companyTrialsService";
import type { SaveStorage } from "../../src/got-pov/persistence";

class Storage implements SaveStorage {
  values = new Map<string, string>();
  writes = 0;
  failRead = false;
  getItem(key: string) { if (this.failRead) throw Error("unavailable"); return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.writes++; this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
function check<T extends TacticsCampaignShape>(service: TacticsCampaignService<T>) {
  describe(service.label + " sequential stale save guard", () => {
    function setup() {
      const storage = new Storage();
      service.save(storage, service.start(service.create()));
      const options = {storage, reducedMotion: true, onStatus: vi.fn(), onScreenChange: vi.fn(), onExit: vi.fn(), confirm: vi.fn(), playClips: vi.fn(), cancelPresentation: vi.fn()} satisfies HostOptions;
      return {storage, options, a: new OriginalTacticsHost(options, service), b: new OriginalTacticsHost(options, service)};
    }
    function wait(host: OriginalTacticsHost<T>, x: number, y: number) {
      host.controller.clickTile({x: 1,y: 5}); host.controller.clickTile({x,y}); host.controller.execute({type: "wait",unitId: "lord"}); host.save();
    }
    for (const action of ["manual", "wait"] as const) it("preserves B after A's stale " + action + " and recovers with Load", () => {
      const {storage, options, a, b} = setup();
      wait(b,1,4); const newer = storage.getItem(service.saveKey), writes = storage.writes;
      if (action === "wait") wait(a,2,5); else a.save();
      expect(storage.writes).toBe(writes); expect(storage.getItem(service.saveKey)).toBe(newer);
      expect(options.onStatus).toHaveBeenLastCalledWith(expect.stringContaining("save blocked"),expect.stringContaining("Load saved game"));
      a.save(); expect(storage.writes).toBe(writes);
      a.load(); expect(a.battle.units.lord.position).toEqual({x:1,y:4});
      a.save(); expect(storage.getItem(service.saveKey)).toBe(newer);
    });
    for (const replacement of [null, "{invalid"]) it("preserves external deletion/invalid bytes: " + replacement, () => {
      const {storage,a} = setup();
      if (replacement === null) storage.removeItem(service.saveKey); else storage.setItem(service.saveKey,replacement);
      const writes = storage.writes; a.save(); expect(storage.writes).toBe(writes);
      if (replacement === null) { a.load(); a.save(); expect(storage.writes).toBe(writes); }
      expect(storage.getItem(service.saveKey)).toBe(replacement);
    });
    it("blocks a save appearing after a missing initial read", () => {
      const {storage,options,b} = setup(); storage.removeItem(service.saveKey);
      const empty = new OriginalTacticsHost(options,service);
      b.prepareReplacement(() => b.reset())(); const newer = storage.getItem(service.saveKey);
      empty.reset(); expect(storage.getItem(service.saveKey)).toBe(newer);
      expect(options.onStatus).toHaveBeenLastCalledWith(expect.stringContaining("save blocked"),expect.any(String));
    });
    it("requires fresh confirmation if bytes change while replacement dialog is open", () => {
      const {storage,a,b} = setup(), action = vi.fn(() => a.reset());
      const confirm = a.prepareReplacement(action);
      wait(b,1,4); const newer = storage.getItem(service.saveKey);
      confirm(); expect(action).not.toHaveBeenCalled(); expect(storage.getItem(service.saveKey)).toBe(newer);
      a.prepareReplacement(action)(); expect(action).toHaveBeenCalledOnce();
      expect(storage.getItem(service.saveKey)).not.toBe(newer);
      expect(service.load(storage).status).toBe("valid");
    });
    it("keeps invalid recovery deliberate and guards its displayed bytes", () => {
      const {storage,options} = setup(); storage.setItem(service.saveKey,"{invalid");
      const a = new OriginalTacticsHost(options,service);
      const confirm = a.prepareReplacement(() => a.reset());
      storage.setItem(service.saveKey,"{different invalid"); confirm();
      expect(storage.getItem(service.saveKey)).toBe("{different invalid");
      a.prepareReplacement(() => a.reset())(); expect(service.load(storage).status).toBe("valid");
    });
    it("refuses replacement when confirmation-time reread fails", () => {
      const {storage,a} = setup(), action = vi.fn();
      const confirm = a.prepareReplacement(action), writes = storage.writes;
      storage.failRead = true; confirm(); a.save();
      expect(action).not.toHaveBeenCalled(); expect(storage.writes).toBe(writes);
    });
  });
}
check(originalCampaignService); check(companyTrialsService);

describe("compound and invalid-only replacement", () => {
  function setup() {
    const storage = new Storage(), options = {storage, reducedMotion:true,onStatus:vi.fn(),onScreenChange:vi.fn(),onExit:vi.fn(),confirm:vi.fn(),playClips:vi.fn(),cancelPresentation:vi.fn()};
    return {storage,options};
  }
  it("protects another affected key while a compound confirmation is displayed", () => {
    const {storage,options}=setup(), host=new OriginalTacticsHost(options);
    storage.setItem("tutorial","old");
    const action=vi.fn(), confirm=host.prepareReplacement(action,["tutorial"]);
    storage.setItem("tutorial","new"); confirm(); expect(action).not.toHaveBeenCalled();
    expect(storage.getItem(originalCampaignService.saveKey)).toBeNull();
  });
  it("does not authorize a now-valid save as invalid replacement before display", () => {
    const {storage,options}=setup(); storage.setItem(originalCampaignService.saveKey,"{invalid");
    const host=new OriginalTacticsHost(options);
    originalCampaignService.save(storage, originalCampaignService.start(originalCampaignService.create()));
    const raw=storage.getItem(originalCampaignService.saveKey), action=vi.fn();
    host.prepareReplacement(action,[],true)(); expect(action).not.toHaveBeenCalled();
    expect(storage.getItem(originalCampaignService.saveKey)).toBe(raw);
  });
});
