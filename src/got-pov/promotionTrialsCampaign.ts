import {BattleController} from '../battleController';
import {createPromotionTrialsContext, createPromotionTrialsState, type PromotionTrialCaseId} from '../content/promotionTrials';
import {evaluateObjective} from '../rules/objectives';
import {fields, record, requireProgression} from '../rules/progression/profile';
import {parseRuntimeProgressionBattle, serializeRuntimeProgressionBattle, validateRuntimeProgression} from '../rules/progression/runtime';
import type {GameState} from '../rules/types';
import type {SaveResult, SaveStorage} from './persistence';

export const PROMOTION_TRIALS_SAVE_KEY = 'got-promotion-trials:progression:v1';
export const PROMOTION_TRIALS_MAX_BYTES = 2 * 1024 * 1024;
/** Runtime shape only. Both battles have explicit runtime-v2 envelopes on disk. */
export interface PromotionTrialsCampaign {
  schemaVersion: 1;
  gameId: 'promotion-trials';
  caseId: PromotionTrialCaseId;
  screen: 'briefing' | 'battle' | 'results';
  battle: GameState;
  checkpoint: GameState;
}
export type PromotionTrialsLoadResult = {status: 'missing'} | {status: 'valid'; state: PromotionTrialsCampaign} | {status: 'invalid' | 'unavailable'; message: string};
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value !== null && typeof value === 'object') return `{${Object.entries(value).filter(([,v]) => v !== undefined).sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`;
  return JSON.stringify(value);
}
function header(value: unknown): asserts value is PromotionTrialsCampaign {
  const raw = record(value, 'Promotion trial'); fields(raw, ['schemaVersion','gameId','caseId','screen','battle','checkpoint']);
  requireProgression(raw.schemaVersion === 1 && raw.gameId === 'promotion-trials', 'Unsupported promotion edition');
  requireProgression(raw.caseId === 'wounded' || raw.caseId === 'full', 'Unknown promotion case');
  requireProgression(typeof raw.screen === 'string' && ['briefing','battle','results'].includes(raw.screen), 'Invalid promotion screen');
}
function bounded(raw: unknown): asserts raw is string {
  requireProgression(typeof raw === 'string' && raw.length <= PROMOTION_TRIALS_MAX_BYTES && new TextEncoder().encode(raw).byteLength <= PROMOTION_TRIALS_MAX_BYTES, 'Promotion save exceeds 2 MiB');
}
/** Full validation never runs an action, rewards, RNG or healing. */
export function validatePromotionTrialsCampaign(value: unknown): asserts value is PromotionTrialsCampaign {
  header(value);
  const context = createPromotionTrialsContext(value.caseId);
  for (const battle of [value.battle, value.checkpoint]) {
    requireProgression(battle?.progression, 'Explicit promotion progression is required');
    validateRuntimeProgression(battle, context);
  }
  requireProgression(stable(value.checkpoint) === stable(createPromotionTrialsState(value.caseId)), 'Promotion checkpoint must be the exact selected starting case');
  const finished = Object.keys(evaluateObjective(value.battle)).length > 0;
  requireProgression((value.screen === 'results') === finished, 'Promotion outcome and screen disagree');
  if (value.screen === 'briefing') requireProgression(stable(value.battle) === stable(value.checkpoint), 'Promotion briefing cannot contain progress');
}
export function createPromotionTrialsCampaign(caseId: PromotionTrialCaseId = 'wounded'): PromotionTrialsCampaign {
  const battle = createPromotionTrialsState(caseId);
  return {schemaVersion: 1, gameId: 'promotion-trials', caseId, screen: 'briefing', battle, checkpoint: structuredClone(battle)};
}
export function startPromotionTrialsEncounter(campaign: PromotionTrialsCampaign): PromotionTrialsCampaign {
  validatePromotionTrialsCampaign(campaign); requireProgression(campaign.screen === 'briefing', 'Promotion trial already started');
  return {...structuredClone(campaign), screen: 'battle'};
}
export function updatePromotionTrialsBattle(campaign: PromotionTrialsCampaign, battle: GameState): PromotionTrialsCampaign {
  validatePromotionTrialsCampaign(campaign); requireProgression(campaign.screen === 'battle', 'No active promotion trial');
  const context = createPromotionTrialsContext(campaign.caseId);
  // Only save preparation rolls back tentative movement, on a detached copy.
  const saved = parseRuntimeProgressionBattle(serializeRuntimeProgressionBattle(battle, context), context);
  const next: PromotionTrialsCampaign = {...structuredClone(campaign), battle: saved,
    screen: Object.keys(evaluateObjective(saved)).length ? 'results' : 'battle'};
  validatePromotionTrialsCampaign(next); return next;
}
export function retryPromotionTrialsEncounter(campaign: PromotionTrialsCampaign): PromotionTrialsCampaign {
  validatePromotionTrialsCampaign(campaign);
  return {...structuredClone(campaign), screen: 'battle', battle: structuredClone(campaign.checkpoint)};
}
export function createPromotionTrialsController(campaign: PromotionTrialsCampaign): BattleController {
  validatePromotionTrialsCampaign(campaign);
  const controller = new BattleController(() => structuredClone(campaign.checkpoint), createPromotionTrialsContext(campaign.caseId));
  controller.state = structuredClone(campaign.battle);
  if (controller.state.activation?.committed) {
    controller.selectedId = controller.state.activation.unitId;
    controller.mode = controller.state.activation.canto ? 'canto' : 'command';
  }
  return controller;
}
export function serializePromotionTrialsCampaign(campaign: PromotionTrialsCampaign): string {
  validatePromotionTrialsCampaign(campaign);
  const context = createPromotionTrialsContext(campaign.caseId);
  const raw = JSON.stringify({...campaign,
    battle: JSON.parse(serializeRuntimeProgressionBattle(campaign.battle, context)),
    checkpoint: JSON.parse(serializeRuntimeProgressionBattle(campaign.checkpoint, context))});
  bounded(raw); parsePromotionTrialsCampaign(raw); return raw;
}
export function parsePromotionTrialsCampaign(raw: string): PromotionTrialsCampaign {
  bounded(raw); const value: unknown = JSON.parse(raw); header(value);
  const context = createPromotionTrialsContext(value.caseId);
  const campaign: PromotionTrialsCampaign = {...value,
    battle: parseRuntimeProgressionBattle(JSON.stringify(value.battle), context),
    checkpoint: parseRuntimeProgressionBattle(JSON.stringify(value.checkpoint), context)};
  validatePromotionTrialsCampaign(campaign);
  // The writer never emits tentative activation. Reject impossible disk shape
  // rather than silently execute Cancel or heal anything during load.
  requireProgression(!campaign.battle.activation || campaign.battle.activation.committed, 'Uncommitted promotion save activation');
  return campaign;
}
export function loadPromotionTrialsCampaign(storage: SaveStorage): PromotionTrialsLoadResult {
  let raw: string | null;
  try {raw = storage.getItem(PROMOTION_TRIALS_SAVE_KEY);}
  catch {return {status: 'unavailable', message: 'Browser storage is unavailable; the promotion save could not be read.'};}
  if (raw === null) return {status: 'missing'};
  try {return {status: 'valid', state: parsePromotionTrialsCampaign(raw)};}
  catch {return {status: 'invalid', message: 'This promotion save is invalid or belongs to another content version. Its bytes have not been changed.'};}
}
/** Only this namespace is written. The shared host protects unreadable bytes
 * until explicit replacement, including a failed-read/session-only state. */
export function savePromotionTrialsCampaign(storage: SaveStorage, campaign: PromotionTrialsCampaign): SaveResult {
  let raw: string;
  try {raw = serializePromotionTrialsCampaign(campaign);}
  catch {return {ok: false, message: 'The promotion campaign could not be saved safely.'};}
  try {
    storage.setItem(PROMOTION_TRIALS_SAVE_KEY, raw);
    if (storage.getItem(PROMOTION_TRIALS_SAVE_KEY) !== raw) return {ok: false, message: 'The promotion save could not be verified.'};
  } catch {return {ok: false, message: 'Browser storage did not accept or verify the promotion save.'};}
  return {ok: true};
}
