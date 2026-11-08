/** Pure ordinary FE7 level-application plan. Does not award EXP, draw RNG,
 * mutate stats/current HP, promote or implement special battle eligibility. */
export interface Fe7LevelTransitionInput {
  level: number;
  experience: number;
  award: number;
  eligible: boolean;
}
export interface Fe7LevelTransition {
  level: number;
  experience: number;
  displayedAward: number;
  growthRequired: boolean;
}
export function planFe7LevelTransition(input: Fe7LevelTransitionInput): Fe7LevelTransition {
  if (!input || !Number.isInteger(input.level) || input.level < 1 || input.level > 20 ||
      !Number.isInteger(input.experience) || !((input.experience >= 0 && input.experience <= 99) || input.experience === 255) ||
      !Number.isInteger(input.award) || input.award < 0 || input.award > 100 || typeof input.eligible !== 'boolean')
    throw new Error('Invalid ordinary FE7 level-transition metadata');
  if (input.level === 20 && input.experience !== 255) throw new Error('Level20 requires disabled EXP');
  if (!input.eligible || input.experience === 255)
    return {level: input.level, experience: input.experience, displayedAward: 0, growthRequired: false};
  const total = input.experience + input.award;
  if (total < 100) return {level: input.level, experience: total, displayedAward: input.award, growthRequired: false};
  const level = input.level + 1, overflow = total - 100;
  return {level, experience: level === 20 ? 255 : overflow,
    displayedAward: level === 20 ? input.award - overflow : input.award, growthRequired: true};
}
