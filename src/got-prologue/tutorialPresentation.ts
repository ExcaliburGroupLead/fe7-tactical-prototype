import { beatDuration, stageAt, type CastId, type Staging } from "./choreography";
import type { Stage } from "./story";

export interface TutorialView {
  hold: boolean;
  selected?: CastId;
  preview?: { actor: CastId; x: number; y: number };
  settled?: { actor: CastId; x: number; y: number };
  route?: readonly (readonly [number, number])[];
  markers?: readonly { id: string; x: number; y: number; label?: string }[];
}

export interface TutorialActorTarget {
  id: "will" | "waymar" | "gared" | "other";
  x: number;
  y: number;
  visible: boolean;
}

/** Keep a renderer snapshot independent of subsequent UI/reducer updates. */
export function copyTutorialView(view: TutorialView | null): TutorialView | null {
  if (!view) return null;
  return {
    ...view,
    ...(view.preview ? { preview: { ...view.preview } } : {}),
    ...(view.settled ? { settled: { ...view.settled } } : {}),
    ...(view.route ? { route: view.route.map(([x, y]) => [x, y] as const) } : {}),
    ...(view.markers ? { markers: view.markers.map(marker => ({ ...marker })) } : {}),
  };
}

/** An end-turn prompt holds the completed clash; movement/attack prompts hold their starting pose. */
export function tutorialStaging(stage: Stage, line: number, elapsed: number, reduced: boolean, view: TutorialView | null): Staging {
  const heldTime = stage === "duel" && line === 1 ? beatDuration(stage, line) : 0;
  return stageAt(stage, line, view?.hold ? heldTime : elapsed, reduced);
}

/** Hit only the visible authored actors/waypoints, in world coordinates after camera inversion. */
export function tutorialTargetAt(
  point: { x: number; y: number },
  actors: readonly TutorialActorTarget[],
  markers: TutorialView["markers"],
): string | null {
  const marker = markers?.filter(candidate => Math.hypot(point.x - candidate.x, point.y - candidate.y) <= 22)
    .sort((a, b) => Math.hypot(point.x - a.x, point.y - a.y) - Math.hypot(point.x - b.x, point.y - b.y) || a.id.localeCompare(b.id))[0];
  if (marker) return marker.id;
  const actor = actors.filter(candidate => candidate.visible && Math.abs(point.x - candidate.x) <= 20 && point.y >= candidate.y - 44 && point.y <= candidate.y + 8)
    .sort((a, b) => Math.hypot(point.x - a.x, point.y - (a.y - 18)) - Math.hypot(point.x - b.x, point.y - (b.y - 18)) || a.id.localeCompare(b.id))[0];
  return actor?.id ?? null;
}

/** A provisional move takes under half a second and never mutates the save. */
export const TUTORIAL_MOVE_MS = 320;
export function provisionalPosition(view: TutorialView, elapsed: number, reduced = false): { x: number; y: number } | null {
  if (!view.preview) return null;
  const route = view.route;
  if (!route || route.length < 2 || reduced) return { x: view.preview.x, y: view.preview.y };
  const steps = route.length - 1;
  const progress = Math.min(1, Math.max(0, elapsed / TUTORIAL_MOVE_MS)) * steps;
  const index = Math.min(steps - 1, Math.floor(progress));
  const t = progress - index;
  return { x: route[index][0] + (route[index + 1][0] - route[index][0]) * t,
    y: route[index][1] + (route[index + 1][1] - route[index][1]) * t };
}

export interface TutorialRect { left: number; top: number; width: number; height: number }
/** Choose an in-viewport corner that does not sit over the next real input. */
export function placeTutorialPanel(width: number, bottom: number, panel: TutorialRect, targets: readonly TutorialRect[]): { left: number; top: number } {
  const minTop = 56, maxTop = Math.max(minTop, bottom - panel.height - 8);
  const lefts = [panel.left, 8, Math.max(8, width - panel.width - 8)];
  const tops = [panel.top, minTop, maxTop, ...targets.flatMap(target => [target.top - panel.height - 12, target.top + target.height + 12])];
  let best = {left:panel.left, top:panel.top}, bestScore = Infinity;
  for (const x of lefts) for (const y of tops) {
    const left = Math.max(0, Math.min(width - panel.width, x));
    const top = Math.max(minTop, Math.min(maxTop, y));
    const overlap = targets.reduce((area,target) => area + Math.max(0,Math.min(left+panel.width,target.left+target.width)-Math.max(left,target.left)) *
      Math.max(0,Math.min(top+panel.height,target.top+target.height)-Math.max(top,target.top)),0);
    const score=overlap*10000+Math.abs(left-panel.left)+Math.abs(top-panel.top);
    if(score<bestScore){bestScore=score;best={left,top};}
  }
  return best;
}
