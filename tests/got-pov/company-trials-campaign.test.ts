import { writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { createCompanyTrialsContext } from "../../src/content/companyTrials";
import { createCompanyTrialsCampaign, createCompanyTrialsController, loadCompanyTrialsCampaign, nextCompanyTrialsEncounter, parseCompanyTrialsCampaign, retryCompanyTrialsEncounter, saveCompanyTrialsCampaign, serializeCompanyTrialsCampaign, startCompanyTrialsEncounter, updateCompanyTrialsBattle, validateCompanyTrialsCampaign, COMPANY_TRIALS_SAVE_KEY } from "../../src/got-pov/companyTrialsCampaign";
import { OriginalTacticsHost } from "../../src/got-pov/originalHost";
import { companyTrialsService } from "../../src/got-pov/companyTrialsService";
import { committedProgressionMessages, progressionSummary } from "../../src/got-pov/progressionPresentation";
import { ORIGINAL_SAVE_KEY, createOriginalCampaign } from "../../src/got-pov/originalCampaign";
import type { SaveStorage } from "../../src/got-pov/persistence";
import { companyTrialsPlans } from "../e2e/companyTrialsPlans";
import { deriveOriginalTrial, executeOriginalOrder } from "../helpers/originalTrialPlanner";

function storage() {
  const values = new Map<string, string>();
  const api: SaveStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: key => { values.delete(key); } };
  return { values, api };
}
function setup() {
  const saved = storage(), status = vi.fn();
  const options = { storage: saved.api, reducedMotion: true, onStatus: status, onScreenChange: vi.fn(), onExit: vi.fn(), confirm: vi.fn(), playClips: vi.fn(), cancelPresentation: vi.fn() };
  return { ...saved, options, status };
}
function attack(control: ReturnType<typeof createCompanyTrialsController>) {
  control.clickTile({ x: 2, y: 4 }); control.clickTile({ x: 3, y: 3 });
  control.chooseWeapon("knight-armorslayer"); control.clickTile({ x: 4, y: 3 });
  return control.confirmCombat();
}
describe("separate Company Trials v2 save boundary", () => {
  it("serializes explicit runtime-v2 envelopes and never reads or rewrites fixed/legacy bytes", () => {
    const { values, api } = storage();
    values.set(ORIGINAL_SAVE_KEY, JSON.stringify(createOriginalCampaign())); values.set("got-pov:release:v1", "legacy exact bytes");
    const before = [...values]; expect(loadCompanyTrialsCampaign(api)).toEqual({ status: "missing" });
    const campaign = createCompanyTrialsCampaign(); expect(saveCompanyTrialsCampaign(api, campaign)).toEqual({ ok: true });
    for (const [key, raw] of before) expect(values.get(key)).toBe(raw);
    const disk = JSON.parse(values.get(COMPANY_TRIALS_SAVE_KEY)!);
    expect(disk.battle.kind).toBe("shared-progression-runtime"); expect(disk.battle.schemaVersion).toBe(2);
    expect(parseCompanyTrialsCampaign(JSON.stringify(disk))).toEqual(campaign);
  });
  it.each([
    ["schema", (raw: any) => { raw.schemaVersion = 3; }],
    ["game identity", (raw: any) => { raw.gameId = "got-original"; }],
    ["stage", (raw: any) => { raw.stageIndex = 1; }],
    ["profile", (raw: any) => { raw.battle.battle.progression.profile.version++; }],
    ["content", (raw: any) => { raw.battle.battle.progression.profile.contentVersion++; }],
    ["missing metadata", (raw: any) => { delete raw.battle.battle.progression; }],
    ["unknown field", (raw: any) => { raw.future = true; }],
    ["false result", (raw: any) => { raw.screen = "results"; }],
    ["battle checkpoint", (raw: any) => { raw.checkpoint.battle.turn = 2; }],
    ["checkpoint level", (raw: any) => { raw.checkpoint.battle.progression.units.knight.level = 2; }],
    ["checkpoint RNG", (raw: any) => { raw.checkpoint.battle.rngState++; }],
    ["missing envelope", (raw: any) => { raw.battle = raw.battle.battle; }]
  ])("preserves unsupported %s bytes", (_, mutate) => {
    const { api, values } = storage();
    const disk = JSON.parse(serializeCompanyTrialsCampaign(createCompanyTrialsCampaign())); mutate(disk);
    const raw = JSON.stringify(disk); values.set(COMPANY_TRIALS_SAVE_KEY, raw);
    expect(loadCompanyTrialsCampaign(api).status).toBe("invalid"); expect(values.get(COMPANY_TRIALS_SAVE_KEY)).toBe(raw);
  });
  it("normalizes tentative movement/forecast without advancing rewards or RNG", () => {
    const campaign = startCompanyTrialsEncounter(createCompanyTrialsCampaign());
    const control = createCompanyTrialsController(campaign), before = structuredClone(control.state);
    control.clickTile({ x: 2, y: 4 }); control.clickTile({ x: 3, y: 3 });
    control.chooseWeapon("knight-armorslayer"); control.clickTile({ x: 4, y: 3 });
    const live = structuredClone(control.state);
    const saved = updateCompanyTrialsBattle(campaign, control.state);
    expect(saved.battle).toEqual(before); expect(control.state).toEqual(live);
    expect(createCompanyTrialsController(saved).state).toEqual(before);
  });
  it("commits one reward result and repeated save/load/disposal never reapplies it", () => {
    const { options, values } = setup(), host = new OriginalTacticsHost(options, companyTrialsService);
    host.campaign = startCompanyTrialsEncounter(host.campaign); host.controller = createCompanyTrialsController(host.campaign);
    const result = attack(host.controller)!; const live = structuredClone(host.battle);
    expect(result.progressionEvents?.length).toBeGreaterThan(0);
    expect(() => host.controller.confirmCombat()).toThrow("No forecast to confirm");
    expect(host.battle).toEqual(live);
    expect(committedProgressionMessages(live, [result]).some(line => line.includes("EXP"))).toBe(true);
    for (let count = 0; count < 3; count++) { host.save(); host.leave(); host.load(); expect(host.battle).toEqual(live); }
    const raw = values.get(COMPANY_TRIALS_SAVE_KEY); host.save(); expect(values.get(COMPANY_TRIALS_SAVE_KEY)).toBe(raw);
    expect(progressionSummary(live, "knight")).toMatch(/Level 1 · EXP \d+\/100/);
  });
  it("renders only committed level/growth/rank receipts without mutating the result or state", () => {
    const campaign = startCompanyTrialsEncounter(createCompanyTrialsCampaign());
    campaign.battle.progression!.units.cavalier.experience = 99;
    campaign.battle.progression!.units.cavalier.weaponExperience.sword = 30;
    const control = createCompanyTrialsController(campaign);
    control.clickTile({ x: 3, y: 6 }); control.clickTile({ x: 4, y: 4 });
    control.chooseWeapon("cavalier-iron-sword"); control.clickTile({ x: 4, y: 3 });
    const preview = structuredClone(control.state);
    expect(committedProgressionMessages(preview, [])).toEqual([]);
    const result = control.confirmCombat(), before = structuredClone({ state: control.state, result });
    const lines = committedProgressionMessages(control.state, [result]).join("\n");
    expect(lines).toContain("Level 1 → 2"); expect(lines).toContain("rank E → D");
    expect(lines).toMatch(/HP|POW|SKL|SPD|DEF|RES|LCK|No stat gains/);
    expect({ state: control.state, result }).toEqual(before);
  });
  it("preserves committed Rescue/Canto on reload while dropping only the pending destination", () => {
    const campaign = startCompanyTrialsEncounter(createCompanyTrialsCampaign()), control = createCompanyTrialsController(campaign);
    control.clickTile({ x: 3, y: 6 }); control.clickTile({ x: 2, y: 5 });
    control.beginSupport("rescue"); control.clickTile({ x: 1, y: 5 }); control.confirmSupport();
    expect(control.mode).toBe("canto"); const committed = structuredClone(control.state);
    control.clickTile({ x: 3, y: 5 });
    const restored = createCompanyTrialsController(updateCompanyTrialsBattle(campaign, control.state));
    expect(restored.state).toEqual(committed); expect(restored.mode).toBe("canto"); expect(restored.selectedId).toBe("cavalier");
  });
  it("blocks all writes on corrupt/unavailable loads until explicit replacement", () => {
    const { options, api, values } = setup(); const raw = "{ unknown v2";
    values.set(COMPANY_TRIALS_SAVE_KEY, raw); values.set(ORIGINAL_SAVE_KEY, "fixed exact bytes");
    const host = new OriginalTacticsHost(options, companyTrialsService); host.save(); expect(host.screen).toBe("recovery");
    expect(values.get(COMPANY_TRIALS_SAVE_KEY)).toBe(raw);
    const get = api.getItem; api.getItem = () => { throw Error("denied"); }; host.load(); host.save();
    expect(values.get(COMPANY_TRIALS_SAVE_KEY)).toBe(raw); api.getItem = get;
    host.reset(); expect(host.screen).toBe("briefing"); expect(values.get(COMPANY_TRIALS_SAVE_KEY)).not.toBe(raw);
    expect(values.get(ORIGINAL_SAVE_KEY)).toBe("fixed exact bytes");
  });
  it("keeps committed play when quota fails and later saves exactly that state", () => {
    const { options, api } = setup(), host = new OriginalTacticsHost(options, companyTrialsService);
    host.campaign = startCompanyTrialsEncounter(host.campaign); host.controller = createCompanyTrialsController(host.campaign);
    attack(host.controller); const live = structuredClone(host.battle), set = api.setItem;
    api.setItem = () => { throw Error("quota"); }; host.save(); expect(host.battle).toEqual(live);
    api.setItem = set; host.save(); host.load(); expect(host.battle).toEqual(live);
  });
  it("rejects advancing unfinished or final trials and keeps old campaign detached", () => {
    const campaign = createCompanyTrialsCampaign(), before = structuredClone(campaign);
    expect(() => nextCompanyTrialsEncounter(campaign)).toThrow(); expect(campaign).toEqual(before);
    const bad = structuredClone(campaign); delete bad.battle.progression;
    expect(() => validateCompanyTrialsCampaign(bad)).toThrow();
  });
});

