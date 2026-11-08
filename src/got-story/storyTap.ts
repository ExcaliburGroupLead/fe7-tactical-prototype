/** Recognizes one deliberate scene tap without relying on a canvas-generated
 * compatibility click. Phaser may prevent that click on touch devices. */
export interface StoryTapPoint {
  pointerId: number;
  isPrimary: boolean;
  button: number;
  clientX: number;
  clientY: number;
  timeStamp: number;
}
export interface StoryClickPoint {
  button: number;
  detail: number;
  clientX: number;
  clientY: number;
  timeStamp: number;
}
const TAP_DISTANCE = 12;
const TAP_DURATION = 700;
const COMPATIBILITY_CLICK_DELAY = 900;
const distance = (a: { clientX: number; clientY: number }, b: { clientX: number; clientY: number }) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

export function createStoryTapGesture() {
  let start: { point: StoryTapPoint; revision: string; eligible: boolean } | undefined;
  let lastRelease: StoryTapPoint | undefined;
  return {
    down(point: StoryTapPoint, eligible: boolean, revision: string) {
      // Any second pointer invalidates the gesture, including a pinch which
      // later returns to the first finger's original location.
      if (!point.isPrimary || (start && start.point.pointerId !== point.pointerId)) { start = undefined; return; }
      start = { point, eligible: eligible && point.button === 0, revision };
    },
    move(point: StoryTapPoint) {
      if (start?.point.pointerId === point.pointerId && distance(start.point, point) > TAP_DISTANCE) start.eligible = false;
    },
    up(point: StoryTapPoint, eligible: boolean, revision: string): boolean {
      lastRelease = point;
      const gesture = start; start = undefined;
      return Boolean(gesture && gesture.eligible && eligible && point.isPrimary && point.button === 0 &&
        gesture.point.pointerId === point.pointerId && gesture.revision === revision &&
        distance(gesture.point, point) <= TAP_DISTANCE && point.timeStamp - gesture.point.timeStamp <= TAP_DURATION);
    },
    cancel(point: StoryTapPoint) { start = undefined; lastRelease = point; },
    click(point: StoryClickPoint, eligible: boolean): boolean {
      if (!eligible || point.button !== 0) return false;
      // Preserve keyboard/assistive activation, but ignore the mouse click
      // generated after a pointer release, whether that gesture advanced or not.
      return point.detail === 0 || !lastRelease || point.timeStamp - lastRelease.timeStamp > COMPATIBILITY_CLICK_DELAY || distance(lastRelease, point) > TAP_DISTANCE;
    }
  };
}

export interface StoryTapOptions {
  canAdvance(): boolean;
  revision(): string;
  advance(): void;
  exclude?: string;
}
const CONTROLS = "button, a, input, select, textarea, summary, dialog, [role=button], [contenteditable], .story-checkpoint, #tower-controls, #tutorial-panel, #checkpoint-recovery";

/** Capture observes touch release even when a canvas consumes its native click.
 * It never cancels the event, takes pointer capture or steals a control's input. */
export function installStoryTap(root: Element, options: StoryTapOptions): () => void {
  const gesture = createStoryTapGesture();
  const listeners = new AbortController();
  const eligible = (event: Event) => {
    const target = event.target instanceof Element ? event.target : null;
    return !event.defaultPrevented && !!target && root.contains(target) &&
      !target.closest(options.exclude ? `${CONTROLS}, ${options.exclude}` : CONTROLS) &&
      !window.getSelection()?.toString() && options.canAdvance();
  };
  const on = (name: string, listener: EventListener) => root.addEventListener(name, listener, { capture: true, signal: listeners.signal });
  on("pointerdown", event => gesture.down(event as PointerEvent, eligible(event), options.revision()));
  on("pointermove", event => gesture.move(event as PointerEvent));
  on("pointerup", event => { if (gesture.up(event as PointerEvent, eligible(event), options.revision())) options.advance(); });
  on("pointercancel", event => gesture.cancel(event as PointerEvent));
  on("click", event => { if (gesture.click(event as MouseEvent, eligible(event))) options.advance(); });
  return () => listeners.abort();
}
