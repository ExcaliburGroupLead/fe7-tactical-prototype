/** Presentation-only protection when confirmation replaces the touched UI.
 * It never delays commit, saving, phase scheduling or keyboard interaction. */
export interface PromotionPointerInput {
  readonly detail: number;
  readonly clientX: number;
  readonly clientY: number;
  readonly timeStamp: number;
}
const duplicateWindowMs = 400;
const duplicateRadiusPx = 24;
export function createPromotionPointerGuard() {
  let committed: PromotionPointerInput | undefined;
  return {
    arm(input?: PromotionPointerInput): void {
      committed = input && input.detail > 0 ? {
        detail: input.detail, clientX: input.clientX, clientY: input.clientY, timeStamp: input.timeStamp
      } : undefined;
    },
    consume(input: PromotionPointerInput): boolean {
      if (!committed) return false;
      const elapsed = input.timeStamp - committed.timeStamp;
      const duplicate = input.detail > 0 && elapsed >= 0 && elapsed <= duplicateWindowMs &&
        Math.hypot(input.clientX - committed.clientX, input.clientY - committed.clientY) <= duplicateRadiusPx;
      // A keyboard action, a new location or an expired window starts new intent.
      // Consumed repeats do not extend the original double-tap window.
      if (!duplicate) committed = undefined;
      return duplicate;
    }
  };
}
