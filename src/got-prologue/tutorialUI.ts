import type { PrologueGame } from "./scene";
import { placeTutorialPanel, type TutorialRect } from "./tutorialPresentation";
import { canLeaveTutorial, lessonForPassage, type TutorialAction, type TutorialState } from "./tutorial";

interface TutorialUIOptions {
  panel: HTMLElement;
  map: HTMLElement;
  getState(): TutorialState;
  getIndex(): number;
  getGame(): PrologueGame | null;
  isPaused(): boolean;
  onAction(action: TutorialAction): void;
  onEndTurn(): void;
}

/** Native square map targets and the compact action overlay share one reducer. */
export function createTutorialUI(options: TutorialUIOptions) {
  let frame = 0;
  let disposed = false;
  const anchors: { button: HTMLButtonElement; x: number; y: number; tile: boolean }[] = [];
  const { panel, map } = options;
  function text(value: string, id?: string) {
    const node = document.createElement("p"); node.textContent = value; if (id) node.id = id; panel.append(node); return node;
  }
  function button(label: string, id: string, action: () => void, disabled = false) {
    const node = document.createElement("button"); node.type = "button"; node.textContent = label; node.id = id;
    node.disabled = disabled || options.isPaused(); node.addEventListener("click", action); panel.append(node); return node;
  }
  function mapButton(label: string, symbol: string, x: number, y: number, action: () => void, tile = false) {
    const node = document.createElement("button"); node.type = "button"; node.className = "tutorial-map-target";
    node.dataset.tutorialTarget = tile ? "destination" : symbol.toLowerCase();
    node.dataset.faction = symbol === "Other" ? "enemy" : "player";
    node.hidden = true;
    node.setAttribute("aria-label", label); node.textContent = symbol; node.disabled = options.isPaused();
    node.addEventListener("click", action); map.append(node); anchors.push({ button: node, x, y, tile });
  }
  function positionTargets() {
    frame = 0;
    if (disposed) return;
    const rect = map.getBoundingClientRect();
    const targets: TutorialRect[] = [];
    for (const anchor of anchors) {
      const game = options.getGame();
      const point = game?.projectWorld(anchor.x, anchor.y);
      anchor.button.hidden = !point;
      if (point) {
        targets.push({left:point.x-rect.left-24,top:point.y-rect.top-24,width:48,height:48});
        anchor.button.style.left = `${point.x - rect.left}px`; anchor.button.style.top = `${point.y - rect.top}px`;
        if (anchor.tile) {
          const edge = game?.projectWorld(anchor.x + 32, anchor.y);
          const size = edge ? Math.abs(edge.x - point.x) : 32;
          anchor.button.style.width = `${size}px`; anchor.button.style.height = `${size}px`;
        }
      }
    }
    if (targets.length) {
      const bounds=panel.getBoundingClientRect();
      const dialogue=document.querySelector<HTMLElement>("#story-controls")?.getBoundingClientRect();
      const position=placeTutorialPanel(rect.width,(dialogue?.top??rect.bottom)-rect.top,{left:bounds.left-rect.left,top:bounds.top-rect.top,width:bounds.width,height:bounds.height},targets);
      panel.style.left=`${position.left}px`;panel.style.top=`${position.top}px`;panel.style.right="auto";
    }
    if (anchors.length) frame = requestAnimationFrame(positionTargets);
  }
  function render() {
    cancelAnimationFrame(frame); frame = 0; anchors.length = 0;
    panel.replaceChildren(); map.replaceChildren();
    panel.style.removeProperty("left");panel.style.removeProperty("top");panel.style.removeProperty("right");
    const state = options.getState(), index = options.getIndex();
    const lesson = lessonForPassage(index);
    panel.hidden = !lesson;
    document.body.dataset.tutorialLesson = lesson?.id ?? "none";
    const complete = canLeaveTutorial(index, state.progress);
    document.body.dataset.tutorialComplete = String(complete);
    if (!lesson) { options.getGame()?.setTutorialView(null); return; }
    panel.dataset.lesson = lesson.id; panel.dataset.complete = String(complete);
    const heading = document.createElement("h3"); heading.textContent = lesson.title; panel.append(heading);
    text(`Lesson ${{ approach: 1, clash: 2, endTurn: 3, escape: 4 }[lesson.id]} of 4`, "tutorial-progress");
    const selected = state.selectedActor;
    const move = state.preview?.type === "move";
    const attack = state.preview?.type === "attack";
    const names = { will: "Will", waymar: "Waymar", gared: "Gared" };
    const name = names[lesson.actor];
    const guidance = complete ? (lesson.id === "escape" ? "Gared escapes south." : "Action complete. Tap to continue.") :
      lesson.id === "approach" ? (!selected ? "Select Will, then tap the blue square." : !move ? "Tap the blue square to move Will." : "Wait ends Will’s action. Back returns him to his starting square.") :
      lesson.id === "clash" ? (!selected ? "Select Waymar, then the red enemy." : !attack ? "Tap the Other to see the attack result." : "The Other will parry. Attack commits; Back cancels.") :
      lesson.id === "endTurn" ? "Waymar has acted. End Turn lets the enemy respond." :
      !selected ? "Select Gared, then the blue escape square." : !move ? "Tap the blue square to move to the exit." : "Escape ends the ranging. Back returns to the starting square.";
    text(guidance, "tutorial-guidance");
    const status = text(`${name} · ${complete || lesson.id === "endTurn" ? "Action spent" : "Action ready"}`, "tutorial-action-state");
    status.dataset.spent = String(complete || lesson.id === "endTurn");
    if (lesson.movementCost) text(complete ? "Movement spent: 5 · Remaining: 0" : `Move: ${move ? 5 : 0}/5`, "tutorial-movement-budget");
    if (lesson.id === "clash" && attack) {
      const forecast = text("Waymar → Other · Parry · No damage in this opening clash.", "tutorial-forecast");
      forecast.dataset.outcome = "parry";
    }
    if (complete && lesson.id === "clash") text("The Other parried. Next: End Turn.", "tutorial-resolution");
    if (!complete) {
      const act = (action: TutorialAction) => () => options.onAction(action);
      if (lesson.id !== "endTurn" && !selected)
        mapButton(`${name} on the map`, name, lesson.origin[0], lesson.origin[1] - 20, act({ type: "select", actor: lesson.actor }));
      if ((lesson.id === "approach" || lesson.id === "escape") && selected === lesson.actor) {
        if (!move) mapButton(lesson.id === "approach" ? "Move Will to the blue square" : "Move Gared to the escape square", "◆", ...lesson.target, act({ type: "preview-move", target: lesson.target }), true);
        else if (lesson.id === "approach") button("Wait", "tutorial-wait", act({ type: "wait" }));
        else button("Escape", "tutorial-escape", act({ type: "escape" }));
      }
      if (lesson.id === "clash" && selected === "waymar") {
        if (!attack) mapButton("Other on the map", "Other", lesson.target[0], lesson.target[1] - 20, act({ type: "target", target: "other" }));
        else button("Attack", "tutorial-confirm-attack", act({ type: "confirm-attack" }));
      }
      if (lesson.id === "endTurn") button("End Turn", "tutorial-end-turn", options.onEndTurn);
      else if (selected) button("Back", "tutorial-back", act({ type: "back" }));
    }
    options.getGame()?.setTutorialView({
      hold: !complete,
      ...(!complete && selected ? { selected } : {}),
      ...(!complete && state.preview?.type === "move" ? { preview: { actor: lesson.actor, x: state.preview.target[0], y: state.preview.target[1] } } : {}),
      ...(!complete && lesson.movementCost ? { route: lesson.route, markers: selected && !move ? [{ id: "destination", x: lesson.target[0], y: lesson.target[1] }] : [] } : {})
    });
    if (options.getGame()?.isMoving()) panel.querySelectorAll<HTMLButtonElement>("button:not(#tutorial-back)").forEach(node => node.disabled = true);
    if (anchors.length) frame = requestAnimationFrame(positionTargets);
  }
  return { render, destroy() { disposed = true; cancelAnimationFrame(frame); anchors.length = 0; } };
}
