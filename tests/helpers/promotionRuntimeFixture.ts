import {promotionContextToken} from '../../src/rules/progression/promotionContext';
import {createPromotionTrialsCatalog, createPromotionTrialsContext, createPromotionTrialsState} from '../../src/content/promotionTrials';
import {createPromotionTrialInputs} from '../../src/content/promotionTrialInputs';
export function promotionRuntimeFixture(full = false) {
  const caseId = full ? 'full' : 'wounded';
  const catalog = createPromotionTrialsCatalog(caseId), context = createPromotionTrialsContext(caseId, catalog);
  // Runtime must ignore this stale custom adapter for the opted-in edition.
  catalog.deriveAwards = () => {throw new Error('Stale custom reward callback');};
  return {state: createPromotionTrialsState(caseId, catalog), catalog, context, request: {...createPromotionTrialInputs(caseId).input.request, expectedContextToken: promotionContextToken(catalog)}};
}
