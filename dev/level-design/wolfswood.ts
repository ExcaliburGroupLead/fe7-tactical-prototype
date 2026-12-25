import { createTacticalBoardAccess } from "../../src/got-story/tacticalBoardAccessibility";
import { BattleController } from "../../src/battleController";
import { createWolfswoodRecon } from "../../src/content/storyLevels/wolfswoodRecon";
import { reachableTiles } from "../../src/rules/movement";
import { distance, positionKey } from "../../src/rules/stats";
import type { Position } from "../../src/rules/types";

if (import.meta.env.DEV) boot();

function boot() {
  const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const play = get("play"), grid = get("board"), status = get("status");
  const back = get<HTMLButtonElement>("back"), wait = get<HTMLButtonElement>("wait");
  const inspect = get<HTMLButtonElement>("inspect"), reset = get<HTMLButtonElement>("reset");
  const controller = new BattleController(createWolfswoodRecon);
  const tiles = new Map<string, { point: Position; element: HTMLButtonElement }>();
  const boardAccess = createTacticalBoardAccess(grid, get("commands"));
  const symbols = { forest: "♣", plains: "·", wall: "■" } as Record<string, string>;
  const coord = ({ x, y }: Position) => `${String.fromCharCode(65 + x)}${y + 1}`;
  const isObjective = (point: Position) => controller.state.objective.type === "seize" && distance(point, controller.state.objective.tile) === 0;

  grid.style.gridTemplateColumns = `repeat(${controller.state.map.width}, minmax(0, 1fr))`;
  controller.state.map.tiles.forEach((row, y) => row.forEach((_tile, x) => {
    const point = { x, y }, element = document.createElement("button");
    element.type = "button";
    element.dataset.tile = coord(point);
    element.addEventListener("click", () => {
      if (element.disabled || element.getAttribute("aria-disabled") === "true") return;
      controller.clickTile(point);
      render();
      if (controller.mode === "command") (inspect.disabled ? wait : inspect).focus();
    });
    grid.append(element);
    tiles.set(positionKey(point), { point, element });
  }));

  back.addEventListener("click", () => { controller.cancel(); render(); focusScout(); });
  wait.addEventListener("click", () => { controller.execute({ type: "wait", unitId: "scout" }); render(); focusScout(); });
  inspect.addEventListener("click", () => { controller.execute({ type: "seize", unitId: "scout" }); render(); reset.focus(); });
  reset.addEventListener("click", () => { controller.restart(); render(); focusScout(); });
  get("unavailable").hidden = true;
  play.hidden = false;
  render();

  function focusScout() { tiles.get(positionKey(controller.state.units.scout.position))?.element.focus(); }

  function render() {
    const { mode, state, finished } = controller;
    const scout = state.units.scout;
    const reachable = mode === "move" ? reachableTiles(state, scout.id) : new Map();
    for (const [key, { point, element }] of tiles) {
      const terrain = state.map.tiles[point.y][point.x].terrainId;
      const here = distance(point, scout.position) === 0, goal = isObjective(point);
      const allowed = !finished && (mode === "idle" ? here : mode === "move" && reachable.has(key));
      element.className = [terrain, here ? "scout" : "", goal ? "objective" : "", mode === "move" && allowed ? "reachable" : ""].join(" ");
      element.textContent = here ? "S" : goal ? "◇" : symbols[terrain];
      element.setAttribute("aria-label", [coord(point), terrain, here ? "Scout" : "", goal ? "clearing" : "", mode === "move" && allowed ? "reachable" : ""].filter(Boolean).join(", "));
      element.setAttribute("aria-disabled", String(!allowed));
      element.disabled = !allowed;
    }
    boardAccess.sync();
    back.disabled = finished || (mode !== "command" && mode !== "move");
    wait.disabled = finished || mode !== "command";
    inspect.disabled = finished || mode !== "command" || !isObjective(scout.position);
    status.textContent = finished ? `Clearing inspected on turn ${state.turn}.` :
      `Turn ${state.turn} · Scout at ${coord(scout.position)} · ${mode === "idle" ? "Select scout." : mode === "move" ? "Choose a reachable tile." : "Choose a command."}`;
  }
}
