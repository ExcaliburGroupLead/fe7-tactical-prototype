import { createTacticalBoardAccess } from "../tacticalBoardAccessibility";
import { reachableTiles } from "../../rules/movement";
import { canControl, positionKey, unitAt } from "../../rules/stats";
import type { Position } from "../../rules/types";
import { HIGH_ROAD_EXIT, HIGH_ROAD_PARTY } from "./scenario";
import { openHighRoad, type Input } from "./tape";
import type { StorySaveStorage } from "../persistence";
import type { CombatClip } from "../../got-pov/combatPresentation";
import "./view.css";

export function mountHighRoad(container:HTMLElement, storage:StorySaveStorage, onReturn:()=>void, play:(clips:readonly CombatClip[],done:()=>void)=>void, onContinue?:()=>void, canContinue?:()=>boolean) {
  const panel=document.createElement("section");panel.className="pov-card high-road";panel.dataset.testid="high-road";container.append(panel);
  panel.innerHTML=`<h2 tabindex="-1">High Road Ambush</h2><p class="objective">All four must Escape at the east exit. Morrec is chapter-only support (yellow); he must escape too. Review graybox: provisional art and balance.</p><p id="status" role="status" aria-live="polite"></p><section id="play"><div class="battle-layout"><div id="board" role="group" aria-label="High Road tactical map"></div><div class="battle-controls"><div id="forecast" role="status" aria-live="polite" aria-atomic="true" hidden></div><div id="commands" role="group" aria-label="Battle commands"><button id="back" type="button">Back</button><button id="wait" type="button">Wait</button><button id="attack" type="button">Attack</button><button id="escape" type="button">Escape</button><button id="confirm" type="button">Confirm attack</button><button id="end" type="button">End turn</button><button id="reset" type="button">Retry chapter</button></div></div></div><p class="legend">C Catelyn · B Bronn · T Tyrion · M Morrec (Chapter support · Must escape) · R raider · X exit. + reachable · × attack target. Bow targets at two tiles.</p><p id="save-note" role="status">Committed actions save independently; tentative moves do not.</p></section><div class="high-road-footer"><button id="high-road-journal" type="button">Journal</button><button id="high-road-continue" type="button" hidden>Continue story</button><button id="high-road-return" type="button">Return to story menu</button></div><dialog id="high-road-journal-dialog" aria-labelledby="high-road-journal-title"><h2 id="high-road-journal-title">High Road Journal</h2><ol id="high-road-journal-lines"></ol><p id="high-road-journal-empty">No battle events yet.</p><button id="high-road-journal-close" type="button">Close journal</button></dialog>`;
  panel.querySelector("button#high-road-return")!.addEventListener("click",onReturn);
  let session:ReturnType<typeof openHighRoad>;
  try{session=openHighRoad(storage);}catch{
    panel.querySelector<HTMLElement>("#play")!.hidden=true;
    panel.querySelector<HTMLButtonElement>("#high-road-journal")!.disabled=true;
    panel.querySelector("#status")!.textContent="The High Road checkpoint could not be read; existing data is preserved. Return and try loading again.";
    return;
  }
  const {scenario}=session;
  const battle = scenario.battle;
  const get = <T extends HTMLElement>(id: string) => panel.querySelector("#"+id) as T;
  const grid = get("board");
  const buttons = new Map<string, HTMLButtonElement>();
  const boardAccess=createTacticalBoardAccess(grid,get("commands"));
  const status = get("status");
  const continueButton=get<HTMLButtonElement>("high-road-continue");
  const isContinued=()=>scenario.outcome()==="escaped"&&!!onContinue&&!!canContinue?.();
  continueButton.addEventListener("click",()=>{if(isContinued()) onContinue?.();else{get("save-note").textContent="A verified four-person escape is required. Reopen the saved chapter before continuing.";render();}});
  const forecast = get("forecast");
  const commands = ["back", "wait", "attack", "escape", "confirm", "end", "reset"] as const;
  type Command = typeof commands[number];
  const key = (x: number, y: number) => `${String.fromCharCode(65 + x)}${y + 1}`;
  const token: Record<string, string> = { traveler: "C", escort: "B", axe: "T", bow: "M" };
  let note = "";
  const playbackNotice=document.createElement("p");playbackNotice.hidden=true;playbackNotice.setAttribute("role","status");panel.append(playbackNotice);
  const journal=get<HTMLDialogElement>("high-road-journal-dialog");
  const journalLines=get<HTMLOListElement>("high-road-journal-lines");
  const renderJournal=()=>{
    // The engine log is already chronological; rebuild, never append copied status text.
    journalLines.replaceChildren(...battle.state.log.map(line=>{const item=document.createElement("li");item.textContent=line;return item;}));
    get("high-road-journal-empty").hidden=battle.state.log.length>0;
  };
  get("high-road-journal").addEventListener("click",()=>{renderJournal();journal.showModal();});
  get("high-road-journal-close").addEventListener("click",()=>journal.close());

  grid.style.gridTemplateColumns = `repeat(${battle.state.map.width}, minmax(0, 1fr))`;
  battle.state.map.tiles.forEach((row, y) => row.forEach((_tile, x) => {
    const el = document.createElement("button");
    el.type = "button";
    el.dataset.tile = key(x, y);
    el.addEventListener("click", () => {
      if (container.inert || el.disabled || el.getAttribute("aria-disabled") !== "false") return;
      run(() => { perform({tile:[x,y]}); });
      if (battle.mode === "command") get(scenario.canEscape() ? "escape" : "wait").focus();
      else if (battle.mode === "forecast") get("confirm").focus();
    });
    grid.append(el);
    buttons.set(positionKey({ x, y }), el);
  }));

  function perform(input:Input) {
    const result=session.input(input);
    if(result) get("save-note").textContent=result.ok?"High Road checkpoint saved.":result.message??"Progress is only in this session; save failed.";
  }
  const actions: Record<Command, () => void> = {
    back:()=>perform({command:"back"}),
    wait:()=>{const atExit=scenario.canEscape(),name=battle.state.units[battle.selectedId!].name;perform({command:"wait"});if(atExit) note=`${name} spent their action and still blocks the exit. Escape on their next available turn.`;},
    attack:()=>perform({command:"attack"}),
    escape:()=>perform({command:"escape"}),
    confirm:()=>perform({command:"confirm"}),
    end:()=>perform({command:"end"}),
    reset:()=>{const result=session.retry();get("save-note").textContent=result.ok?"Chapter restarted.":result.message??"Retry could not be saved.";},
  };
  for (const command of commands) get<HTMLButtonElement>(command).addEventListener("click", () => {
    if (container.inert || (scenario.outcome() !== "in-progress" && command !== "reset")) return;
    if(command==="reset"&&scenario.outcome()!=="defeat")return;
    run(actions[command]);
    const playback=session.takePlayback();
    if(playback.failed){playbackNotice.hidden=false;playbackNotice.textContent="The action resolved, but its animation could not play. Your committed game state is preserved.";}
    if(playback.clips.length){
      try{play(playback.clips,()=>{if(panel.isConnected)focusAfterCommand();});return;}
      catch{playbackNotice.hidden=false;playbackNotice.textContent="The action resolved, but its animation could not play. Your committed game state is preserved.";}
    }
    focusAfterCommand();
  });

  function focusAfterCommand(){
    if (scenario.outcome() === "defeat") get("reset").focus();
    else if (scenario.outcome() === "escaped") (isContinued()?continueButton:get("high-road-return")).focus();
    else if (battle.mode === "move" || battle.mode === "target" || battle.mode === "idle") {
      const selected = battle.selectedId && battle.state.units[battle.selectedId];
      (selected && buttons.get(positionKey(selected.position))?.getAttribute("aria-disabled") === "false"
        ? buttons.get(positionKey(selected.position)) : grid.querySelector<HTMLElement>('button[aria-disabled="false"]'))?.focus();
    }
  }

  render();

  function run(action: () => void): void {
    note = "";
    try {
      action();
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
      const forecastTarget = mode === "forecast" && u?.id === battle.targetId;
      const allowed = active && ((mode === "idle" && !!u && u.faction === "player" && canControl(u)) || reachable || target);
      el.textContent = u ? (token[u.id] ?? "R") : exit ? "X" : tile.terrainId === "forest" ? "♣" : tile.terrainId === "wall" ? "#" : "·";
      el.className = [tile.terrainId, exit ? "exit" : "", u ? `unit-${u.faction}` : "", u?.id === "bow" ? "unit-support" : "", u?.hasActed ? "spent" : "",
        reachable ? "reachable" : "", target ? "target" : "", forecastTarget ? "forecast-target" : ""].filter(Boolean).join(" ");
      el.setAttribute("aria-label", [key(x, y), exit ? "Exit" : tile.terrainId,
        u ? `${u.name}, HP ${u.stats.hp}` : "", u?.id === "bow" ? "Chapter support · Must escape" : "", reachable ? "reachable" : "", target ? "attack target" : "", forecastTarget ? "forecast defender" : ""].filter(Boolean).join(", "));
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
    set("reset",scenario.outcome()==="defeat");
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
    continueButton.hidden=outcome!=="escaped"||!onContinue;
    continueButton.disabled=!isContinued();
    status.dataset.outcome = outcome;
    status.dataset.escaped = String(escaped);
    if(outcome==="defeat"){const fallen=HIGH_ROAD_PARTY.map(id=>state.units[id]).find(u=>u&&u.stats.hp<=0);if(fallen) status.dataset.fallen=fallen.name;}else delete status.dataset.fallen;
    const exitOccupant = unitAt(state, HIGH_ROAD_EXIT);
    const blockedExit = exitOccupant && !canEscape ? `${exitOccupant.name} blocks the exit${exitOccupant.hasActed ? " and has spent their action" : ""}.` : "";
    const recorded=session.feedback().join(" ");
    const commandCue = canEscape && selected
      ? `${selected.name} reached the east exit. Choose Escape to depart, or Back to cancel this move.`
      : "Choose a command. Back cancels this move.";
    status.textContent = outcome === "escaped" ? "Escape complete. Catelyn’s party is safe." :
      outcome === "defeat" ? [recorded, `Escape failed. ${status.dataset.fallen??"A required party member"} fell before reaching safety. Choose Retry chapter.`].filter(Boolean).join(" ") :
      [`Turn ${state.turn} · escaped ${escaped}/${HIGH_ROAD_PARTY.length}.`,
        note || (mode === "command" ? commandCue : mode === "target" ? (targets.length ? "Choose a highlighted target." : "No targets in weapon range. Choose Back.") :
        mode === "forecast" ? "Review and confirm the forecast." : mode === "move" ? "Choose a reachable tile." : "Select a blue party member or yellow chapter support."),
        blockedExit, mode === "idle" ? recorded : ""].filter(Boolean).join(" ");
  }
}

