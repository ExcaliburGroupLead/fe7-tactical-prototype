import { createTacticalBoardAccess } from "../../src/got-story/tacticalBoardAccessibility";
import { BattleController } from "../../src/battleController";
import { acknowledgeTacticalTowerExchange, TACTICAL_TOWER_UNIT_ID, TACTICAL_TOWER_WINDOW, tacticalTowerMode } from "../../src/got-secrets/tacticalTower";
import { EXCHANGES } from "../../src/got-secrets/story";
import { reachableTiles } from "../../src/rules/movement";
import { distance, positionKey } from "../../src/rules/stats";
import type { Position } from "../../src/rules/types";
import { createComparisonTower, HANDHOLD, type TowerLayout } from "./winterfell-comparison";

if (import.meta.env.DEV) boot();

function boot() {
  const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
  const play = get("play"), grid = get("board"), status = get("status");
  const original = get<HTMLButtonElement>("original"), handhold = get<HTMLButtonElement>("handhold");
  const back = get<HTMLButtonElement>("back"), wait = get<HTMLButtonElement>("wait");
  const listen = get<HTMLButtonElement>("listen"), reset = get<HTMLButtonElement>("reset");
  const exchange = get("exchange"), spoken = get("spoken"), exchangeHeading = get("exchange-heading");
  const acknowledge = get<HTMLButtonElement>("acknowledge");
  let layout: TowerLayout = "original";
  let events = { heard: 0 };
  const bran = TACTICAL_TOWER_UNIT_ID;
  const controller = new BattleController(() => createComparisonTower(layout));
  const tiles = new Map<string, { point: Position; element: HTMLButtonElement }>();
  const boardAccess = createTacticalBoardAccess(grid, get("commands"));
  const coord = ({ x, y }: Position) => `${String.fromCharCode(65 + x)}${y + 1}`;
  const nearWindow = (point: Position) => distance(point, TACTICAL_TOWER_WINDOW) === 0;

  grid.style.gridTemplateColumns = `repeat(${controller.state.map.width}, minmax(0, 1fr))`;
  controller.state.map.tiles.forEach((row, y) => row.forEach((_tile, x) => {
    const point = { x, y }, element = document.createElement("button");
    element.type = "button";
    element.dataset.tile = coord(point);
    element.addEventListener("click", event => {
      if (element.disabled || element.getAttribute("aria-disabled") === "true") return;
      controller.clickTile(point);
      render();
      if (event.detail === 0 && controller.mode === "command") {
        (nearWindow(controller.state.units[bran].position) ? listen : wait).focus();
      }
    });
    grid.append(element);
    tiles.set(positionKey(point), { point, element });
  }));

  original.addEventListener("click", () => switchLayout("original"));
  handhold.addEventListener("click", () => switchLayout("handhold"));
  back.addEventListener("click", () => { controller.cancel(); render(); focusBran(); });
  wait.addEventListener("click", () => { controller.execute({ type: "wait", unitId: bran }); render(); focusBran(); });
  listen.addEventListener("click", () => { controller.execute({ type: "seize", unitId: bran }); render(); acknowledge.focus(); });
  acknowledge.addEventListener("click", () => {
    if (tacticalTowerMode(controller.state, events) !== "listening") return;
    events = acknowledgeTacticalTowerExchange(controller.state, events, events.heard);
    render();
    if (events.heard === EXCHANGES.length) reset.focus();
  });
  reset.addEventListener("click", () => { restart(); focusBran(); });
  get("unavailable").hidden = true;
  play.hidden = false;
  render();

  function focusBran() { tiles.get(positionKey(controller.state.units[bran].position))?.element.focus(); }

  function restart() { controller.restart(); events = { heard: 0 }; render(); }

  function switchLayout(next: TowerLayout) {
    if (layout === next) return;
    layout = next;
    restart();
  }

  function render() {
    const { mode, state } = controller, unit = state.units[bran];
    const storyMode = tacticalTowerMode(state, events);
    const isClimbing = storyMode === "climb";
    const reachable = isClimbing && mode === "move" ? reachableTiles(state, bran) : new Map();
    original.setAttribute("aria-pressed", String(layout === "original"));
    handhold.setAttribute("aria-pressed", String(layout === "handhold"));
    for (const [key, { point, element }] of tiles) {
      const terrain = state.map.tiles[point.y][point.x].terrainId;
      const isHandhold = layout === "handhold" && distance(point, HANDHOLD) === 0;
      const here = distance(point, unit.position) === 0, goal = nearWindow(point);
      const allowed = isClimbing && (mode === "idle" ? here : mode === "move" && reachable.has(key));
      element.className = [terrain, here ? "scout" : "", goal ? "objective" : "", isHandhold ? "handhold" : "", mode === "move" && allowed ? "reachable" : ""].join(" ");
      element.textContent = here ? "B" : goal ? "◇" : isHandhold ? "＋" : terrain === "wall" ? "■" : "·";
      element.setAttribute("aria-label", [coord(point), isHandhold ? "climbable handhold" : terrain, here ? "Bran" : "", goal ? "window" : "", mode === "move" && allowed ? "reachable" : ""].filter(Boolean).join(", "));
      element.setAttribute("aria-disabled", String(!allowed));
      element.disabled = !allowed;
    }
    boardAccess.sync();
    back.disabled = !isClimbing || (mode !== "command" && mode !== "move");
    wait.disabled = !isClimbing || mode !== "command";
    listen.disabled = !isClimbing || mode !== "command" || !nearWindow(unit.position);
    const current = storyMode === "listening" ? EXCHANGES[events.heard] : null;
    exchange.hidden = !current;
    acknowledge.disabled = !current;
    exchangeHeading.textContent = current ? `Exchange ${events.heard + 1} of ${EXCHANGES.length} · ${current.speaker}` : "";
    spoken.textContent = current?.text ?? "";
    acknowledge.textContent = events.heard + 1 === EXCHANGES.length ? "Finish listening" : "Next exchange";
    status.textContent = storyMode === "complete" ? `Climb complete on turn ${state.turn}. Heard all ${EXCHANGES.length} exchanges.` :
      storyMode === "listening" ? `Listen at window committed on turn ${state.turn}. Exchange ${events.heard + 1} of ${EXCHANGES.length}.` :
      `Turn ${state.turn} · Bran at ${coord(unit.position)} · ${mode === "idle" ? "Select Bran." : mode === "move" ? "Choose a reachable tile." : "Choose a command."}`;
  }
}
