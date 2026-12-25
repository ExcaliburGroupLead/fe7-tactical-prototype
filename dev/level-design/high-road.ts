import { createTacticalBoardAccess } from "../../src/got-story/tacticalBoardAccessibility";
import { reachableTiles } from "../../src/rules/movement";
import { canControl, positionKey, unitAt } from "../../src/rules/stats";
import type { Position } from "../../src/rules/types";
import { HIGH_ROAD_EXIT, HIGH_ROAD_PARTY, HighRoadEscape } from "./high-road-scenario";

if (import.meta.env.DEV) boot();

function boot() {
  const scenario = new HighRoadEscape();
  const battle = scenario.battle;
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const grid = get("board");
  const buttons = new Map<string, HTMLButtonElement>();
  const boardAccess = createTacticalBoardAccess(grid, get("commands"));
  const status = get("status");
  const forecast = get("forecast");
  const commands = ["back", "wait", "attack", "escape", "confirm", "end", "reset"] as const;
  type Command = typeof commands[number];
  const key = (x: number, y: number) => `${String.fromCharCode(65 + x)}${y + 1}`;
  const token: Record<string, string> = { traveler: "C", escort: "B", axe: "T", bow: "M" };
  let note = "";
  let recorded = "";

  grid.style.gridTemplateColumns = `repeat(${battle.state.map.width}, minmax(0, 1fr))`;
  battle.state.map.tiles.forEach((row, y) => row.forEach((_tile, x) => {
    const el = document.createElement("button");
    el.type = "button";
    el.dataset.tile = key(x, y);
    el.addEventListener("click", () => {
      if (el.disabled || el.getAttribute("aria-disabled") !== "false") return;
      run(() => { battle.clickTile({ x, y }); });
      if (battle.mode === "command") get(scenario.canEscape() ? "escape" : "wait").focus();
      else if (battle.mode === "forecast") get("confirm").focus();
    });
    grid.append(el);
    buttons.set(positionKey({ x, y }), el);
  }));

  const actions: Record<Command, () => void> = {
    back: () => battle.cancel(),
    wait: () => { const atExit = scenario.canEscape(); const name = battle.state.units[battle.selectedId!].name;
      battle.execute({ type: "wait", unitId: battle.selectedId! });
      if (atExit) note = `${name} spent their action and still blocks the exit. Escape on their next available turn.`;
    },
    attack: () => battle.chooseWeapon(battle.state.units[battle.selectedId!].equippedItemId!),
    escape: () => scenario.escape(),
    confirm: () => {
      const result = battle.confirmCombat();
      recorded = result.kind === "combat" ? result.rounds.map(round => {
        const name = battle.state.units[round.actorId]?.name ?? "Unit";
        return round.hit ? `${name} dealt ${round.damage} damage${round.critical ? " (critical)" : ""}.` : `${name} missed.`;
      }).join(" ") : "";
    },
    end: () => battle.endPhase(),
    reset: () => { scenario.reset(); recorded = ""; },
  };
  for (const command of commands) get<HTMLButtonElement>(command).addEventListener("click", () => {
    if (scenario.outcome() !== "in-progress" && command !== "reset") return;
    run(actions[command]);
    if (scenario.outcome() !== "in-progress") get("reset").focus();
    else if (battle.mode === "move" || battle.mode === "target" || battle.mode === "idle") {
      const selected = battle.selectedId && battle.state.units[battle.selectedId];
      const next = selected && buttons.get(positionKey(selected.position))?.getAttribute("aria-disabled") === "false"
        ? buttons.get(positionKey(selected.position)) : grid.querySelector<HTMLElement>('button[aria-disabled="false"]');
      if (next) next.focus();
      // No legal target: follow the status prompt rather than leaving focus
      // on a disabled Attack button (or the document body).
      else if (battle.mode === "target" && !get<HTMLButtonElement>("back").disabled) get("back").focus();
    }
  });

  get("unavailable").hidden = true;
  get("play").hidden = false;
  render();

  function run(action: () => void): void {
    note = "";
    try {
      action();
      for (let i = 0; i < 16 && battle.state.phase !== "player" && scenario.outcome() === "in-progress"; i++) battle.enemyStep();
    } catch (err) { note = err instanceof Error ? err.message : "Command not available."; }
    render();
  }

  function render(): void {
    const { state, selectedId, mode } = battle;
    const active = scenario.outcome() === "in-progress" && state.phase === "player";
    const move = active && mode === "move" && selectedId ? reachableTiles(state, selectedId) : new Map();
    const targets = active && mode === "target" ? battle.targets() : [];
    const selected = selectedId ? state.units[selectedId] : undefined;
    state.map.tiles.forEach((row, y) => row.forEach((tile, x) => {
      const point: Position = { x, y };
      const el = buttons.get(positionKey(point))!;
      const u = unitAt(state, point);
      const exit = x === HIGH_ROAD_EXIT.x && y === HIGH_ROAD_EXIT.y;
      const reachable = move.has(positionKey(point));
      const target = !!u && targets.includes(u.id);
      const support = u?.id === "bow"; // Morrec is chapter-only support, but remains player-controlled.
      const forecastTarget = mode === "forecast" && u?.id === battle.targetId;
      const allowed = active && ((mode === "idle" && !!u && u.faction === "player" && canControl(u)) || reachable || target);
      el.textContent = u ? (token[u.id] ?? "R") : exit ? "X" : tile.terrainId === "forest" ? "♣" : tile.terrainId === "wall" ? "#" : "·";
      el.className = [tile.terrainId, exit ? "exit" : "", u ? `unit-${u.faction}` : "", support ? "unit-support" : "", u?.hasActed ? "spent" : "",
        reachable ? "reachable" : "", target ? "target" : "", forecastTarget ? "forecast-target" : ""].filter(Boolean).join(" ");
      el.setAttribute("aria-label", [key(x, y), exit ? "Exit" : tile.terrainId,
        u ? `${u.name}, HP ${u.stats.hp}` : "", support ? "Chapter support · Must escape" : "", reachable ? "reachable" : "", target ? "attack target" : "", forecastTarget ? "forecast defender" : ""].filter(Boolean).join(", "));
      el.setAttribute("aria-disabled", String(!allowed));
      el.disabled = !allowed;
    }));
    boardAccess.sync();
    const set = (id: Command, enabled: boolean) => { get<HTMLButtonElement>(id).disabled = !enabled; };
    set("back", active && mode !== "idle");
    set("wait", active && mode === "command");
    const item = selected?.equippedItemId ? state.itemInstances[selected.equippedItemId] : undefined;
    set("attack", active && mode === "command" && !!item && item.uses > 0);
    const canEscape = scenario.canEscape();
    set("escape", canEscape);
    set("confirm", active && mode === "forecast");
    set("end", active && mode === "idle");
    const f = battle.forecast();
    forecast.hidden = !f;
    get("play").classList.toggle("forecast-open", !!f);
    forecast.replaceChildren();
    if (f) {
      const range = document.createElement("p");
      range.textContent = `Combat forecast · Range ${f.range}`;
      forecast.append(range);
      const addSide = (name: string, side: typeof f.attacker, strikes: boolean) => {
        const row = document.createElement("p");
        const label = document.createElement("strong");
        label.textContent = `${name}: `;
        const detail = strikes
          ? `${side.damage} damage · ${side.hit}% hit · ${side.crit}% crit · ${side.attackCount} ${side.attackCount === 1 ? "strike" : "strikes"}`
          : "No counter";
        row.append(label, detail);
        forecast.append(row);
      };
      addSide(selected!.name, f.attacker, true);
      addSide(state.units[battle.targetId!].name, f.defender, f.defender.canCounter);
    }
    const escaped = scenario.escapedIds().length;
    const outcome = scenario.outcome();
    status.dataset.outcome = outcome;
    status.dataset.escaped = String(escaped);
    const exitOccupant = unitAt(state, HIGH_ROAD_EXIT);
    const blockedExit = exitOccupant && !canEscape ? `${exitOccupant.name} blocks the exit${exitOccupant.hasActed ? " and has spent their action" : ""}.` : "";
    const commandCue = canEscape && selected
      ? `${selected.name} reached the east exit. Choose Escape to depart, or Back to cancel this move.`
      : "Choose a command. Back cancels this move.";
    status.textContent = outcome === "escaped" ? "Escape complete. Catelyn’s party is safe." :
      outcome === "defeat" ? "Escape failed. A party member fell before reaching safety. Reset to try again." :
      [`Turn ${state.turn} · escaped ${escaped}/${HIGH_ROAD_PARTY.length}.`,
        note || (mode === "command" ? commandCue : mode === "target" ? (targets.length ? "Choose a highlighted target." : "No targets in weapon range. Choose Back.") :
        mode === "forecast" ? "Review and confirm the forecast." : mode === "move" ? "Choose a reachable tile." : "Select a blue party member or yellow chapter support."),
        blockedExit, recorded].filter(Boolean).join(" ");
  }
}
