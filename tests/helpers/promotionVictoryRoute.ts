import {
  createPromotionTrialsCampaign, createPromotionTrialsController, startPromotionTrialsEncounter,
  updatePromotionTrialsBattle, type PromotionTrialsCampaign
} from '../../src/got-pov/promotionTrialsCampaign';
import { originalCommands } from '../../src/got-pov/originalViewModel';
import type { PromotionTrialCaseId } from '../../src/content/promotionTrials';

/** An independent canonical expectation, used only in the test process.
 * It never supplies or injects browser/controller/save state. */
export function promotionVictoryRoute(caseId: PromotionTrialCaseId) {
  let campaign = startPromotionTrialsEncounter(createPromotionTrialsCampaign(caseId));
  const control = createPromotionTrialsController(campaign);
  const save = () => { campaign = updatePromotionTrialsBattle(campaign, control.state); return structuredClone(campaign); };
  const drainEnemy = () => {
    for (let steps = 0; control.state.phase !== 'player' && !control.finished; steps++) {
      if (steps >= 8) throw new Error('Promotion practice enemy phase failed to complete');
      control.enemyStep();
    }
  };
  control.clickTile({x: 2, y: 1}); control.clickTile({x: 2, y: 1});
  control.execute({type: 'wait', unitId: 'ally'});
  const lastReady = save();
  control.clickTile({x: 1, y: 1}); control.clickTile({x: 1, y: 1});
  originalCommands(control).find(command => command.id === 'inventory')!.invoke();
  control.beginPromotion('seal'); control.confirmPromotion();
  const promoted = save();
  drainEnemy(); const returned = save();
  const rounds: Array<{afterAttack: PromotionTrialsCampaign; afterEnemy?: PromotionTrialsCampaign}> = [];
  for (let attacks = 0; !control.finished; attacks++) {
    if (attacks >= 8) throw new Error('Authored promotion route did not reach victory');
    control.clickTile(control.state.units.candidate.position); control.clickTile({x: 4, y: 3});
    control.chooseWeapon('sword'); control.clickTile({x: 4, y: 4}); control.confirmCombat();
    const afterAttack = save();
    if (control.finished) rounds.push({afterAttack});
    else {
      control.endPhase(); drainEnemy();
      rounds.push({afterAttack, afterEnemy: save()});
    }
  }
  return {lastReady, promoted, returned, rounds, victory: structuredClone(campaign)};
}
