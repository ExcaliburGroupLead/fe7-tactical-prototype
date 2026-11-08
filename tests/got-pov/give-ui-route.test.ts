import { expect, it } from "vitest";
import { createOriginalCampaign, createOriginalController, startOriginalEncounter, updateOriginalBattle } from "../../src/got-pov/originalCampaign";
import { originalCommands } from "../../src/got-pov/originalViewModel";
import type { BattleController } from "../../src/battleController";

function command(control: BattleController, id: string) {
  const selected = originalCommands(control).find(entry => entry.id === id);
  expect(selected, `Visible canonical command: ${id} in mode ${control.mode}`).toBeDefined();
  expect(selected!.disabled).not.toBe(true);
  return selected!.invoke();
}

for (const endedReceiver of [false, true]) it(`Give browser route selects a Canto destination before both Wait commands (receiver ended=${endedReceiver})`, () => {
  let campaign = startOriginalEncounter(createOriginalCampaign());
  let control = createOriginalController(campaign);
  control.clickTile({x:3,y:6}); control.clickTile({x:2,y:5});
  command(control,"rescue"); command(control,"rescue-archer"); command(control,"confirm-rescue");
  expect(control.mode).toBe("canto");
  // The previous browser fixture waited for a nonexistent #original-wait here.
  expect(originalCommands(control).map(entry => entry.id)).not.toContain("wait");
  control.clickTile({x:2,y:5}); expect(control.mode).toBe("canto-command"); command(control,"wait");
  control.endPhase();
  for (let safety=0; control.state.phase!=="player" && !control.finished; safety++) {
    if(safety>30) throw Error("Enemy phase did not finish");
    control.enemyStep();
  }
  expect(control.state.turn).toBe(2); expect(control.mode).toBe("idle");
  if(endedReceiver) { control.clickTile({x:2,y:4}); control.clickTile({x:2,y:4}); command(control,"wait"); }
  control.clickTile({x:2,y:5}); control.clickTile({x:3,y:4});
  command(control,"give"); command(control,"give-knight"); command(control,"confirm-give");
  expect(control.state.units.knight.hasActed).toBe(endedReceiver);
  expect(control.state.units.knight.rescuedUnitId).toBe("archer");
  campaign=updateOriginalBattle(campaign,control.state); control=createOriginalController(campaign);
  expect(control.mode).toBe("command"); command(control,"back"); expect(control.mode).toBe("canto");
  const anchor=structuredClone(control.state);
  control.clickTile({x:3,y:5}); expect(control.mode).toBe("canto-command"); command(control,"back");
  expect(control.mode).toBe("canto"); expect(control.state).toEqual(anchor);
  // Back returns to destination selection, not directly to its action menu.
  expect(originalCommands(control).map(entry => entry.id)).not.toContain("wait");
  control.clickTile({x:3,y:4}); expect(control.mode).toBe("canto-command"); command(control,"wait");
  expect(control.mode).toBe("idle"); expect(control.state.units.cavalier.hasActed).toBe(true);
  expect(() => updateOriginalBattle(campaign,control.state)).not.toThrow();
});
