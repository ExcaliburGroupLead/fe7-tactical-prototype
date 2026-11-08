import { expect, test } from "vitest";
import { BattleController } from "../../src/battleController";
import { performAction } from "../../src/rules/actions";
import { reachableTiles } from "../../src/rules/movement";
import { buildOriginalPrecombatForecast } from "../../src/got-pov/combatForecast";
import { createOriginalCampaign, createOriginalController, nextOriginalEncounter, startOriginalEncounter, updateOriginalBattle, type OriginalCampaign } from "../../src/got-pov/originalCampaign";
import { originalCommands, originalCommandNote, originalUnitDetails } from "../../src/got-pov/originalViewModel";
import { originalReleasePlans } from "../e2e/originalReleasePlans";
import type { ActionResult } from "../../src/rules/actions";

function invoke(control: BattleController, id: string) {
  const command = originalCommands(control).find(candidate => candidate.id === id);
  expect(command, `Missing ${id} in ${control.mode}`).toBeDefined();
  expect(command!.disabled, `Disabled ${id} in ${control.mode}`).not.toBe(true);
  return command!.invoke();
}

/** Covers the actual GoT command-binding module against the original controller
 * used by the grid entry. This is not a browser rendering or ROM replay claim. */
test("GoT view commands and original controller stay identical through all trial movement, combat and AI inputs", () => {
  let campaign = createOriginalCampaign();
  let checkpoints = 0, forecasts = 0, aiSteps = 0, staffUses = 0;
  for (const plan of originalReleasePlans) {
    const active = startOriginalEncounter(campaign);
    const ui = createOriginalController(active);
    const direct = new BattleController(() => structuredClone(active.checkpoint));
    function checkpoint() {
      expect(ui.state).toEqual(direct.state);
      expect(ui.mode).toBe(direct.mode);
      expect(ui.selectedId).toBe(direct.selectedId);
      expect(ui.targetId).toBe(direct.targetId);
      const before = structuredClone(ui.state);
      originalCommands(ui); originalCommandNote(ui);
      for (const unit of Object.values(ui.state.units)) {
        originalUnitDetails(ui.state, unit);
        expect(reachableTiles(ui.state, unit.id)).toEqual(reachableTiles(direct.state, unit.id));
      }
      if (ui.selectedId) for (const kind of ["trade", "rescue", "take"] as const) expect(ui.alliedTargets(kind)).toEqual(direct.alliedTargets(kind));
      expect(ui.state).toEqual(before);
      // Independently normalize the original controller via the original cancel
      // action, rather than using the snapshot helper as its own expected value.
      const canonicalSave = structuredClone(direct.state);
      const activation = canonicalSave.activation;
      if (activation && (!activation.committed || activation.canto)) performAction(canonicalSave, { type: "cancel", unitId: activation.unitId });
      expect(updateOriginalBattle(active, ui.state).battle).toEqual(canonicalSave);
      expect(ui.state).toEqual(before);
      checkpoints++;
    }
    function compare(input: () => ActionResult | ActionResult[] | void, expected: () => ActionResult | ActionResult[] | void) {
      expect(input()).toEqual(expected()); checkpoint();
    }
    function enemyPhase() {
      for (let guard = 0; ui.state.phase !== "player" && !ui.finished; guard++) {
        if (guard > 20) throw new Error("Unfinished canonical AI phase");
        compare(() => ui.enemyStep(), () => direct.enemyStep()); aiSteps++;
      }
    }
    for (const order of plan.orders) {
      enemyPhase();
      compare(() => invoke(ui, `select-${order.unitId}`), () => direct.clickTile(direct.state.units[order.unitId].position));
      compare(() => ui.clickTile(order.to), () => direct.clickTile(order.to));
      const action = order.action;
      if (action.type === "attack" || action.type === "staff") {
        if (action.type === "attack") compare(() => invoke(ui, "attack"), () => { direct.mode = "weapons"; });
        compare(() => invoke(ui, `${action.type === "attack" ? "weapon" : "staff"}-${action.itemId}`), () => direct.chooseWeapon(action.itemId));
        compare(() => invoke(ui, `target-${action.targetId}`), () => direct.clickTile(direct.state.units[action.targetId].position));
        if (action.type === "attack") {
          const state = structuredClone(ui.state);
          const panel = buildOriginalPrecombatForecast(ui.previewState(), order.unitId, action.targetId);
          const forecast = direct.forecast()!;
          expect(panel.attacker.damage).toBe(forecast.attacker.damage);
          expect(panel.attacker.hit).toBe(forecast.attacker.hit);
          expect(panel.attacker.crit).toBe(forecast.attacker.crit);
          expect(panel.attacker.attackCount).toBe(forecast.attacker.attackCount);
          expect(panel.defender.damage).toBe(forecast.defender.damage);
          expect(panel.defender.hit).toBe(forecast.defender.canCounter ? forecast.defender.hit : null);
          expect(panel.defender.attackCount).toBe(forecast.defender.attackCount);
          expect(ui.state).toEqual(state); forecasts++;
          compare(() => ui.confirmCombat(), () => direct.confirmCombat());
        } else staffUses++;
      } else {
        const kind = action.type;
        compare(() => invoke(ui, kind), () => direct.execute({ type: kind, unitId: order.unitId }));
      }
    }
    enemyPhase();
    expect(ui.finished).toBe(true);
    const saved: OriginalCampaign = updateOriginalBattle(active, ui.state);
    expect(saved.screen).toBe("results");
    expect(createOriginalController(saved).state).toEqual(direct.state);
    campaign = plan.stageIndex < 2 ? nextOriginalEncounter(saved) : saved;
  }
  expect(checkpoints).toBeGreaterThan(150);
  expect(forecasts).toBeGreaterThan(15);
  expect(aiSteps).toBeGreaterThan(10);
  expect(staffUses).toBeGreaterThan(0);
}, 60_000);
