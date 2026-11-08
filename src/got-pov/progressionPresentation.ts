import type { ActionResult } from "../rules/actions";
import { fe7WeaponRank } from "../rules/progression/weaponExperience";
import type { GameState } from "../rules/types";

export function progressionSummary(state: GameState, unitId: string): string {
  const progress = state.progression?.units[unitId];
  return progress ? `Level ${progress.level} · EXP ${progress.experience === 255 ? "MAX" : `${progress.experience}/100`}` : "";
}
/** Display detached committed results only. This function cannot award anything. */
export function committedProgressionMessages(state: GameState, results: readonly ActionResult[]): string[] {
  const lines: string[] = [];
  for (const result of results) for (const event of result.progressionEvents ?? []) {
    const name = state.units[event.unitId]?.name ?? event.unitId;
    const changes: string[] = [];
    if (event.experienceAward) changes.push(`+${event.experienceAward} EXP`);
    if (event.after.level !== event.before.level) changes.push(`Level ${event.before.level} → ${event.after.level}`);
    if (event.growth) {
      const labels = ["HP", "POW", "SKL", "SPD", "DEF", "RES", "LCK"];
      const gains = event.growth.gains.flatMap((gain, index) => gain ? [`${labels[index]} +${gain}`] : []);
      changes.push(gains.length ? gains.join(", ") : "No stat gains");
    }
    for (const [category, after] of Object.entries(event.after.weaponExperience)) {
      const before = event.before.weaponExperience[category as keyof typeof event.before.weaponExperience] ?? 0;
      if (after === before) continue;
      const oldRank = fe7WeaponRank(before), newRank = fe7WeaponRank(after);
      changes.push(`${category} +${after - before} WEXP${oldRank !== newRank ? ` · rank ${oldRank ?? "none"} → ${newRank ?? "none"}` : ""}`);
    }
    if (changes.length) lines.push(`${name}: ${changes.join(" · ")}`);
  }
  return lines;
}
