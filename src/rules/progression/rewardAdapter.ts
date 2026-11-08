import type { GameState } from '../types';
import type { ActionFactsV1 } from '../actionFacts';
import type { ProgressionAwardInput } from './runtime';
import type { UnitProgressV1, WeaponExperienceCategory } from './types';
import { fields, integer, record, requireProgression, weaponExperienceCategories } from './profile';

/** Trusted authored table data, not guessed from character/class/item names. */
export interface Fe7OrdinaryRewardMetadata {
  mode: 'fe7-us-eliwood-normal';
  playRewardsSuppressed: boolean;
  battleRewardsSuppressed: boolean;
  specialBattle: false;
  categories: WeaponExperienceCategory[];
  classes: Record<string, {promoted: boolean; classPower: number; linkedClassPower: number | null; classBase: number[]}>;
  units: Record<string, {level: number; assassin: boolean; thief: boolean; boss: boolean; finalBoss: boolean}>;
  items: Record<string, {category: WeaponExperienceCategory; weaponExperience: number; costPerUse: number; weaponOrStaff: boolean; excludedWeapon: boolean}>;
}
const bool = (v: unknown) => requireProgression(typeof v === 'boolean', 'Explicit reward flags required');
export function validateFe7OrdinaryRewardMetadata(value: unknown, template: GameState): asserts value is Fe7OrdinaryRewardMetadata {
  const m = record(value, 'Reward metadata');
  fields(m, ['mode', 'playRewardsSuppressed', 'battleRewardsSuppressed', 'specialBattle', 'categories', 'classes', 'units', 'items']);
  requireProgression(m.mode === 'fe7-us-eliwood-normal' && m.specialBattle === false, 'Only ordinary Eliwood Normal rewards supported');
  bool(m.playRewardsSuppressed);
  requireProgression(m.battleRewardsSuppressed === false, 'Special battle EXP override is unsupported');
  requireProgression(Array.isArray(m.categories) && m.categories.length === 8 && new Set(m.categories).size === 8 && m.categories.every(c => weaponExperienceCategories.includes(c)), 'Explicit eight-category mapping required');
  const classes = record(m.classes, 'Reward classes'), units = record(m.units, 'Reward units'), items = record(m.items, 'Reward items');
  for (const [id, raw] of Object.entries(classes)) {
    requireProgression(Object.hasOwn(template.classes, id), 'Unknown reward class');
    const c = record(raw, 'Reward class'); fields(c, ['promoted', 'classPower', 'linkedClassPower', 'classBase']); bool(c.promoted);
    requireProgression(integer(c.classPower, 1, 127) && (c.promoted ? integer(c.linkedClassPower, 1, 127) : c.linkedClassPower === null), 'Explicit class powers required');
    requireProgression(Array.isArray(c.classBase) && c.classBase.length === 8 && c.classBase.every(n => integer(n, 0, 255)), 'Explicit eight class-base ranks required');
  }
  for (const [id, raw] of Object.entries(units)) {
    requireProgression(Object.hasOwn(template.units, id), 'Unknown reward unit');
    const u = record(raw, 'Reward unit'); fields(u, ['level', 'assassin', 'thief', 'boss', 'finalBoss']);
    requireProgression(integer(u.level, 1, 20), 'Explicit authored unit level required');
    [u.assassin, u.thief, u.boss, u.finalBoss].forEach(bool);
  }
  for (const [id, raw] of Object.entries(items)) {
    const item = template.itemDefinitions[id]; requireProgression(item && item.itemType !== 'item', 'Unknown reward weapon/staff');
    const i = record(raw, 'Reward item'); fields(i, ['category', 'weaponExperience', 'costPerUse', 'weaponOrStaff', 'excludedWeapon']);
    requireProgression(i.category === (item.itemType === 'staff' ? 'staff' : item.weaponType), 'Reward item category mismatch');
    requireProgression(integer(i.weaponExperience, 0, 255) && integer(i.costPerUse, 0, 65535), 'Explicit item reward values required');
    bool(i.weaponOrStaff); bool(i.excludedWeapon);
  }
}

/** One ordinary source-backed adapter shared by catalogs. No animation access,
 * resolver replay, saved executable policy, or replacement-equipment reward. */
