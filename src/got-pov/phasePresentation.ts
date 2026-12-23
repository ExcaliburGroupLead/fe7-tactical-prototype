import type { PhaseReceiptV1 } from "../rules/phaseReceipt";
import type { GameState, Phase } from "../rules/types";

export interface CommittedPhaseDisplay {
  summary: string;
  details: string[];
}
export const PHASE_DISPLAY_LIMIT = 20;
export const PHASE_DETAIL_LIMIT = 100;
const phaseName = (phase: Phase) => phase === "player" ? "Player" : phase === "enemy" ? "Enemy" : "NPC";

/** Capture strings once after the host saves. Receipts describe the current
 * prototype, not newly validated FE7 timing. Never derive healing from live HP,
 * retain unit/receipt references, or apply these display facts to battle state. */
export function committedPhaseDisplay(state: GameState, receipt: PhaseReceiptV1): CommittedPhaseDisplay {
  const phase = `${phaseName(receipt.entering.phase)} Phase · Turn ${receipt.entering.turn}`;
  const refreshes = receipt.effects.filter(effect => effect.kind === "refresh" && effect.hasActedBefore);
  const healing = receipt.effects.reduce((sum, effect) => sum + (effect.kind === "terrain-heal" ? effect.effectiveHealing : 0), 0);
  const details = [`From ${phaseName(receipt.exiting.phase)} Phase · Turn ${receipt.exiting.turn}.`];
  if (receipt.skippedPhases.length) details.push(`Skipped: ${receipt.skippedPhases.map(phaseName).join(", ")}.`);
  for (const effect of receipt.effects) {
    const name = receipt.units[effect.unitId]?.after.name ?? state.units[effect.unitId]?.name ?? effect.unitId;
    if (effect.kind === "refresh") {
      details.push(`${name}: action flag ${effect.hasActedBefore ? "refreshed" : "already ready"}.`);
    } else if (effect.healPercent > 0) {
      // Include clamped/full-HP no-ops on healing terrain, omit plain-tile +0 noise.
      const terrain = state.terrain[effect.terrainId]?.name ?? effect.terrainId;
      details.push(`${name}: ${terrain} +${effect.effectiveHealing} HP (${effect.hpBefore} → ${effect.hpAfter}/${effect.maxHp}).`);
    }
  }
  if (receipt.outcomeAfter.victory) details.push(`Victory: ${receipt.outcomeAfter.victory}.`);
  if (receipt.outcomeAfter.defeat) details.push(`Defeat: ${receipt.outcomeAfter.defeat}.`);
  return {
    summary: `${phase} · ${refreshes.length} action flags refreshed${healing ? ` · +${healing} HP` : ""}`,
    details: details.length > PHASE_DETAIL_LIMIT ? [...details.slice(0, PHASE_DETAIL_LIMIT - 1), "Further phase details omitted."] : details
  };
}
