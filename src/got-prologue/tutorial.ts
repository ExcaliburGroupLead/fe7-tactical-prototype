import { assertPassageIndex } from "./model";

export const TUTORIAL_VERSION = "forest-tutorial-v1";
export const TUTORIAL_CONTENT_ID = "others-return-tutorial-v1";
export type TutorialActor = "will" | "waymar" | "gared";
export type TutorialPoint = readonly [number, number];
export type TutorialLessonId = "approach" | "clash" | "endTurn" | "escape";

/** Durable milestones only. Selection and previews never imply a committed action. */
export interface TutorialProgress {
  approach: 0 | 1 | 2;
  clash: 0 | 1;
  endTurn: 0 | 1;
  escape: 0 | 1;
}

export interface TutorialLesson {
  readonly id: TutorialLessonId;
  readonly title: string;
  readonly passageIndex: number;
  readonly actor: TutorialActor;
  readonly origin: TutorialPoint;
  readonly target: TutorialPoint;
  readonly route: readonly TutorialPoint[];
  readonly movementCost: 0 | 5;
}

export type TutorialPreview =
  | { type: "move"; target: TutorialPoint }
  | { type: "attack"; target: "other" };

export interface TutorialState {
  progress: TutorialProgress;
  selectedActor: TutorialActor | null;
  preview: TutorialPreview | null;
}

export type TutorialAction =
  | { type: "select"; actor: TutorialActor }
  | { type: "preview-move"; target: TutorialPoint }
  | { type: "target"; target: "other" }
  | { type: "back" }
  | { type: "wait" }
  | { type: "confirm-attack" }
  | { type: "confirm-end-turn" }
  | { type: "escape" };

const point = (x: number, y: number): TutorialPoint => Object.freeze([x, y]);
const willOrigin = point(368, 432), willTarget = point(368, 272);
const waymarOrigin = point(414, 242), otherTarget = point(450, 240);
const garedOrigin = point(304, 432), garedTarget = point(208, 496);

/** Authored routes, not a general terrain or collision map. Costs belong only to this tutorial. */
const lessons: readonly TutorialLesson[] = Object.freeze([
  Object.freeze({ id: "approach", title: "Movement, Back and Wait", passageIndex: 5, actor: "will",
    origin: willOrigin, target: willTarget, movementCost: 5,
    route: Object.freeze([willOrigin, point(368, 400), point(368, 368), point(368, 336), point(368, 304), willTarget]) }),
  Object.freeze({ id: "clash", title: "Forecast and commit an attack", passageIndex: 16, actor: "waymar",
    origin: waymarOrigin, target: otherTarget, movementCost: 0, route: Object.freeze([]) }),
  Object.freeze({ id: "endTurn", title: "End the player phase", passageIndex: 17, actor: "waymar",
    origin: waymarOrigin, target: otherTarget, movementCost: 0, route: Object.freeze([]) }),
  Object.freeze({ id: "escape", title: "Reach the escape objective", passageIndex: 27, actor: "gared",
    origin: garedOrigin, target: garedTarget, movementCost: 5,
    route: Object.freeze([garedOrigin, point(240, 464), garedTarget]) })
]);

const completion: Readonly<Record<TutorialLessonId, number>> = { approach: 2, clash: 1, endTurn: 1, escape: 1 };

