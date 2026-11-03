import type { PrologueGame } from "./scene";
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

/** The map buttons and the panel use the same player commands as canvas input. */
export function createTutorialUI(options: TutorialUIOptions) {
  let frame = 0;
  let disposed = false;
  const anchors: { button: HTMLButtonElement; x: number; y: number }[] = [];
  const { panel, map } = options;
  function text(value: string, id?: string) {
    const node = document.createElement("p"); node.textContent = value; if (id) node.id = id; panel.append(node); return node;
  }
  function button(label: string, id: string, action: () => void, disabled = false) {
    const node = document.createElement("button"); node.type = "button"; node.textContent = label; node.id = id;
    node.disabled = disabled || options.isPaused(); node.addEventListener("click", action); panel.append(node); return node;
  }
  function mapButton(label: string, symbol: string, x: number, y: number, action: () => void) {
    const node = document.createElement("button"); node.type = "button"; node.className = "tutorial-map-target";
    node.dataset.tutorialTarget = symbol === "◆" ? "destination" : symbol.toLowerCase();
    node.hidden = true;
    node.setAttribute("aria-label", label); node.textContent = symbol; node.disabled = options.isPaused();
    node.addEventListener("click", action); map.append(node); anchors.push({ button: node, x, y });
  }
  function positionTargets() {
    frame = 0;
    if (disposed) return;
    const rect = map.getBoundingClientRect();
    for (const anchor of anchors) {
      const point = options.getGame()?.projectWorld(anchor.x, anchor.y);
      anchor.button.hidden = !point;
      if (point) { anchor.button.style.left = `${point.x - rect.left}px`; anchor.button.style.top = `${point.y - rect.top}px`; }
    }
    if (anchors.length) frame = requestAnimationFrame(positionTargets);
  }
  function render() {
    cancelAnimationFrame(frame); frame = 0; anchors.length = 0;
    panel.replaceChildren(); map.replaceChildren();
    const state = options.getState(), index = options.getIndex();
    const lesson = lessonForPassage(index);
    panel.hidden = !lesson;
    document.body.dataset.tutorialLesson = lesson?.id ?? "none";
    const complete = canLeaveTutorial(index, state.progress);
    document.body.dataset.tutorialComplete = String(complete);
    if (!lesson) { options.getGame()?.setTutorialView(null); return; }
    const holding = !complete;
    panel.dataset.lesson = lesson.id; panel.dataset.complete = String(complete);
    const heading = document.createElement("h3"); heading.textContent = `Tutorial · ${lesson.title}`; panel.append(heading);
    const count = { approach: 1, clash: 2, endTurn: 3, escape: 4 }[lesson.id];
    text(`Lesson ${count} of 4`, "tutorial-progress");
    const selected = state.selectedActor;
    const movePreview = state.preview?.type === "move";
    const attackPreview = state.preview?.type === "attack";
    const names = { will: "Will", waymar: "Waymar", gared: "Gared" };
    const name = names[lesson.actor];
    const guidance = complete ? (lesson.id === "escape" ? "Escape committed. Gared follows the south trail; continue when he has left the forest." : "Action committed. Watch it finish, then continue the story.") :
      lesson.id === "approach" ? (!selected ? "Select Will on the map or below. Follow the blue route to the ridge." : !movePreview ? "Preview the ridge route. It uses all 5 movement points." : state.progress.approach === 0 ? "The pale figure is a preview. Choose Back to cancel it; Will will stay where he is." : "Preview again, then choose Wait. Wait commits the move and ends Will's action together.") :
      lesson.id === "clash" ? (!selected ? "Select Waymar, then target the Other to inspect the forecast before committing." : !attackPreview ? "Target the Other. Reading a forecast does not spend Waymar's action." : "The Other will parry this strike. Back cancels the forecast; Confirm attack commits Waymar's action.") :
      lesson.id === "endTurn" ? "Waymar has spent his action. End the player phase to let the enemy respond; you can cancel before confirming." :
      !selected ? "Select Gared. The blue marker is the south-trail escape objective." : !movePreview ? "Preview the 5-point route to the exit. Gared has not moved yet." : "Choose Escape to commit movement and the objective together. Back cancels the preview.";
    text(guidance, "tutorial-guidance");
    const status = text(complete || lesson.id === "endTurn" ? `${name}: action spent` : `${name}: action ready`, "tutorial-action-state");
    status.dataset.spent = String(complete || lesson.id === "endTurn");
    if (lesson.movementCost) text(complete ? "Movement budget: 5 · Spent: 5 · Remaining: 0" : `Movement budget: 5 · Preview cost: ${movePreview ? 5 : 0} · Remaining after preview: ${movePreview ? 0 : 5}`, "tutorial-movement-budget");
    if (lesson.id === "clash" && attackPreview) {
      const forecast = text("Waymar → Other · Expected result: parry · No damage in this opening clash · Confirming ends Waymar's action.", "tutorial-forecast");
      forecast.dataset.outcome = "parry";
    }
    if (complete && lesson.id === "clash") text("The Other parried. Waymar's action is spent; the player phase ends only when you choose to end it.", "tutorial-resolution");
    if (!complete) {
      const act = (action: TutorialAction) => () => options.onAction(action);
      if (lesson.id !== "endTurn") {
        button(`Select ${name}`, "tutorial-select", act({ type: "select", actor: lesson.actor }));
        if (!selected) mapButton(`${name} on the map`, name, lesson.origin[0], lesson.origin[1] - 20, act({ type: "select", actor: lesson.actor }));
      }
      if (lesson.id === "approach" || lesson.id === "escape") {
        const label = lesson.id === "approach" ? "Preview ridge route" : "Preview south trail";
        button(label, "tutorial-preview-move", act({ type: "preview-move", target: lesson.target }), selected !== lesson.actor);
        if (selected === lesson.actor && !movePreview) mapButton(lesson.id === "approach" ? "Preview ridge destination" : "Preview south exit", "◆", ...lesson.target, act({ type: "preview-move", target: lesson.target }));
        if (lesson.id === "approach") button("Wait", "tutorial-wait", act({ type: "wait" }), !movePreview || state.progress.approach !== 1);
        else button("Escape", "tutorial-escape", act({ type: "escape" }), !movePreview);
      }
      if (lesson.id === "clash") {
        button("Target the Other", "tutorial-target", act({ type: "target", target: "other" }), selected !== "waymar");
        if (selected === "waymar" && !attackPreview) mapButton("Other on the map", "Other", lesson.target[0], lesson.target[1] - 20, act({ type: "target", target: "other" }));
        button("Confirm attack", "tutorial-confirm-attack", act({ type: "confirm-attack" }), !attackPreview);
      }
      if (lesson.id === "endTurn") button("End player phase", "tutorial-end-turn", options.onEndTurn);
      else button("Back", "tutorial-back", act({ type: "back" }), !selected && !state.preview);
    }
    options.getGame()?.setTutorialView({
      hold: holding,
      ...(holding && selected ? { selected } : {}),
      ...(holding && state.preview?.type === "move" ? { preview: { actor: lesson.actor, x: state.preview.target[0], y: state.preview.target[1] } } : {}),
      ...(holding && lesson.movementCost ? { route: lesson.route, markers: [{ id: "destination", x: lesson.target[0], y: lesson.target[1] }] } : {})
    });
    if (anchors.length) frame = requestAnimationFrame(positionTargets);
  }
  return { render, destroy() { disposed = true; cancelAnimationFrame(frame); anchors.length = 0; } };
}
