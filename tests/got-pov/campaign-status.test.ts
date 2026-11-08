import { describe, expect, it, vi } from "vitest";
import { OriginalTacticsHost, originalCampaignService, type HostOptions, type TacticsCampaignService, type TacticsCampaignShape } from "../../src/got-pov/originalHost";
import { companyTrialsService } from "../../src/got-pov/companyTrialsService";
import { COMPANY_TRIALS_SAVE_KEY } from "../../src/got-pov/companyTrialsCampaign";
import { ORIGINAL_SAVE_KEY } from "../../src/got-pov/originalCampaign";
import type { SaveStorage } from "../../src/got-pov/persistence";

class Storage implements SaveStorage {
  values = new Map<string, string>();
  reads = 0;
  writes = 0;
  failRead = false;
  failWrite = false;
  getItem(key: string) { this.reads++; if (this.failRead) throw new Error("unavailable"); return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.writes++; if (this.failWrite) throw new Error("quota"); this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
function options(storage = new Storage()) {
  const onStatus = vi.fn();
  return { storage, onStatus, reducedMotion: true, onScreenChange: vi.fn(), onExit: vi.fn(), confirm: vi.fn(), playClips: vi.fn(), cancelPresentation: vi.fn() } satisfies HostOptions;
}
function commitAttack<T extends TacticsCampaignShape>(host: OriginalTacticsHost<T>) {
  const control = host.controller;
  control.clickTile({ x: 2, y: 4 }); control.clickTile({ x: 3, y: 3 });
  control.chooseWeapon("knight-armorslayer"); control.clickTile({ x: 4, y: 3 });
  expect(control.confirmCombat()?.kind).toBe("combat");
}
function statusTests<T extends TacticsCampaignShape>(service: TacticsCampaignService<T>, key: string) {
  describe(`${service.label} selected-edition status`, () => {
    it("keeps inactive construction silent and reports a new edition without storage writes", () => {
      const opts = options(), host = new OriginalTacticsHost(opts, service);
      expect(opts.onStatus).not.toHaveBeenCalled();
      const before = structuredClone(host.battle), reads = opts.storage.reads;
      host.announceStatus(); host.announceStatus();
      expect(opts.onStatus).toHaveBeenLastCalledWith(`No committed ${service.label} action has been saved yet.`);
      expect(opts.storage.reads).toBe(reads); expect(opts.storage.writes).toBe(0);
      expect(host.battle).toEqual(before);
      host.reset();
      expect(opts.onStatus).toHaveBeenLastCalledWith(`Saved locally · ${service.label}.`);
      const raw = opts.storage.values.get(key), writes = opts.storage.writes;
      host.announceStatus(); expect(opts.storage.values.get(key)).toBe(raw); expect(opts.storage.writes).toBe(writes);
    });

    it("announces restored committed state without rereading, writing or replaying it", () => {
      const opts = options();
      service.save(opts.storage, service.start(service.create()));
      const host = new OriginalTacticsHost(opts, service);
      commitAttack(host); host.save();
      const restored = new OriginalTacticsHost(opts, service), battle = structuredClone(restored.battle);
      const raw = opts.storage.values.get(key), reads = opts.storage.reads, writes = opts.storage.writes;
      opts.onStatus.mockClear();
      for (let i = 0; i < 3; i++) { restored.leave(); restored.announceStatus(); }
      expect(opts.onStatus).toHaveBeenLastCalledWith(`Loaded ${service.label} campaign.`);
      expect(restored.battle).toEqual(battle);
      expect(opts.storage.reads).toBe(reads); expect(opts.storage.writes).toBe(writes); expect(opts.storage.values.get(key)).toBe(raw);
    });

    it("retains failed-save/session-only status and live committed state across Continue", () => {
      const opts = options(); service.save(opts.storage, service.start(service.create()));
      const host = new OriginalTacticsHost(opts, service), stored = opts.storage.values.get(key);
      commitAttack(host); const committed = structuredClone(host.battle);
      opts.storage.failWrite = true; host.save();
      const reads = opts.storage.reads, writes = opts.storage.writes, failure = opts.onStatus.mock.lastCall;
      expect(failure?.[0]).toContain("only in this session; save failed");
      host.leave(); host.announceStatus();
      expect(opts.onStatus.mock.lastCall).toEqual(failure); expect(host.battle).toEqual(committed);
      expect(opts.storage.reads).toBe(reads); expect(opts.storage.writes).toBe(writes); expect(opts.storage.values.get(key)).toBe(stored);
      opts.storage.failWrite = false; host.save(); host.announceStatus();
      expect(opts.onStatus).toHaveBeenLastCalledWith(`Saved locally · ${service.label}.`);
    });

    it("preserves unreadable bytes and recovery status until explicit replacement", () => {
      const opts = options(); opts.storage.values.set(key, '{"schemaVersion":999,"preserve":"raw bytes"}');
      const host = new OriginalTacticsHost(opts, service), raw = opts.storage.values.get(key), reads = opts.storage.reads;
      expect(host.screen).toBe("recovery"); host.announceStatus();
      expect(opts.onStatus).toHaveBeenLastCalledWith(expect.stringContaining(service.label), expect.any(String));
      host.save(); host.leave(); host.announceStatus();
      expect(opts.onStatus).toHaveBeenLastCalledWith(expect.stringContaining("Playing without saving"));
      expect(opts.storage.values.get(key)).toBe(raw); expect(opts.storage.writes).toBe(0); expect(opts.storage.reads).toBe(reads);
      host.reset(); host.announceStatus();
      expect(opts.onStatus).toHaveBeenLastCalledWith(`Saved locally · ${service.label}.`);
      expect(opts.storage.values.get(key)).not.toBe(raw); expect(host.screen).toBe("briefing");
    });

    it("retains unavailable-read warnings without probing storage again until explicit Load", () => {
      const opts = options(); service.save(opts.storage, service.start(service.create()));
      const raw = opts.storage.values.get(key); opts.storage.failRead = true;
      const host = new OriginalTacticsHost(opts, service), reads = opts.storage.reads, writes = opts.storage.writes;
      host.announceStatus(); host.announceStatus();
      expect(opts.onStatus).toHaveBeenLastCalledWith(expect.stringContaining("could not be read"), expect.any(String));
      expect(opts.storage.reads).toBe(reads); expect(opts.storage.writes).toBe(writes); expect(opts.storage.values.get(key)).toBe(raw);
      opts.storage.failRead = false; host.load(); host.announceStatus();
      expect(opts.onStatus).toHaveBeenLastCalledWith(`Loaded ${service.label} campaign.`); expect(host.screen).toBe("battle");
    });

    it("does not imply a saved run exists after a missing explicit Load", () => {
      const opts = options(); service.save(opts.storage, service.start(service.create()));
      const host = new OriginalTacticsHost(opts, service), battle = structuredClone(host.battle);
      opts.storage.values.delete(key); host.load(); host.announceStatus();
      expect(opts.onStatus).toHaveBeenLastCalledWith(`No ${service.label} save found; the current run is unchanged.`);
      expect(host.battle).toEqual(battle); expect(opts.storage.values.has(key)).toBe(false);
    });
  });
}
statusTests(originalCampaignService, ORIGINAL_SAVE_KEY);
statusTests(companyTrialsService, COMPANY_TRIALS_SAVE_KEY);

it("switches selected-edition status without borrowing another edition's save/error message", () => {
  const opts = options();
  originalCampaignService.save(opts.storage, originalCampaignService.create());
  opts.storage.values.set(COMPANY_TRIALS_SAVE_KEY, "unreadable progression bytes");
  const fixed = new OriginalTacticsHost(opts), progression = new OriginalTacticsHost(opts, companyTrialsService);
  expect(opts.onStatus).not.toHaveBeenCalled();
  const bytes = [...opts.storage.values], reads = opts.storage.reads, writes = opts.storage.writes;
  progression.announceStatus(); expect(opts.onStatus).toHaveBeenLastCalledWith(expect.stringContaining("Company Trials progression"), expect.any(String));
  fixed.announceStatus(); expect(opts.onStatus).toHaveBeenLastCalledWith("Loaded original mechanics campaign.");
  progression.announceStatus(); expect(opts.onStatus).toHaveBeenLastCalledWith(expect.stringContaining("could not be read"), expect.any(String));
  expect([...opts.storage.values]).toEqual(bytes); expect(opts.storage.reads).toBe(reads); expect(opts.storage.writes).toBe(writes);
});