export function createFe7OrdinaryRewardAdapter(metadata: Fe7OrdinaryRewardMetadata, template: GameState) {
  validateFe7OrdinaryRewardMetadata(metadata, template);
  const m = structuredClone(metadata), instances = structuredClone(template.itemInstances);
  return (facts: ActionFactsV1, progress: Record<string, UnitProgressV1>): ProgressionAwardInput[] => {
    if (facts.action.type !== 'attack' && facts.action.type !== 'staff') return [];
    const ids = facts.action.type === 'attack' ? [facts.action.attackerId, facts.action.defenderId] : [facts.actorId];
    const data = (id: string) => {
      const unit = facts.units[id]?.after, authored = m.units[id], cls = unit && m.classes[unit.classId];
      requireProgression(unit && authored && cls, 'Missing explicit unit/class reward metadata');
      return {unit, authored, cls, level: progress[id]?.level ?? authored.level};
    };
    return ids.filter(id => Object.hasOwn(progress, id)).map(id => {
      const {unit, authored, cls, level} = data(id), advancement = progress[id];
      requireProgression(ids.every(participant => !facts.units[participant].before.statuses.some(s => s.type === 'sleep' || s.type === 'berserk')),
        'Sleep/berserk combat availability is outside the ordinary reward adapter');
      const availability = facts.weaponAvailability?.filter(f => f.unitId === id);
      requireProgression(availability?.length === 1 && typeof availability[0].available === 'boolean', 'Missing canonical weapon availability');
      const weaponAvailable = availability[0].available;
      const player = unit.faction === 'player', alive = !unit.defeated && unit.stats.hp > 0;
      const award: ProgressionAwardInput = {unitId: id};
      let definitionId: string | undefined, depleted = false, count = 0;
      if (facts.action.type === 'attack') {
        const target = data(ids.find(other => other !== id)!);
        const strikes = facts.effects.flatMap(e => e.kind === 'combat-strike' && e.strike.actorId === id ? [e.strike] : []);
        for (const strike of strikes) requireProgression(typeof strike.positiveDamageRecorded === 'boolean' && integer(strike.weaponExperienceCount, 1, 2), 'Missing canonical reward strike markers');
        const last = strikes.at(-1);
        const originalItem = availability[0].itemInstanceId;
        definitionId = last?.weaponDefinitionId ?? availability[0].itemDefinitionId;
        requireProgression(!originalItem || instances[originalItem]?.definitionId === definitionId, 'Original weapon identity mismatch');
        depleted = last ? last.usesAfter <= 0 : false;
        count = strikes.reduce((sum, strike) => sum + strike.weaponExperienceCount, 0);
        if (!m.playRewardsSuppressed && !m.battleRewardsSuppressed) award.experience = {
          mode: m.mode,
          actor: {level, promoted: cls.promoted, classPower: cls.classPower, linkedClassPower: cls.linkedClassPower, player, alive, experience: advancement.experience, assassin: authored.assassin},
          target: {level: target.level, promoted: target.cls.promoted, classPower: target.cls.classPower, linkedClassPower: target.cls.linkedClassPower, player: target.unit.faction === 'player', alive: !target.unit.defeated && target.unit.stats.hp > 0,
            thief: target.authored.thief, boss: target.authored.boss, finalBoss: target.authored.finalBoss},
          positiveDamageRecorded: strikes.some(s => s.positiveDamageRecorded), silencerRecorded: false
        };
      } else {
        const effects = facts.effects.filter(e => e.kind === 'staff' && e.actorId === id);
        requireProgression(effects.length === 1 && effects[0].kind === 'staff', 'Exactly one canonical staff effect required');
        requireProgression(weaponAvailable, 'Valid staff action requires original weapon availability');
        const effect = effects[0]; definitionId = effect.itemDefinitionId; depleted = effect.usesAfter <= 0; count = 1;
        const item = m.items[definitionId]; requireProgression(item, 'Missing explicit staff reward metadata');
        award.staffExperience = {player, experience: advancement.experience, promoted: cls.promoted, missRecorded: false,
          rewardsSuppressed: m.playRewardsSuppressed, costPerUseBeforeUse: item.costPerUse};
      }
      if (definitionId) {
        const item = m.items[definitionId]; requireProgression(item, 'Missing explicit used-item reward metadata');
        const eligible = player && alive && !m.playRewardsSuppressed && !m.battleRewardsSuppressed && weaponAvailable && item.weaponOrStaff && !item.excludedWeapon;
        award.weaponExperience = {category: item.category, categoryOrder: [...m.categories], classBase: cls.classBase, promoted: cls.promoted, eligible,
          experiencePerCount: depleted ? 0 : item.weaponExperience, countedAttempts: count};
      }
      return award;
    });
  };
}
