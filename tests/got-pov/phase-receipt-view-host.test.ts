import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BattleController, type ControllerCompletion } from "../../src/battleController";
import type { ActionResult } from "../../src/rules/actions";
import { createPlayableScenario } from "../../src/content/playableScenario";
import { OriginalTacticsHost, type HostOptions } from "../../src/got-pov/originalHost";
import { createOriginalCampaign, ORIGINAL_SAVE_KEY, saveOriginalCampaign, startOriginalEncounter } from "../../src/got-pov/originalCampaign";
import { createPromotionTrialsCampaign, savePromotionTrialsCampaign, startPromotionTrialsEncounter } from "../../src/got-pov/promotionTrialsCampaign";
import { promotionTrialsService } from "../../src/got-pov/promotionTrialsService";
import { mountOriginalBattle, type OriginalBattleViewOptions } from "../../src/got-pov/originalControllerView";
import { PHASE_DISPLAY_LIMIT } from "../../src/got-pov/phasePresentation";
import type { SaveStorage } from "../../src/got-pov/persistence";
import { ViewNode, viewDocument } from "../helpers/original-view-dom";

class Storage implements SaveStorage {
  values = new Map<string, string>(); writes = 0; fail = false;
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.writes++; if (this.fail) throw Error("quota"); this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
}
let dom: ReturnType<typeof viewDocument>;
const cleanup: Array<() => void> = [];
beforeEach(() => { vi.useFakeTimers(); dom = viewDocument(); vi.stubGlobal("document", dom); });
afterEach(() => { cleanup.splice(0).forEach(fn => fn()); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const contents = (node: ViewNode): string => [node.textContent, ...node.children.map(contents)].join("\n");
function button(root: ViewNode, id: string) {
  const found = root.querySelector(`#${id}`); expect(found, id).not.toBeNull(); expect(found!.disabled, id).toBe(false); return found!;
}
function setup() {
  const storage = new Storage(); saveOriginalCampaign(storage, startOriginalEncounter(createOriginalCampaign()));
  const options = {storage, reducedMotion:true, onStatus:vi.fn(), onScreenChange:vi.fn(), onExit:vi.fn(), confirm:vi.fn(), playClips:vi.fn<HostOptions["playClips"]>(), cancelPresentation:vi.fn()};
  const host = new OriginalTacticsHost(options), root = new ViewNode("main"); dom.body.append(root);
  cleanup.push(() => host.destroyView());
  return {storage, options, host, c:host.controller, root, mount:() => host.render(root.asElement())};
}
function lastReady(c: BattleController, id: string) {
  for (const unit of Object.values(c.state.units)) if (unit.faction === "player") unit.hasActed = unit.id !== id;
}
function journal(host: OriginalTacticsHost, root: ViewNode) { host.openJournal(); return root.querySelector("#original-phase-log"); }
function closeJournal(root: ViewNode) { root.querySelector("#original-journal-dialog")!.close(); }
function saved(storage: Storage) { return JSON.parse(storage.values.get(ORIGINAL_SAVE_KEY)!).battle; }
function select(c: BattleController, id: string) { c.clickTile(c.state.units[id].position); c.clickTile(c.state.units[id].position); }

describe("phase receipt actual view/host lifecycle (Node adapter, not native browser acceptance)", () => {
  it("cancels End Turn silently, then saves exactly once before recording phase facts", () => {
    const {storage, options, host, c, root, mount} = setup();
    c.state.units.boss.stats.hp = 26; c.state.units.armor.hasActed = true;
    mount(); const writes = storage.writes, before = JSON.stringify(c.state);
    button(root, "original-end-turn").click(); button(root, "original-cancel-end-turn").click();
    expect(storage.writes).toBe(writes); expect(JSON.stringify(c.state)).toBe(before); expect(journal(host, root)).toBeNull(); closeJournal(root);
    options.onStatus.mockImplementation(() => {
      expect(storage.writes).toBe(writes + 1); expect(saved(storage).units.boss.stats.hp).toBe(28);
      expect(root.querySelector("#original-phase-summary")!.textContent).toBe("");
    });
    button(root, "original-end-turn").click(); const intent = button(root, "original-confirm-end-turn"); intent.click();
    expect(storage.writes).toBe(writes + 1); expect(c.state.phase).toBe("enemy");
    expect(root.querySelector("#original-phase-summary")!.textContent).toBe("Enemy Phase · Turn 1 · 1 action flags refreshed · +2 HP");
    const log = journal(host, root)!; expect(log.children).toHaveLength(1);
    expect(contents(log)).toContain("Garron: Fort +2 HP (26 → 28/28).");
    const captured = contents(log), state = JSON.stringify(c.state), bytes = storage.values.get(ORIGINAL_SAVE_KEY);
    for (let count = 0; count < 3; count++) { host.render(root.asElement()); expect(contents(journal(host, root)!)).toBe(captured); }
    closeJournal(root); intent.click(); // Retained stale confirmation cannot advance enemy phase.
    expect(storage.writes).toBe(writes + 1); expect(JSON.stringify(c.state)).toBe(state); expect(storage.values.get(ORIGINAL_SAVE_KEY)).toBe(bytes);
    expect(c.state.log.filter(line => line === "Turn 1: enemy phase.")).toHaveLength(1);
  });

  for (const action of ["wait", "combat"] as const) it(`${action} last-ready completion saves and captures once; callbacks and refresh cannot replay`, () => {
    const {storage, options, host, c, root, mount} = setup(); lastReady(c, "knight");
    c.clickTile({x:2,y:4}); c.clickTile(action === "combat" ? {x:3,y:3} : {x:2,y:4});
    if (action === "combat") { c.chooseWeapon("knight-armorslayer"); c.clickTile({x:4,y:3}); }
    mount(); const writes = storage.writes;
    options.playClips.mockImplementation(() => {
      expect(storage.writes).toBe(writes + 1); expect(saved(storage).phase).toBe("enemy");
    });
    const intent = button(root, action === "combat" ? "pov-confirm-attack" : "original-wait"); intent.click();
    expect(storage.writes).toBe(writes + 1); expect(journal(host, root)!.children).toHaveLength(1); closeJournal(root);
    if (action === "combat") {
      expect(root.querySelector("#original-phase-summary")!.asElement().hidden).toBe(true);
      const done = options.playClips.mock.calls[0][1]; done(); done();
      expect(options.onScreenChange).toHaveBeenCalledTimes(1);
    }
    const state = JSON.stringify(c.state); host.render(root.asElement()); intent.click();
    expect(storage.writes).toBe(writes + 1); expect(JSON.stringify(c.state)).toBe(state);
    expect(journal(host, root)!.children).toHaveLength(1); closeJournal(root);
    expect(root.querySelector("#original-phase-summary")!.asElement().hidden).toBe(false);
  });

  it("captures the separate empty-AI completion once, after the last AI action, with player refresh/heal facts", () => {
    const {storage, host, c, root, mount} = setup(); c.state.phase = "enemy";
    for (const unit of Object.values(c.state.units)) unit.hasActed = true;
    c.state.units.boss.position = {x:6,y:1};
    c.state.units.knight.position = {x:6,y:0}; c.state.units.knight.stats.hp = 18;
    // Only the distant armor still has an AI action; it cannot reach an ally.
    c.state.units.armor.hasActed = false; c.state.units.armor.position = {x:0,y:0};
    mount(); const writes = storage.writes;
    vi.advanceTimersByTime(200); expect(c.state.phase).toBe("enemy"); expect(storage.writes).toBe(writes + 1);
    expect(root.querySelector("#original-phase-summary")!.textContent).toBe("");
    vi.advanceTimersByTime(200); expect(c.state.phase).toBe("player"); expect(c.state.turn).toBe(2);
    expect(storage.writes).toBe(writes + 2); expect(c.state.units.knight.stats.hp).toBe(22);
    const log = journal(host, root)!; expect(log.children).toHaveLength(1);
    expect(contents(log)).toContain("Mara: Fort +4 HP (18 → 22/24)."); expect(contents(log)).toContain("Skipped: NPC.");
    closeJournal(root); const state = JSON.stringify(c.state); vi.advanceTimersByTime(2000);
    expect(JSON.stringify(c.state)).toBe(state); expect(storage.writes).toBe(writes + 2);
  });

  for (const kind of ["trade", "take", "give"] as const) it(`nested ${kind} confirmation retains commands; only committed Back captures the phase`, () => {
    const {storage, host, c, root, mount} = setup();
    const positions = {lord:[0,0], knight:[1,1], cavalier:[1,0], cleric:[0,1], archer:[1,3], bandit:[2,1], armor:[3,0], boss:[6,4]};
    for (const [id,[x,y]] of Object.entries(positions)) c.state.units[id].position = {x,y};
    if (kind !== "trade") {
      const carrier = kind === "take" ? "cavalier" : "knight";
      c.state.units[carrier].rescuedUnitId = "cleric"; c.state.units.cleric.carriedBy = carrier;
      c.state.units.cleric.position = {...c.state.units[carrier].position};
    }
    lastReady(c, "knight"); select(c, "knight"); c.beginSupport(kind); c.clickTile(c.state.units.cavalier.position);
    if (kind === "trade") { c.chooseTradeSlot(3); c.chooseTradeSlot(1); }
    mount(); const writes = storage.writes, before = JSON.stringify(c.state);
    button(root,"pov-back").click(); expect(storage.writes).toBe(writes); expect(JSON.stringify(c.state)).toBe(before);
    // Return to exactly the same pending confirmation through the canonical UI.
    button(root, kind === "trade" ? "original-trade-slot-1" : `original-${kind}-cavalier`).click();
    button(root, `original-confirm-${kind}`).click(); expect(c.mode).toBe("command"); expect(storage.writes).toBe(writes + 1);
    expect(journal(host, root)).toBeNull(); closeJournal(root);
    const back = button(root,"pov-back"); back.click(); expect(c.state.phase).toBe("enemy"); expect(storage.writes).toBe(writes + 2);
    expect(journal(host, root)!.children).toHaveLength(1); closeJournal(root);
    back.click(); expect(storage.writes).toBe(writes + 2);
  });

  for (const tileInput of [false,true]) it(`staff completion carries receipts through ${tileInput ? "board" : "command"} target input`, () => {
    const {storage, host, c, root, mount} = setup(); lastReady(c,"cleric");
    c.clickTile({x:1,y:6}); c.clickTile({x:1,y:4}); c.chooseWeapon("cleric-heal"); mount();
    const writes = storage.writes;
    if (tileInput) {
      const board = root.querySelector("#pov-board")!;
      const tile = board.children.find(node => node.dataset.x === "2" && node.dataset.y === "4")!; tile.click();
    } else button(root,"original-target-knight").click();
    expect(storage.writes).toBe(writes + 1); expect(c.state.phase).toBe("enemy");
    expect(c.state.itemInstances["cleric-heal"].uses).toBe(29); expect(journal(host,root)!.children).toHaveLength(1);
  });

  it("failed automatic completion publishes no save/phase display; the same intent recovers once", () => {
    const {storage, host, c, root, mount} = setup(); lastReady(c,"knight"); select(c,"knight");
    c.state.units.bandit.statuses = [{type:"poison",turns:2}]; mount();
    const writes = storage.writes, before = JSON.stringify(c.state), intent = button(root,"original-wait"); intent.click();
    expect(root.querySelector("#original-error")!.textContent).toContain("Status timing has not been validated");
    expect(storage.writes).toBe(writes); expect(JSON.stringify(c.state)).toBe(before);
    expect(root.querySelector("#original-phase-summary")!.textContent).toBe(""); expect(journal(host,root)).toBeNull(); closeJournal(root);
    c.state.units.bandit.statuses = []; intent.click();
    expect(storage.writes).toBe(writes + 1); expect(journal(host,root)!.children).toHaveLength(1);
  });

  for (const path of ["explicit","AI"] as const) it(`${path} phase failure saves and records nothing; recovery emits once`, () => {
    const {storage,host,c,root,mount} = setup();
    if (path === "AI") {
      c.state.phase = "enemy"; for (const unit of Object.values(c.state.units)) if (unit.faction === "enemy") unit.hasActed = true;
    }
    const blocked = path === "AI" ? "knight" : "bandit";
    c.state.units[blocked].statuses = [{type:"poison",turns:2}]; mount(); const writes = storage.writes, before = JSON.stringify(c.state);
    const invoke = () => {
      if (path === "AI") vi.advanceTimersByTime(200);
      else { button(root,"original-end-turn").click(); button(root,"original-confirm-end-turn").click(); }
    };
    invoke(); expect(storage.writes).toBe(writes); expect(JSON.stringify(c.state)).toBe(before);
    expect(root.querySelector("#original-error")!.textContent).toContain("Status timing has not been validated");
    expect(journal(host,root)).toBeNull(); closeJournal(root); c.state.units[blocked].statuses = [];
    invoke(); expect(storage.writes).toBe(writes + 1); expect(journal(host,root)!.children).toHaveLength(1);
  });

  it("promotion preview/Back stays silent, while last-ready Confirm returns one saved phase display", () => {
    const storage = new Storage(); savePromotionTrialsCampaign(storage,startPromotionTrialsEncounter(createPromotionTrialsCampaign()));
    const options = {storage,reducedMotion:true,onStatus:vi.fn(),onScreenChange:vi.fn(),onExit:vi.fn(),confirm:vi.fn(),playClips:vi.fn(),cancelPresentation:vi.fn()};
    const host = new OriginalTacticsHost(options,promotionTrialsService), c = host.controller, root = new ViewNode("main"); dom.body.append(root);
    cleanup.push(() => host.destroyView()); c.state.units.ally.hasActed = true; select(c,"candidate"); c.mode = "items";
    host.render(root.asElement()); const writes = storage.writes;
    button(root,"original-item-seal").click(); host.render(root.asElement());
    expect(storage.writes).toBe(writes); expect(root.querySelector("#original-phase-summary")!.textContent).toBe("");
    button(root,"pov-back").click(); expect(storage.writes).toBe(writes); button(root,"original-item-seal").click();
    const intent = button(root,"original-confirm-promotion"); intent.click();
    expect(c.state.phase).toBe("enemy"); expect(storage.writes).toBe(writes + 1); expect(c.state.progression!.operationSequence).toBe(1);
    expect(root.querySelector("#original-promotion-receipt")).not.toBeNull(); host.openJournal();
    expect(root.querySelector("#original-phase-log")!.children).toHaveLength(1); closeJournal(root);
    intent.click(); expect(storage.writes).toBe(writes + 1); expect(c.state.itemInstances.seal.uses).toBe(0);
  });

  it("Canto movement/Back preserves its anchor; only last-ready Wait emits the phase", () => {
    const {storage,host,c,root,mount} = setup(); lastReady(c,"cavalier");
    c.clickTile({x:3,y:6}); c.clickTile({x:2,y:5}); c.beginSupport("rescue"); c.clickTile({x:1,y:5});
    mount(); const writes = storage.writes;
    button(root,"original-confirm-rescue").click(); expect(c.mode).toBe("canto"); expect(storage.writes).toBe(writes + 1);
    expect(journal(host,root)).toBeNull(); closeJournal(root);
    const clickTile = (x:number,y:number) => root.querySelector("#pov-board")!.children.find(node => node.dataset.x === String(x) && node.dataset.y === String(y))!.click();
    clickTile(3,5); button(root,"pov-back").click(); expect(c.state.units.cavalier.position).toEqual({x:2,y:5});
    expect(journal(host,root)).toBeNull(); closeJournal(root);
    clickTile(2,5); const beforeWait = storage.writes; button(root,"original-wait").click();
    expect(c.state.phase).toBe("enemy"); expect(storage.writes).toBe(beforeWait + 1); expect(journal(host,root)!.children).toHaveLength(1);
    expect(c.state.units.lord.carriedBy).toBe("cavalier");
  });

  it("disposal cancels pending AI, ignores old playback callbacks, and reload does not restore phase displays", () => {
    const {storage, options, host, c, root, mount} = setup(); lastReady(c,"knight");
    c.clickTile({x:2,y:4}); c.clickTile({x:3,y:3}); c.chooseWeapon("knight-armorslayer"); c.clickTile({x:4,y:3}); mount();
    button(root,"pov-confirm-attack").click(); const writes = storage.writes, state = JSON.stringify(c.state), done = options.playClips.mock.calls[0][1];
    host.destroyView(); done(); done(); vi.advanceTimersByTime(10000);
    expect(storage.writes).toBe(writes); expect(JSON.stringify(c.state)).toBe(state); expect(options.onScreenChange).not.toHaveBeenCalled();
    host.load(); mount(); expect(root.querySelector("#original-phase-summary")!.textContent).toBe("");
    expect(journal(host,root)).toBeNull(); closeJournal(root); host.destroyView(); vi.advanceTimersByTime(10000); expect(storage.writes).toBe(writes);
    expect(storage.values.get(ORIGINAL_SAVE_KEY)).not.toMatch(/phaseReceipts|phaseHistory|original-phase/);
  });

  it("quota failure preserves the existing save but displays the committed session phase without retrying it", () => {
    const {storage, options, host, c, root, mount} = setup(); mount(); const bytes = storage.values.get(ORIGINAL_SAVE_KEY), writes = storage.writes;
    storage.fail = true; button(root,"original-end-turn").click(); button(root,"original-confirm-end-turn").click();
    expect(c.state.phase).toBe("enemy"); expect(storage.writes).toBe(writes + 1); expect(storage.values.get(ORIGINAL_SAVE_KEY)).toBe(bytes);
    expect(options.onStatus).toHaveBeenLastCalledWith("Progress is only in this session; save failed.", expect.any(String));
    expect(journal(host,root)!.children).toHaveLength(1); host.render(root.asElement()); expect(storage.writes).toBe(writes + 1);
  });
});

describe("return-only view handoff and bounded display capture", () => {
  it("hands the host separate receipts after commit, then captures strings once after saving", () => {
    const c = new BattleController(createPlayableScenario), root = new ViewNode("main"); dom.body.append(root);
    let envelope: ControllerCompletion<ActionResult | void> | undefined;
    const original = c.endPhaseDetailed.bind(c); vi.spyOn(c,"endPhaseDetailed").mockImplementation(() => envelope = original());
    let committed = "", records = 0;
    const onCommit: OriginalBattleViewOptions["onCommit"] = (state, metadata) => {
      committed = JSON.stringify(state);
      expect(root.querySelector("#original-phase-summary")!.textContent).toBe("");
      expect(metadata!.phaseReceipts).toEqual(envelope!.phaseReceipts);
      metadata!.phaseReceipts![0].entering.turn = 900; metadata!.phaseReceipts![0].effects.length = 0;
    };
    const view = mountOriginalBattle(root.asElement(), {controller:c, reducedMotion:true, onCommit, onExit() {}, renderForecast() {}, onActionRecorded() {expect(committed).toBe(JSON.stringify(c.state)); records++;}});
    cleanup.push(() => view.destroy()); button(root,"original-end-turn").click(); button(root,"original-confirm-end-turn").click();
    expect(root.querySelector("#original-phase-summary")!.textContent).toContain("Turn 1"); expect(records).toBe(1);
    envelope!.phaseReceipts[0].entering.turn = 777; envelope!.phaseReceipts[0].effects.length = 0;
    view.refresh(); view.openJournal(); expect(contents(root.querySelector("#original-phase-log")!)).not.toMatch(/900|777/);
    expect(JSON.stringify(c.state)).toBe(committed);
  });

  it("retains only the last bounded phase displays and cannot re-emit on refresh or destroy/remount", () => {
    const c = new BattleController(createPlayableScenario), root = new ViewNode("main"); dom.body.append(root);
    const onCommit = vi.fn();
    const options = {controller:c, reducedMotion:true, onCommit, onExit() {}, renderForecast() {}};
    let view = mountOriginalBattle(root.asElement(),options); cleanup.push(() => view.destroy());
    for (let count = 0; count < PHASE_DISPLAY_LIMIT + 3; count++) {
      // In-process fixture skips AI actions, not phase mechanics or receipt construction.
      c.state.phase = "player"; c.state.turn = count + 1; view.refresh();
      button(root,"original-end-turn").click(); button(root,"original-confirm-end-turn").click();
    }
    view.openJournal(); const history = root.querySelector("#original-phase-log")!; expect(history.children).toHaveLength(PHASE_DISPLAY_LIMIT);
    expect(contents(history.children.at(-1)!)).toContain("Turn 4"); expect(contents(history.children[0])).toContain("Turn 23");
    const calls = onCommit.mock.calls.length; view.refresh(); view.destroy();
    view = mountOriginalBattle(root.asElement(),options); view.openJournal();
    expect(root.querySelector("#original-phase-log")).toBeNull(); expect(onCommit).toHaveBeenCalledTimes(calls);
  });
});
