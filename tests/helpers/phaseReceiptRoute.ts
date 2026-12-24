import { createOriginalCampaign, createOriginalController, startOriginalEncounter, updateOriginalBattle } from "../../src/got-pov/originalCampaign";
import { committedPhaseDisplay } from "../../src/got-pov/phasePresentation";
import type { PhaseReceiptV1 } from "../../src/rules/phaseReceipt";
import { originalReleasePlans } from "../e2e/originalReleasePlans";

/** Expected observations stay in the test process. The native test supplies
 * only these existing legal inputs, never state, RNG or receipt injection. */
export function originalPhaseRoute(kind: "end" | "healing") {
  const initial = startOriginalEncounter(createOriginalCampaign()), c = createOriginalController(initial);
  const phaseReceipts: PhaseReceiptV1[] = [];
  const phaseDisplays: ReturnType<typeof committedPhaseDisplay>[] = [];
  const capture = (receipts: PhaseReceiptV1[]) => {
    phaseReceipts.push(...receipts); phaseDisplays.push(...receipts.map(receipt => committedPhaseDisplay(c.state, receipt)));
  };
  const drain = () => {
    for (let safety = 0; c.state.phase !== "player" && !c.finished; safety++) {
      if (safety > 20) throw Error("AI phase did not settle");
      capture(c.enemyStepDetailed().phaseReceipts);
    }
  };
  const steps = [];
  if (kind === "end") { capture(c.endPhaseDetailed().phaseReceipts); drain(); }
  else for (const order of originalReleasePlans[0].orders.slice(0,10)) {
    const from = {...c.state.units[order.unitId].position};
    capture(c.clickTileDetailed(from).phaseReceipts); capture(c.clickTileDetailed(order.to).phaseReceipts);
    if (order.action.type === "attack" || order.action.type === "staff") {
      c.chooseWeapon(order.action.itemId);
      capture(c.clickTileDetailed(c.state.units[order.action.targetId].position).phaseReceipts);
      if (order.action.type === "attack") capture(c.confirmCombatDetailed().phaseReceipts);
    } else capture(c.executeDetailed({type:order.action.type,unitId:order.unitId}).phaseReceipts);
    drain();
    steps.push({order,from,after:updateOriginalBattle(initial,c.state)});
  }
  return {initial,steps,returned:updateOriginalBattle(initial,c.state),phaseReceipts,phaseDisplays};
}
