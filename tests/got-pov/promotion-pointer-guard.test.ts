import { describe, expect, it } from 'vitest';
import { createPromotionPointerGuard, type PromotionPointerInput } from '../../src/got-pov/promotionPointerGuard';
const click = (timeStamp: number, clientX = 281.5, clientY = 739, detail = 1): PromotionPointerInput => ({timeStamp, clientX, clientY, detail});

describe('committed promotion duplicate-pointer protection', () => {
  it('consumes the actual failing touch coordinate sequence before a new Ally control receives it', () => {
    const guard = createPromotionPointerGuard();
    expect(guard.consume(click(604646))).toBe(false);
    guard.arm(click(604646));
    expect(guard.consume(click(604699))).toBe(true);
    expect(guard.consume(click(604720, 282, 740))).toBe(true);
  });
  it('does not block preview, cancellation or a failed commit that never arms protection', () => {
    const guard = createPromotionPointerGuard();
    for (const stamp of [100, 125, 150]) expect(guard.consume(click(stamp))).toBe(false);
  });
  it('accepts a deliberate new pointer destination immediately and clears the old gesture', () => {
    const guard = createPromotionPointerGuard(); guard.arm(click(100));
    expect(guard.consume(click(120, 150, 400))).toBe(false);
    expect(guard.consume(click(130))).toBe(false);
  });
  it('bounds the duplicate radius rather than blocking another nearby control', () => {
    const guard = createPromotionPointerGuard(); guard.arm(click(100));
    expect(guard.consume(click(110, 305.5, 739))).toBe(true);
    expect(guard.consume(click(120, 305.51, 739))).toBe(false);
  });
  it('keeps keyboard activation available and never arms on keyboard confirmation', () => {
    const guard = createPromotionPointerGuard(); guard.arm(click(100));
    expect(guard.consume(click(110, 0, 0, 0))).toBe(false);
    expect(guard.consume(click(120))).toBe(false);
    guard.arm(click(200, 0, 0, 0)); expect(guard.consume(click(210, 0, 0, 0))).toBe(false);
  });
  it('keeps the window bounded rather than extending it for successive repeats', () => {
    const guard = createPromotionPointerGuard(); guard.arm(click(100));
    expect(guard.consume(click(490))).toBe(true);
    expect(guard.consume(click(500))).toBe(true);
    expect(guard.consume(click(501))).toBe(false);
    expect(guard.consume(click(510))).toBe(false);
  });
  it('suppresses repeated handlers without delaying the first reducer/save or later intentional action', () => {
    const guard = createPromotionPointerGuard(); let reducerCalls = 0, saveCalls = 0, selectionCalls = 0;
    const receive = (input: PromotionPointerInput, confirmation: boolean) => {
      if (guard.consume(input)) return;
      if (confirmation) { reducerCalls++; saveCalls++; guard.arm(input); }
      else selectionCalls++;
    };
    receive(click(100), true); expect([reducerCalls, saveCalls]).toEqual([1, 1]);
    receive(click(153), false); receive(click(200), true);
    expect([reducerCalls, saveCalls, selectionCalls]).toEqual([1, 1, 0]);
    receive(click(210, 50, 300), false); expect(selectionCalls).toBe(1);
    guard.arm(click(250)); guard.arm(); // Explicit new intent or disposal.
    expect(guard.consume(click(251))).toBe(false);
  });
  it('allows ordinary same-position input afterward and snapshots the original point', () => {
    const guard = createPromotionPointerGuard(), input = {...click(100)}; guard.arm(input);
    input.clientX = 0; input.timeStamp = 500;
    expect(guard.consume(click(120))).toBe(true);
    expect(guard.consume(click(550))).toBe(false);
    guard.arm(); expect(guard.consume(click(551))).toBe(false);
  });
});
