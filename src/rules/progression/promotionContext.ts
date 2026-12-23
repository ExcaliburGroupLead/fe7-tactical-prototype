import type {RegisteredProgressionCatalog} from './runtime';
import {record, requireProgression} from './profile';

/** Bounded, collision-free canonical data token, not a hash or executable policy.
 * Only equality is used; the caller's token is never parsed or trusted as data.
 * This deliberately remains outside GameState, all saves and display receipts. */
export const MAX_PROMOTION_CONTEXT_TOKEN_BYTES = 262144;
export function promotionContextToken(catalog: RegisteredProgressionCatalog): string {
  const chunks: string[] = [], ancestors = new Set<object>(); let characters = 0;
  const add = (text: string) => {
    characters += text.length;
    requireProgression(characters <= MAX_PROMOTION_CONTEXT_TOKEN_BYTES, 'Promotion context exceeds token bound');
    chunks.push(text);
  };
  const write = (value: unknown, depth = 0): void => {
    requireProgression(depth <= 64, 'Promotion context exceeds nesting bound');
    if (value === null || typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number') {
      requireProgression(typeof value !== 'number' || Number.isFinite(value), 'Nonfinite promotion context');
      add(JSON.stringify(value)); return;
    }
    requireProgression(value !== undefined && typeof value === 'object' && !ancestors.has(value), 'Non-data or cyclic promotion context');
    ancestors.add(value);
    if (Array.isArray(value)) {
      requireProgression(Object.keys(value).length === value.length && Reflect.ownKeys(value).length === value.length + 1, 'Non-dense promotion context array');
      add('[');
      for (let i = 0; i < value.length; i++) {
        const descriptor = Object.getOwnPropertyDescriptor(value, String(i));
        requireProgression(descriptor && 'value' in descriptor, 'Accessor promotion context');
        if (i) add(','); write(descriptor.value, depth + 1);
      }
      add(']');
    } else {
      const data = record(value, 'Promotion context data'), keys = Object.keys(data).sort();
      requireProgression(keys.length === Reflect.ownKeys(data).length, 'Hidden promotion context fields');
      add('{'); let first = true;
      for (const key of keys) {
        const descriptor = Object.getOwnPropertyDescriptor(data, key)!;
        requireProgression('value' in descriptor, 'Accessor promotion context');
        if (descriptor.value === undefined) continue; // Same optional-data meaning as the canonical snapshot.
        if (!first) add(','); first = false;
        add(JSON.stringify(key)); add(':'); write(descriptor.value, depth + 1);
      }
      add('}');
    }
    ancestors.delete(value);
  };
  add('promotion-context-v1:');
  // Only consumed trusted data. Promotion ignores legacy growth/callbacks;
  // they cannot alter an opted-in action or the subsequent reward adapter.
  record(catalog, 'Promotion catalog');
  const data: Record<string, unknown> = {};
  for (const key of ['profile','template','categories','randomPolicy','levelPolicy','promotion','promotionRewards']) {
    const descriptor = Object.getOwnPropertyDescriptor(catalog, key);
    requireProgression(descriptor && 'value' in descriptor, 'Missing or accessor promotion catalog data');
    data[key] = descriptor.value;
  }
  write(data);
  const token = chunks.join('');
  requireProgression(new TextEncoder().encode(token).byteLength <= MAX_PROMOTION_CONTEXT_TOKEN_BYTES, 'Promotion context exceeds token bound');
  return token;
}