it("all three actual-controller routes carry progression and durability through save/load and checkpoint retry", () => {
  let campaign = createCompanyTrialsCampaign(); const plans = [];
  for (let stage = 0; stage < 3; stage++) {
    const start = structuredClone(campaign);
    const run = deriveOriginalTrial(campaign.battle, createCompanyTrialsContext(stage));
    expect(run.outcome, JSON.stringify(run.state.log)).toEqual({ victory: "defeat-boss" });
    campaign = updateCompanyTrialsBattle(startCompanyTrialsEncounter(campaign), run.state);
    expect(parseCompanyTrialsCampaign(serializeCompanyTrialsCampaign(campaign))).toEqual(campaign);
    expect(retryCompanyTrialsEncounter(campaign).battle).toEqual(start.battle);
    plans.push({ stageIndex: stage, orders: run.orders });
    if (stage < 2) {
      const next = nextCompanyTrialsEncounter(campaign);
      for (const unit of Object.values(campaign.battle.units).filter(unit => unit.faction === "player")) {
        expect(next.battle.progression!.units[unit.id]).toEqual(campaign.battle.progression!.units[unit.id]);
        expect(next.battle.units[unit.id].inventory).toEqual(unit.inventory);
        for (const item of unit.inventory) expect(next.battle.itemInstances[item]).toEqual(campaign.battle.itemInstances[item]);
        expect(next.battle.units[unit.id].stats).toEqual({ ...unit.stats, hp: unit.stats.maxHp });
      }
      expect(next.battle.rngState).toBe(campaign.battle.rngState);
      expect(next.battle.progression!.operationSequence).toBe(campaign.battle.progression!.operationSequence);
      campaign = parseCompanyTrialsCampaign(serializeCompanyTrialsCampaign(next));
    }
  }
  expect(Object.values(campaign.battle.progression!.units).some(unit => unit.level > 1)).toBe(true);
  expect(() => nextCompanyTrialsEncounter(campaign)).toThrow();
  if (process.env.GOT_CAPTURE_PROGRESSION_PLANS) writeFileSync(process.env.GOT_CAPTURE_PROGRESSION_PLANS, `import type { OriginalTrialPlan } from "../helpers/originalTrialPlanner";\n// Legal controller inputs from the shipped seed, without state injection or seed selection.\nexport const companyTrialsPlans: readonly OriginalTrialPlan[] = ${JSON.stringify(plans, null, 2)};\n`);
}, 60_000);


it("browser's exact progression inputs replay deterministically after every restored command and retry", () => {
  let campaign = createCompanyTrialsCampaign();
  for (const plan of companyTrialsPlans) {
    const run = (source: typeof campaign) => {
      let current = source.screen === "briefing" ? startCompanyTrialsEncounter(source) : source;
      let control = createCompanyTrialsController(current);
      const commit = () => {
        current = updateCompanyTrialsBattle(current, control.state);
        current = parseCompanyTrialsCampaign(serializeCompanyTrialsCampaign(current));
        control = createCompanyTrialsController(current);
      };
      const enemies = () => {
        for (let safety = 0; control.state.phase !== "player" && !control.finished; safety++) {
          if (safety > 30) throw Error("Enemy phase did not finish");
          control.enemyStep(); commit();
        }
      };
      for (const order of plan.orders) { enemies(); executeOriginalOrder(control, order); commit(); }
      enemies(); expect(current.screen).toBe("results");
      return current;
    };
    const finished = run(campaign);
    expect(run(retryCompanyTrialsEncounter(finished))).toEqual(finished);
    campaign = plan.stageIndex < 2 ? nextCompanyTrialsEncounter(finished) : finished;
  }
}, 60_000);
