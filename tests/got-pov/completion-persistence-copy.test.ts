import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OriginalTacticsHost, originalCampaignService, type HostOptions, type TacticsCampaignService, type TacticsCampaignShape } from "../../src/got-pov/originalHost";
import { ORIGINAL_SAVE_KEY } from "../../src/got-pov/originalCampaign";
import { companyTrialsService } from "../../src/got-pov/companyTrialsService";
import { COMPANY_TRIALS_SAVE_KEY } from "../../src/got-pov/companyTrialsCampaign";
import { promotionTrialsService } from "../../src/got-pov/promotionTrialsService";
import { PROMOTION_TRIALS_SAVE_KEY } from "../../src/got-pov/promotionTrialsCampaign";
import type { SaveStorage } from "../../src/got-pov/persistence";
import { originalReleasePlans } from "../e2e/originalReleasePlans";
import { companyTrialsPlans } from "../e2e/companyTrialsPlans";
import type { OriginalPlannedOrder, OriginalTrialPlan } from "../helpers/originalTrialPlanner";
import { promotionVictoryRoute } from "../helpers/promotionVictoryRoute";
import { ViewNode, viewDocument } from "../helpers/original-view-dom";

const COMPLETE = "All three trials complete.";
class Storage implements SaveStorage {
  values = new Map<string, string>(); reads = 0; writes = 0;
  unreadableKey = ""; quotaKey = "";
  beforeFinal = ""; finalWriteAttempts = 0;
  getItem(key: string) { this.reads++; if (key === this.unreadableKey) throw new Error("unavailable"); return this.values.get(key) ?? null; }
  setItem(key: string, value: string) {
    this.writes++;
    const campaign = JSON.parse(value);
    if (key === this.quotaKey && campaign.stageIndex === 2 && campaign.screen === "results") {
      this.finalWriteAttempts++; this.beforeFinal = this.values.get(key)!; throw new Error("quota");
    }
    this.values.set(key, value);
  }
  removeItem(key: string) { this.values.delete(key); }
}
let dom: ReturnType<typeof viewDocument>;
const cleanup: Array<() => void> = [];
beforeEach(() => { vi.useFakeTimers(); dom = viewDocument(); vi.stubGlobal("document", dom); });
afterEach(() => { cleanup.splice(0).forEach(fn => fn()); vi.useRealTimers(); vi.unstubAllGlobals(); });
function mount<T extends TacticsCampaignShape>(storage: Storage, service: TacticsCampaignService<T>) {
  const opts = {
    storage, reducedMotion: true, onStatus: vi.fn(), onScreenChange: vi.fn(), onExit: vi.fn(),
    confirm: vi.fn<HostOptions["confirm"]>(), playClips: vi.fn<HostOptions["playClips"]>((_clips, done) => done()), cancelPresentation: vi.fn()
  } satisfies HostOptions;
  const host = new OriginalTacticsHost(opts, service), root = new ViewNode("main"); dom.body.append(root);
  host.render(root.asElement()); cleanup.push(() => host.destroyView());
  return { host, root, opts };
}
function button(root: ViewNode, id: string) {
  const found = root.querySelector(`#${id}`); expect(found, id).not.toBeNull(); expect(found!.disabled, id).toBe(false); return found!;
}
function namedButton(root: ViewNode, name: string) {
  const found = root.querySelectorAll("button").find(node => node.textContent === name); expect(found, name).toBeDefined(); return found!;
}
function tile(root: ViewNode, x: number, y: number) {
  const found = root.querySelector("#pov-board")!.children.find(node => node.dataset.x === String(x) && node.dataset.y === String(y));
  expect(found, `${x},${y}`).toBeDefined(); return found!;
}
async function settle<T extends TacticsCampaignShape>(host: OriginalTacticsHost<T>, root: ViewNode) {
  await vi.runAllTimersAsync();
  expect(root.querySelector("#original-error")?.textContent ?? "").toBe("");
  host.render(root.asElement());
}
async function playOrder<T extends TacticsCampaignShape>(host: OriginalTacticsHost<T>, root: ViewNode, order: OriginalPlannedOrder) {
  expect(host.battle.phase).toBe("player"); expect(host.controller.finished).toBe(false);
  button(root, `original-select-${order.unitId}`).click(); expect(host.controller.mode).toBe("move");
  tile(root, order.to.x, order.to.y).click(); expect(host.controller.mode).toBe("command");
  if (order.action.type === "attack" || order.action.type === "staff") {
    if (order.action.type === "attack") button(root, "original-attack").click();
    button(root, `original-${order.action.type === "attack" ? "weapon" : "staff"}-${order.action.itemId}`).click();
    button(root, `original-target-${order.action.targetId}`).click();
    if (order.action.type === "attack") button(root, "pov-confirm-attack").click();
  } else button(root, `original-${order.action.type}`).click();
  await settle(host, root);
}
async function completeTrials<T extends TacticsCampaignShape>(host: OriginalTacticsHost<T>, root: ViewNode, plans: readonly OriginalTrialPlan[]) {
  for (const plan of plans) {
    expect(host.stage).toBe(plan.stageIndex);
    button(root, "pov-start-original-encounter").click(); host.render(root.asElement());
    for (const order of plan.orders) await playOrder(host, root, order);
    expect(host.screen).toBe("results"); expect(root.querySelector("#pov-original-result")?.textContent).toBe("Victory");
    if (plan.stageIndex < 2) { button(root, "pov-next-encounter").click(); host.render(root.asElement()); }
  }
}
function completed(root: ViewNode) { expect.soft(root.querySelector("#pov-campaign-complete")?.textContent).toBe(COMPLETE); }
function homeContinue<T extends TacticsCampaignShape>(host: OriginalTacticsHost<T>, root: ViewNode, storage: Storage) {
  const state = structuredClone(host.campaign), reads = storage.reads, writes = storage.writes, bytes = new Map(storage.values);
  // The shell's Home/Continue lifecycle, without claiming native navigation.
  host.leave(); root.replaceChildren(); host.announceStatus(); host.render(root.asElement());
  expect(host.campaign).toEqual(state); expect(storage.reads).toBe(reads); expect(storage.writes).toBe(writes); expect(storage.values).toEqual(bytes);
}
function editionTests<T extends TacticsCampaignShape>(service: TacticsCampaignService<T>, key: string, plans: readonly OriginalTrialPlan[]) {
  describe(`${service.label}: actual host completion through legal full-trial inputs (Node DOM)`, () => {
    for (const mode of ["saved", "quota", "invalid", "unavailable"] as const) it(`${mode}: truthful ending, unchanged bytes, Continue and explicit recovery`, async () => {
      const storage = new Storage(), protectedBytes = '{"schemaVersion":999,"future":"preserve exactly"}';
      const otherKey = key === ORIGINAL_SAVE_KEY ? COMPANY_TRIALS_SAVE_KEY : ORIGINAL_SAVE_KEY;
      const otherService = key === ORIGINAL_SAVE_KEY ? companyTrialsService : originalCampaignService;
      storage.values.set(PROMOTION_TRIALS_SAVE_KEY, "untouched practice bytes");
      if (mode === "invalid") storage.values.set(key, protectedBytes);
      if (mode === "unavailable") { service.save(storage, service.create()); storage.unreadableKey = key; }
      if (mode === "quota") storage.quotaKey = key;
      const protectedBefore = storage.values.get(key), initialWrites = storage.writes;
      const { host, root, opts } = mount(storage, service);
      if (mode === "invalid" || mode === "unavailable") {
        expect(host.screen).toBe("recovery"); namedButton(root, "Continue without saving").click(); host.render(root.asElement());
      }
      await completeTrials(host, root, plans);
      const ending = structuredClone(host.campaign), finalStatus = opts.onStatus.mock.lastCall;
      expect(host.hasResume).toBe(true);
      if (mode === "saved") {
        expect(service.load(storage)).toEqual({ status: "valid", state: ending });
        expect(finalStatus).toEqual([`Saved locally · ${service.label}.`]);
      } else if (mode === "quota") {
        expect(storage.finalWriteAttempts).toBe(1);
        expect(storage.values.get(key)).toBe(storage.beforeFinal);
        expect(JSON.parse(storage.beforeFinal)).toMatchObject({ stageIndex: 2, screen: "battle" });
        expect(finalStatus).toEqual(["Progress is only in this session; save failed.", expect.any(String)]);
      } else {
        expect(storage.values.get(key)).toBe(protectedBefore); expect(storage.writes).toBe(initialWrites);
        expect(finalStatus).toEqual([`Playing without saving; the unreadable ${service.label} save is preserved.`]);
      }
      homeContinue(host, root, storage); expect(opts.onStatus.mock.lastCall).toEqual(finalStatus);
      // Selecting and saving the other edition must not replace this ending or its status.
      host.leave(); const currentBytes = storage.values.get(key);
      const other = mount(storage, otherService); other.host.reset(); other.host.announceStatus();
      expect(storage.values.has(otherKey)).toBe(true); expect(storage.values.get(key)).toBe(currentBytes);
      other.host.leave(); host.announceStatus(); host.render(root.asElement());
      expect(opts.onStatus.mock.lastCall).toEqual(finalStatus); expect(host.campaign).toEqual(ending);
      expect(storage.values.get(PROMOTION_TRIALS_SAVE_KEY)).toBe("untouched practice bytes");
      // Collect the presentation failure last, so each red test first proves its storage/lifecycle premise.
      completed(root);
      if (mode === "saved" || mode === "quota") {
        storage.quotaKey = ""; host.save();
        expect(opts.onStatus).toHaveBeenLastCalledWith(`Saved locally · ${service.label}.`);
        expect(service.load(storage)).toEqual({ status: "valid", state: ending });
        const reloaded = mount(storage, service); completed(reloaded.root); expect(reloaded.host.campaign).toEqual(ending);
      } else {
        storage.unreadableKey = ""; const writes = storage.writes;
        host.save(); expect(storage.writes).toBe(writes); expect(storage.values.get(key)).toBe(protectedBefore);
        if (mode === "unavailable") {
          host.load(); host.render(root.asElement()); expect(host.screen).toBe("briefing");
          expect(opts.onStatus).toHaveBeenLastCalledWith(`Loaded ${service.label} campaign.`);
          expect(storage.values.get(key)).toBe(protectedBefore);
        } else {
          host.load(); host.render(root.asElement()); expect(host.screen).toBe("recovery");
          namedButton(root, "Replace invalid save").click();
          expect(storage.values.get(key)).toBe(protectedBefore); // Opening, then cancelling a confirmation writes nothing.
          host.announceStatus(); namedButton(root, "Replace invalid save").click();
          opts.confirm.mock.lastCall![2](); host.render(root.asElement());
          expect(host.screen).toBe("briefing"); expect(storage.values.get(key)).not.toBe(protectedBefore);
        }
      }
    });
  });
}
editionTests(originalCampaignService, ORIGINAL_SAVE_KEY, originalReleasePlans);
editionTests(companyTrialsService, COMPANY_TRIALS_SAVE_KEY, companyTrialsPlans);

for (const caseId of ["wounded", "full"] as const) it(`preserves ${caseId} Promotion Practice completion override`, () => {
  const storage = new Storage(), ending = promotionVictoryRoute(caseId).victory;
  expect(promotionTrialsService.save(storage, ending)).toEqual({ ok: true });
  const bytes = storage.values.get(PROMOTION_TRIALS_SAVE_KEY), writes = storage.writes;
  const { host, root } = mount(storage, promotionTrialsService);
  expect(root.querySelector("#pov-campaign-complete")?.textContent).toBe("Practice complete. No next map or carryover follows.");
  homeContinue(host, root, storage); expect(storage.values.get(PROMOTION_TRIALS_SAVE_KEY)).toBe(bytes); expect(storage.writes).toBe(writes);
});

it("keeps both legacy completion variants persistence-neutral (source guard, not shell execution)", () => {
  const source = readFileSync(new URL("../../src/got-pov/main.ts", import.meta.url), "utf8");
  const completion = source.split('const complete = card(view, "Campaign complete");')[1].split('if (isRelease) button')[0];
  expect(completion).not.toMatch(/is saved|progression is saved|Continue from the main menu returns/);
});
