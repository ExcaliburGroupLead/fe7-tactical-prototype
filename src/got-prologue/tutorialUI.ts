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
  const narrow = window.matchMedia("(max-width: 600px)");
  function resetPosition() {
    for (const property of ["left", "top", "right"]) panel.style.removeProperty(property);
    delete panel.dataset.forecastDock;
  }
  function place(left: number, top: number) {
    panel.style.left = `${left}px`; panel.style.top = `${top}px`; panel.style.right = "auto";
  }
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
    const game = options.getGame();
    for (const anchor of anchors) {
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
    if (panel.dataset.forecastOpen === "true") {
      resetPosition();
      if (narrow.matches) {
        // Positions in the iframe viewport must be converted into the panel's
        // containing block, not into the inset map bounds used by map buttons.
        const host = panel.offsetParent?.getBoundingClientRect();
        const canvas = document.querySelector("#prologue-canvas canvas")?.getBoundingClientRect();
        if (!host || !canvas?.height) return;
        const getRect = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
        const legend = getRect(".unit-legend");
        const dialogue = getRect("#story-controls");
        const phase = getRect("#tutorial-phase");
        const masthead = getRect(".masthead");
        const chapter = getRect(".scene-heading");
        const bottom = Math.min(legend?.top ?? host.bottom, dialogue?.top ?? host.bottom);
        const top = Math.max(chapter?.bottom ?? host.top, masthead?.bottom ?? host.top) + 6;
        panel.dataset.forecastDock = "wide";
        const { height } = panel.getBoundingClientRect();
        const below = canvas.bottom + 6;
        const above = Math.max(top, (phase?.bottom ?? top) + 6);
        if (below + height <= bottom - 6) {
          place(8, below - host.top);
          return;
        }
        if (above + height <= canvas.top - 6) {
          place(8, above - host.top);
          return;
        }
        delete panel.dataset.forecastDock;
        const compact = panel.getBoundingClientRect();
        const outlines = (game?.tutorialOutlineRects() ?? []).map(actor => ({
          left: actor.left - host.left - 6, top: actor.top - host.top - 6, width: actor.width + 12, height: actor.height + 12,
        }));
        if (phase?.height) outlines.push({left:phase.left-host.left,top:phase.top-host.top,width:phase.width,height:phase.height});
        const position = placeTutorialPanel(host.width, bottom - host.top,
          {left:compact.left-host.left,top:compact.top-host.top,width:compact.width,height:compact.height}, outlines, top - host.top);
        place(position.left, position.top);
      }
      return;
    }
    if (targets.length) {
      const bounds=panel.getBoundingClientRect();
      const dialogue=document.querySelector<HTMLElement>("#story-controls")?.getBoundingClientRect();
      const position=placeTutorialPanel(rect.width,(dialogue?.top??rect.bottom)-rect.top,{left:bounds.left-rect.left,top:bounds.top-rect.top,width:bounds.width,height:bounds.height},targets);
      place(position.left, position.top);
    }
    if (anchors.length) frame = requestAnimationFrame(positionTargets);
  }
  const resize = new ResizeObserver(queueForecast);
  resize.observe(map);
  const canvasLayout = new MutationObserver(queueForecast);
  function observeForecastCanvas() {
    canvasLayout.disconnect();
    const canvas = document.querySelector("#prologue-canvas canvas");
    if (canvas) canvasLayout.observe(canvas, {attributes:true,attributeFilter:["style","width","height"]});
  }
  narrow.addEventListener("change", queueForecast);
  function queueForecast() {
    if (!disposed && panel.dataset.forecastOpen === "true" && !frame)
      frame = requestAnimationFrame(positionTargets);
  }
  // DOM nodes are rebuilt from the reducer. Keep a logical focus key rather
  // than retaining a detached node across an action or the pause dialog.
  function focusKey() {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !active.matches(":focus-visible")) return null;
    if (map.contains(active) && active.dataset.tutorialTarget) return `target:${active.dataset.tutorialTarget}`;
    if (panel.contains(active) && active.id) return `panel:${active.id}`;
    return null;
  }
  function restoreFocus(key: string, preferMap = false) {
    if (disposed || panel.hidden || options.isPaused()) return;
    const same = key.startsWith("target:")
      ? anchors.find(anchor => anchor.button.dataset.tutorialTarget === key.slice(7))?.button
      : Array.from(panel.querySelectorAll<HTMLElement>("[id]")).find(node => node.id === key.slice(6));
    const forecast = panel.querySelector<HTMLElement>("#tutorial-forecast");
    const heading = panel.querySelector<HTMLElement>("#tutorial-focus-heading");
    const next = anchors[0]?.button;
    if (frame && anchors.length) { cancelAnimationFrame(frame); positionTargets(); }
    const canFocus = (node: HTMLElement | null | undefined): node is HTMLElement =>
      !!node && !node.hidden && (!(node instanceof HTMLButtonElement) || !node.disabled);
    // A newly opened forecast is information, not implicit confirmation.
    // Its summary precedes Attack and Back in the normal Tab order.
    // The semantic lesson heading is deliberately tabindex=-1. In a narrow
    // open forecast it is visually clipped; never restore programmatic focus
    // to that heading while the visible, non-committing summary is available.
    const sameVisible = same === heading && forecast ? undefined : same;
    const fallbackHeading = forecast ? undefined : heading;
    const target = (preferMap ? [next, sameVisible, forecast, fallbackHeading] :
      [sameVisible, forecast, next, fallbackHeading]).find(canFocus);
    target?.focus({ preventScroll: true });
  }
  function render() {
    if (disposed) return;
    const focused = focusKey();
    const returningFromPreview = focused === "panel:tutorial-back" &&
      !!panel.querySelector("#tutorial-forecast, #tutorial-wait, #tutorial-escape");
    cancelAnimationFrame(frame); frame = 0; anchors.length = 0;
    panel.replaceChildren(); map.replaceChildren();
    resetPosition(); delete panel.dataset.forecastOpen; canvasLayout.disconnect();
    const state = options.getState(), index = options.getIndex();
    const lesson = lessonForPassage(index);
    panel.hidden = !lesson;
    document.body.dataset.tutorialLesson = lesson?.id ?? "none";
    const complete = canLeaveTutorial(index, state.progress);
    document.body.dataset.tutorialComplete = String(complete);
    if (!lesson) { options.getGame()?.setTutorialView(null); return; }
    panel.dataset.lesson = lesson.id; panel.dataset.complete = String(complete);
    const heading = document.createElement("h3"); heading.textContent = lesson.title;
    heading.id = "tutorial-focus-heading"; heading.tabIndex = -1; panel.append(heading);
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
      forecast.dataset.outcome = "parry"; forecast.tabIndex = -1;
      panel.dataset.forecastOpen = "true";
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
    if (panel.dataset.forecastOpen === "true") { observeForecastCanvas(); positionTargets(); }
    else if (anchors.length) frame = requestAnimationFrame(positionTargets);
    if (focused) restoreFocus(focused, returningFromPreview);
  }
  return { render, focusKey, restoreFocus, destroy() { disposed = true; cancelAnimationFrame(frame); resize.disconnect(); canvasLayout.disconnect(); narrow.removeEventListener("change", queueForecast); anchors.length = 0; } };
}

