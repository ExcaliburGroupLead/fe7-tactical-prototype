import { describe, expect, it, vi } from "vitest";
import { OriginalTacticsHost } from "../../src/got-pov/originalHost";
import { createOriginalCampaign, createOriginalController, ORIGINAL_SAVE_KEY, saveOriginalCampaign, startOriginalEncounter } from "../../src/got-pov/originalCampaign";
import type { SaveStorage } from "../../src/got-pov/persistence";

class Storage implements SaveStorage {
  values = new Map<string, string>();
  failRead = false;
  failWrite = false;
  writes = 0;
  getItem(key: string) { if (this.failRead) throw new Error("read denied"); return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.writes++; if (this.failWrite) throw new Error("quota exceeded"); this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
function setup() {
  const storage = new Storage(), active = startOriginalEncounter(createOriginalCampaign());
  expect(saveOriginalCampaign(storage, active)).toEqual({ ok: true });
  const status = vi.fn();
  const options = { storage, reducedMotion: true, onStatus: status, onScreenChange: vi.fn(), onExit: vi.fn(),
    confirm: vi.fn(), playClips: vi.fn(), cancelPresentation: vi.fn() };
  return { storage, active, status, options };
}
function attack(host: OriginalTacticsHost) {
  const control = host.controller;
  control.clickTile({ x: 2, y: 4 }); control.clickTile({ x: 3, y: 3 });
  control.chooseWeapon("knight-armorslayer"); control.clickTile({ x: 4, y: 3 });
  return control.confirmCombat();
}

describe("canonical host persistence and interruption lifecycle", () => {
  it("blocks writes after unavailable initial reads even if the storage backend still accepts writes", () => {
    const { storage, options, status } = setup();
    const raw = storage.values.get(ORIGINAL_SAVE_KEY), writes = storage.writes;
    storage.failRead = true;
    const host = new OriginalTacticsHost(options);
    expect(host.screen).toBe("recovery"); expect(host.hasResume).toBe(false);
    host.save();
    expect(storage.values.get(ORIGINAL_SAVE_KEY)).toBe(raw);
    expect(storage.writes).toBe(writes);
    expect(status).toHaveBeenLastCalledWith(expect.stringContaining("without saving"));
    storage.failRead = false; host.load();
    expect(host.screen).toBe("battle"); expect(host.hasResume).toBe(true);
    host.save(); expect(storage.writes).toBe(writes + 1);
  });

  it("preserves live state and stored bytes when a later load becomes unavailable", () => {
    const { storage, options } = setup(), host = new OriginalTacticsHost(options);
    const result = attack(host), live = structuredClone(host.battle), previous = storage.values.get(ORIGINAL_SAVE_KEY);
    expect(result?.kind).toBe("combat"); storage.failRead = true;
    host.load(); expect(host.screen).toBe("recovery"); expect(host.battle).toEqual(live);
    const writes = storage.writes; host.save();
    expect(storage.writes).toBe(writes); expect(storage.values.get(ORIGINAL_SAVE_KEY)).toBe(previous);
    expect(host.battle).toEqual(live);
  });

  it("does not discard or re-resolve a committed action when saving fails and later recovers", () => {
    const { storage, options, status } = setup(), host = new OriginalTacticsHost(options);
    attack(host); const committed = structuredClone(host.battle), raw = storage.values.get(ORIGINAL_SAVE_KEY);
    storage.failWrite = true; host.save();
    expect(host.battle).toEqual(committed); expect(storage.values.get(ORIGINAL_SAVE_KEY)).toBe(raw);
    expect(status).toHaveBeenLastCalledWith(expect.stringContaining("save failed"), expect.any(String));
    storage.failWrite = false; host.save();
    const saved = storage.values.get(ORIGINAL_SAVE_KEY);
    host.leave(); host.load(); host.save();
    expect(host.battle).toEqual(committed); expect(storage.values.get(ORIGINAL_SAVE_KEY)).toBe(saved);
  });

  it("Home during an unconfirmed forecast rolls back only the movement preview", () => {
    const { options, active } = setup(), host = new OriginalTacticsHost(options);
    const control = host.controller;
    control.clickTile({ x: 2, y: 4 }); control.clickTile({ x: 3, y: 3 });
    control.chooseWeapon("knight-armorslayer"); control.clickTile({ x: 4, y: 3 });
    expect(control.mode).toBe("forecast");
    host.leave();
    expect(host.controller.mode).toBe("idle");
    expect(host.battle).toEqual(active.battle);
    expect(control.state.units.knight.position).toEqual({ x: 3, y: 3 });
  });

  it("Home after combat preserves exact committed RNG, uses, HP and log across repeated resumes", () => {
    const { options, active } = setup(), host = new OriginalTacticsHost(options);
    const direct = createOriginalController(active);
    direct.clickTile({ x: 2, y: 4 }); direct.clickTile({ x: 3, y: 3 });
    direct.chooseWeapon("knight-armorslayer"); direct.clickTile({ x: 4, y: 3 });
    expect(attack(host)).toEqual(direct.confirmCombat());
    for (let i = 0; i < 3; i++) { host.save(); host.leave(); host.load(); expect(host.battle).toEqual(direct.state); }
  });

  it("preserves invalid and old-edition bytes until explicit replacement", () => {
    const { storage, options } = setup();
    storage.values.set(ORIGINAL_SAVE_KEY, "{ invalid");
    storage.values.set("got-pov:release:v1", "legacy raw bytes");
    const host = new OriginalTacticsHost(options); host.save();
    expect(storage.values.get(ORIGINAL_SAVE_KEY)).toBe("{ invalid");
    host.reset();
    expect(host.screen).toBe("briefing");
    expect(storage.values.get(ORIGINAL_SAVE_KEY)).not.toBe("{ invalid");
    expect(storage.values.get("got-pov:release:v1")).toBe("legacy raw bytes");
  });
});
