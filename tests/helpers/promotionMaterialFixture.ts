import {createPromotionTrialInputs} from '../../src/content/promotionTrialInputs';
/** Same explicit authored inputs as the new edition, checked against retained
 * observations in the tests. They are not decoded FE7 class/character tables. */
export function promotionMaterialFixture(full = false) {
  return createPromotionTrialInputs(full ? 'full' : 'wounded');
}
