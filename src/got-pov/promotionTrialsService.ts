import {
  PROMOTION_TRIALS_SAVE_KEY, createPromotionTrialsCampaign, createPromotionTrialsController, loadPromotionTrialsCampaign,
  retryPromotionTrialsEncounter, savePromotionTrialsCampaign, startPromotionTrialsEncounter,
  updatePromotionTrialsBattle, type PromotionTrialsCampaign
} from "./promotionTrialsCampaign";
import type { TacticsCampaignService } from "./originalHost";

export const promotionTrialsService: TacticsCampaignService<PromotionTrialsCampaign> = {
  saveKey: PROMOTION_TRIALS_SAVE_KEY, progression: true, label: "Promotion Practice", create: createPromotionTrialsCampaign,
  controller: createPromotionTrialsController, load: loadPromotionTrialsCampaign, save: savePromotionTrialsCampaign,
  update: updatePromotionTrialsBattle, start: startPromotionTrialsEncounter, retry: retryPromotionTrialsEncounter,
  presentation: {
    editionId: "promotion-trials-v1", stageCount: 1, allowBattleRetry: true,
    name: campaign => `Promotion Practice · ${campaign.caseId === "full" ? "Full HP case (starts 23/23)" : "Wounded case (starts 18/23)"}`,
    description: "One independent neutral practice case. Authored map, class balance, growth and CON/MOV bases; prototype RNG. This is not a named GoT cast assignment or the three-map Company Trials campaign.",
    profileNote: "Promotion Practice · authored neutral fixture · prototype RNG",
    briefing: [
      "Select Rider at B2, then the same tile. Choose Items → Use Promotion Seal. Review the fixed Veteran Rider result, then Back or Confirm promotion.",
      "Promotion consumes one seal, resets level/EXP to 1/0 and ends the action without Canto. Current HP stays unchanged even though maximum HP rises. Defeat the Training Opponent and protect Rider to finish the encounter.",
      "Wounded and Full HP are independent starting cases. Starting either case explicitly replaces only the Promotion Practice save. Continue loads the actual saved case; no progression carries between them. Replay restores this case’s exact starting checkpoint."
    ],
    startLabel: "Start promotion practice",
    replacementDescription: "Replace only the unreadable Promotion Practice save with a new Wounded (18/23 HP) practice case? Other edition saves stay unchanged.",
    completedText: "Practice complete. No next map or carryover follows.",
    retryDescription: "Restore this case’s exact starting HP, class, level/EXP, ranks, inventory, uses and RNG? This explicitly undoes this practice run, including any committed promotion. Other editions stay unchanged."
  }
};
