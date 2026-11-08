/** Source-derived UnitPromote core transformation, not promotion eligibility,
 * item consumption, animation/final application or campaign integration. */
export interface Fe7PromotionCoreInput {
  /** Actual target reached through current JInfo.jid_promote; never inferred. */
  linkedClassId: number;
  /** HP(max), POW, SKL, SPD, DEF, RES, LCK. */
  stats: readonly number[];
  currentHp: number;
  /** Target class's six promotion bonuses and caps, excluding LCK. */
  targetBonuses: readonly number[];
  targetCaps: readonly number[];
  weaponExperience: readonly number[];
  oldClassBase: readonly number[];
  targetClassBase: readonly number[];
}
export interface Fe7PromotionCoreResult {
  classId: number;
  level: 1;
  experience: 0;
  stats: number[];
  currentHp: number;
  weaponExperience: number[];
}
const integer=(v:unknown,max:number)=>Number.isInteger(v)&&Number(v)>=0&&Number(v)<=max;
function vector(values:readonly number[],length:number,max:number):void {
  if(!Array.isArray(values)||values.length!==length)throw new Error('Missing ordered promotion metadata');
  for(let i=0;i<length;i++)if(!integer(values[i],max))throw new Error('Invalid promotion metadata');
}
export function transformFe7PromotionCore(input:Fe7PromotionCoreInput):Fe7PromotionCoreResult {
  if(!input||!integer(input.linkedClassId,255)||input.linkedClassId===0)throw new Error('Explicit promotion class link required');
  vector(input.stats,7,127);vector(input.targetBonuses,6,127);vector(input.targetCaps,6,127);
  vector(input.weaponExperience,8,255);vector(input.oldClassBase,8,255);vector(input.targetClassBase,8,255);
  if(!integer(input.currentHp,input.stats[0]))throw new Error('Invalid pre-promotion current HP');
  // The assembly stores byte sums then compares signed bytes. This narrow
  // helper rejects signed-overflow stat inputs, rather than approximating them.
  if(input.targetBonuses.some((v,i)=>v+input.stats[i]>127))throw new Error('Unsupported signed promotion stat overflow');
  const stats=input.stats.map((v,i)=>i===6?v:Math.min(v+input.targetBonuses[i],input.targetCaps[i]));
  // UnitPromote stores the old-base subtraction as a byte before adding the
  // new class base. Preserve that operation, including below-base raw inputs.
  // Unlike combat WEXP, this routine contains no cross-slot single-S check.
  const weaponExperience=input.weaponExperience.map((v,i)=>Math.min(251,((v-input.oldClassBase[i])&255)+input.targetClassBase[i]));
  return {classId:input.linkedClassId,level:1,experience:0,stats,currentHp:input.currentHp,weaponExperience};
}