function requireTutorial(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function validateProgressShape(value: unknown): asserts value is TutorialProgress {
  requireTutorial(value !== null && typeof value === "object" && !Array.isArray(value), "Tutorial progress must be an object.");
  const prototype = Object.getPrototypeOf(value);
  requireTutorial(prototype === Object.prototype || prototype === null, "Tutorial progress must be a plain object.");
  const progress = value as Record<string, unknown>;
  const keys = Object.keys(completion) as TutorialLessonId[];
  requireTutorial(Reflect.ownKeys(progress).length === keys.length && keys.every(key => Object.hasOwn(progress, key)),
    "Tutorial progress contains missing or unsupported fields.");
  for (const key of keys) requireTutorial(typeof progress[key] === "number" && Number.isInteger(progress[key]) &&
    Number(progress[key]) >= 0 && Number(progress[key]) <= completion[key], "Tutorial progress contains an invalid milestone.");
  requireTutorial(progress.clash === 0 || progress.approach === 2, "The attack lesson requires committed movement practice.");
  requireTutorial(progress.endTurn === 0 || progress.clash === 1, "Ending the turn requires the committed attack.");
  requireTutorial(progress.escape === 0 || progress.endTurn === 1, "The escape lesson requires the earlier lessons.");
}

export function initialTutorialProgress(): TutorialProgress { return { approach: 0, clash: 0, endTurn: 0, escape: 0 }; }

export function createTutorialState(progress: TutorialProgress = initialTutorialProgress()): TutorialState {
  validateProgressShape(progress);
  return { progress: { ...progress }, selectedActor: null, preview: null };
}

export function lessonForPassage(index: number): TutorialLesson | null {
  assertPassageIndex(index);
  return lessons.find(lesson => lesson.passageIndex === index) ?? null;
}

/** Validates a tutorial checkpoint, not proof that an editable browser save was earned. */
export function validateTutorialProgress(value: unknown, passageIndex: number): asserts value is TutorialProgress {
  assertPassageIndex(passageIndex);
  validateProgressShape(value);
  for (const lesson of lessons) {
    if (lesson.passageIndex < passageIndex)
      requireTutorial(value[lesson.id] === completion[lesson.id], "An earlier tutorial lesson has not been completed.");
    if (lesson.passageIndex > passageIndex)
      requireTutorial(value[lesson.id] === 0, "Tutorial progress contains a future lesson outcome.");
  }
}

export function canLeaveTutorial(index: number, progress: TutorialProgress): boolean {
  validateTutorialProgress(progress, index);
  const lesson = lessonForPassage(index);
  return lesson === null || progress[lesson.id] === completion[lesson.id];
}

/** Previous reconstructs the reached lesson from its beginning and removes every future milestone. */
export function rewindTutorialProgress(progress: TutorialProgress, toIndex: number): TutorialProgress {
  assertPassageIndex(toIndex);
  validateProgressShape(progress);
  const next = { ...progress };
  for (const lesson of lessons) if (lesson.passageIndex >= toIndex) next[lesson.id] = 0;
  validateTutorialProgress(next, toIndex);
  return next;
}

function samePoint(value: unknown, expected: TutorialPoint): boolean {
  return Array.isArray(value) && value.length === 2 && value[0] === expected[0] && value[1] === expected[1];
}

function committed(state: TutorialState, id: TutorialLessonId): TutorialState {
  return createTutorialState({ ...state.progress, [id]: completion[id] } as TutorialProgress);
}

function isCommit(action: TutorialAction, lesson: TutorialLesson): boolean {
  return action.type === ({ approach: "wait", clash: "confirm-attack", endTurn: "confirm-end-turn", escape: "escape" } as const)[lesson.id];
}

/** Pure, atomic lesson reducer. The host plays staging only after a successful commitment. */
export function applyTutorialAction(state: TutorialState, index: number, action: TutorialAction): TutorialState {
  validateTutorialProgress(state.progress, index);
  const lesson = lessonForPassage(index);
  requireTutorial(lesson, "There is no player tutorial action at this passage.");
  if (state.progress[lesson.id] === completion[lesson.id]) {
    if (isCommit(action, lesson) || action.type === "back") return state;
    throw new Error("This action is already committed. Continue the story or revisit the lesson.");
  }
  switch (action.type) {
    case "select":
      requireTutorial(lesson.id !== "endTurn" && action.actor === lesson.actor, "Select the actor for this lesson.");
      return { progress: { ...state.progress }, selectedActor: action.actor, preview: null };
    case "preview-move":
      requireTutorial(lesson.id === "approach" || lesson.id === "escape", "This lesson does not allow movement.");
      requireTutorial(state.selectedActor === lesson.actor, "Select the actor before previewing movement.");
      requireTutorial(samePoint(action.target, lesson.target), "Choose the authored route destination.");
      return { progress: { ...state.progress }, selectedActor: state.selectedActor,
        preview: { type: "move", target: point(lesson.target[0], lesson.target[1]) } };
    case "target":
      requireTutorial(lesson.id === "clash" && state.selectedActor === "waymar" && action.target === "other",
        "Select Waymar and target the Other to view the forecast.");
      return { progress: { ...state.progress }, selectedActor: "waymar", preview: { type: "attack", target: "other" } };
    case "back": {
      if (state.preview === null && state.selectedActor === null) return state;
      const progress = { ...state.progress };
      if (lesson.id === "approach" && state.preview?.type === "move") progress.approach = 1;
      return { progress, selectedActor: state.preview === null ? null : state.selectedActor, preview: null };
    }
    case "wait":
      requireTutorial(lesson.id === "approach", "Wait belongs to the movement lesson.");
      requireTutorial(state.progress.approach === 1, "Use Back on the first movement preview before committing.");
      requireTutorial(state.selectedActor === "will" && state.preview?.type === "move" && samePoint(state.preview.target, lesson.target),
        "Preview Will's route before confirming Wait.");
      return committed(state, "approach");
    case "confirm-attack":
      requireTutorial(lesson.id === "clash" && state.selectedActor === "waymar" && state.preview?.type === "attack" && state.preview.target === "other",
        "View Waymar's forecast before confirming the attack.");
      return committed(state, "clash");
    case "confirm-end-turn":
      requireTutorial(lesson.id === "endTurn" && state.progress.clash === 1, "Commit Waymar's attack before ending the player phase.");
      return committed(state, "endTurn");
    case "escape":
      requireTutorial(lesson.id === "escape" && state.selectedActor === "gared" && state.preview?.type === "move" && samePoint(state.preview.target, lesson.target),
        "Preview Gared's route before confirming Escape.");
      return committed(state, "escape");
    default:
      throw new Error("This tutorial action is not supported.");
  }
}
