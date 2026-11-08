import {calculateFe7WeaponExperience, type Fe7WeaponExperienceInput, type Fe7WeaponExperienceAward} from './weaponExperience';
/** Ordinary staff branch only; no category12 non-staff reward, special-mode
 * exception, staff usability, target validation or item metadata inference. */
export interface Fe7StaffExperienceInput {
  player: boolean;
  experience: number;
  promoted: boolean;
  missRecorded: boolean;
  /** gPlayStatus.flags bit0x80; do not infer its meaning from a UI mode. */
  rewardsSuppressed: boolean;
  /** Actual GetItemCostPerUse value BEFORE the staff use depletes durability. */
  costPerUseBeforeUse: number;
}
export function calculateFe7StaffExperience(input: Fe7StaffExperienceInput): number {
  if (!input || [input.player,input.promoted,input.missRecorded,input.rewardsSuppressed].some(v=>typeof v!=='boolean') ||
      !Number.isInteger(input.experience) || !((input.experience>=0 && input.experience<=99)||input.experience===255) ||
      !Number.isInteger(input.costPerUseBeforeUse) || input.costPerUseBeforeUse<0 || input.costPerUseBeforeUse>65535)
    throw new Error('Explicit ordinary FE7 staff metadata required');
  if (input.rewardsSuppressed || !input.player || input.experience===255) return 0;
  if (input.missRecorded) return 1;
  const base=Math.floor(input.costPerUseBeforeUse/20)+10;
  return Math.min(100,input.promoted?Math.floor(base/2):base);
}
/** The caller must establish ordinary staff-branch and WEXP eligibility,
 * separately from EXP eligibility. That branch contributes exactly one count,
 * even on a miss or at EXP255. experiencePerCount must use the POST-use item,
 * not the pre-use staff cost/identity. No numeric staff category is guessed. */
export function calculateFe7StaffWeaponExperience(input: Omit<Fe7WeaponExperienceInput,'countedAttempts'>): Fe7WeaponExperienceAward {
  return calculateFe7WeaponExperience({...input,countedAttempts:1});
}
