import { createPromotionPointerGuard, type PromotionPointerInput } from "./promotionPointerGuard";
import { committedPromotionMessages, promotionDetails } from "./promotionPresentation";
import { committedProgressionMessages, progressionSummary } from "./progressionPresentation";
import "./originalControllerView.css";
import type { BattleController, ControllerCompletion } from "../battleController";
import type { ActionResult } from "../rules/actions";
import type { PhaseReceiptV1 } from "../rules/phaseReceipt";
import { attackableTilesFromReach, reachableTiles } from "../rules/movement";
import { evaluateObjective } from "../rules/objectives";
import { getEquippedWeapon, getItemDefinition, isOnMap, positionKey, terrainAt, unitAt } from "../rules/stats";
import type { GameState, Position, Unit } from "../rules/types";
import { originalMovementAnimation, type OriginalWalk } from "./originalMovementPresentation";
import { committedPhaseDisplay, PHASE_DISPLAY_LIMIT, type CommittedPhaseDisplay } from "./phasePresentation";
import { originalCommands, originalCommandNote, originalCoordinate, originalModeTitles, originalObjectiveText, originalReadyCount, originalUnitDetails, type OriginalViewCommand } from "./originalViewModel";

export interface OriginalBattleViewOptions {
  controller: BattleController;
  onCommit(state: GameState, metadata?: { presentationPending: boolean; results: readonly ActionResult[]; phaseReceipts?: readonly PhaseReceiptV1[] }): void;
  onExit(): void;
  reducedMotion: boolean | (() => boolean);
  /** Visual annotation only; only canonical player-faction units can be yellow. */
  temporarySupportIds?: readonly string[];
  renderForecast(panel: HTMLElement, controller: BattleController, cancel: () => void, confirm: () => void): void;
  /** Receives existing reducer results. Must never resolve combat again. */
  presentAction?(before: GameState, after: GameState, results: readonly ActionResult[], done: () => void): boolean;
  cancelPresentation?(): void;
  onPresentationComplete?(): void;
  /** Scenario presentation only; legality and invocation remain canonical. */
  hideUnavailableCommands?: boolean;
  commandLabels?: Readonly<Record<string, string>>;
  objectiveLabel?: string;
  profileNote?: string;
  retryCheckpoint?(): void;
  showJournal?(): void;
  handleEscape?: boolean;
  onActionRecorded?(entry: string): void;
  unitToken?(unit: Readonly<Unit>): HTMLElement | undefined;
}
export interface OriginalBattleView {
  destroy(): void;
  refresh(): void;
  focusAfterPlayback(): void;
  openJournal(): void;
  setReducedMotion(value: boolean): void;
}

type ControllerResult = ActionResult | ActionResult[] | void;
type Walk = OriginalWalk;
const same = (a: Position, b: Position) => a.x === b.x && a.y === b.y;
const phaseName = (phase: GameState["phase"]) => phase === "player" ? "Player" : phase === "enemy" ? "Enemy" : "NPC";

/** GoT's viewport is a renderer for the original controller. It owns no battle,
 * movement, item, support, phase, AI, objective or progression rules. */
export function mountOriginalBattle(host: HTMLElement, options: OriginalBattleViewOptions): OriginalBattleView {
  const control = options.controller;
  const root = document.createElement("section"); root.className = "original-battle"; root.dataset.originalMechanics = "true";
  root.setAttribute("aria-label", "Original tactical mechanics");
  host.replaceChildren(root);
  const listeners = new AbortController();
  const promotionPointerGuard = createPromotionPointerGuard();
  let activePointerClick: PromotionPointerInput | undefined;
  root.addEventListener("click", event => {
    if (promotionPointerGuard.consume(event)) {
      event.preventDefault(); event.stopImmediatePropagation(); return;
    }
  }, {capture: true, signal: listeners.signal});
  let destroyed = false, keyboard = false, busy = false;
  let reducedOverride: boolean | undefined;
  let aiTimer: ReturnType<typeof setTimeout> | undefined;
  let pendingWalk: Walk | undefined;
  let lastWalk: Walk | undefined;
  let walkAnimation: Animation | undefined;
  let phaseAnimation: Animation | undefined;
  let phaseKey = "";
  let error = "";
  let cursor: Position = control.state.units[control.selectedId ?? ""]?.position ?? Object.values(control.state.units).find(unit => unit.faction === "player" && isOnMap(unit))?.position ?? { x: 0, y: 0 };
  const sessionHistory: string[] = [];
  // Display strings only. Never persisted, replayed, or reconstructed on reload.
  const phaseHistory: CommittedPhaseDisplay[] = [];
  const chrome = document.createElement("header"); chrome.className = "original-status";
  const phase = document.createElement("h2"); phase.id = "pov-phase";
  const objective = document.createElement("p"); objective.id = "original-objective";
  const phaseSummary = document.createElement("p"); phaseSummary.id = "original-phase-summary";
  phaseSummary.setAttribute("role", "status"); phaseSummary.hidden = true;
  chrome.append(phase, objective, phaseSummary); root.append(chrome);
  const field = document.createElement("div"); field.className = "original-playfield"; root.append(field);
  const announcement = document.createElement("div"); announcement.id = "original-turn-banner"; announcement.className = "original-turn-banner";
  announcement.setAttribute("role", "status"); announcement.hidden = true; root.append(announcement);
  const journal = document.createElement("dialog"); journal.id = "original-journal-dialog"; journal.setAttribute("aria-label", "Journal"); root.append(journal);
  const confirmDialog = document.createElement("dialog"); confirmDialog.id = "original-confirmation"; confirmDialog.setAttribute("aria-label", "End turn confirmation"); root.append(confirmDialog);
  const mapPicker=document.createElement("dialog");mapPicker.id="original-map-picker";mapPicker.className="original-map-picker";mapPicker.setAttribute("aria-label","Map choices");root.append(mapPicker);

  const reduced = () => reducedOverride ?? (typeof options.reducedMotion === "function" ? options.reducedMotion() : options.reducedMotion);
  function stopTimer() { if (aiTimer !== undefined) clearTimeout(aiTimer); aiTimer = undefined; }
  function cancelWalk() { walkAnimation?.cancel(); walkAnimation = undefined; root.querySelectorAll("[data-walking]").forEach(node => node.removeAttribute("data-walking")); }
  function text(parent: HTMLElement, value: string, className?: string) { const p = document.createElement("p"); p.textContent = value; if (className) p.className = className; parent.append(p); return p; }
  function button(parent: HTMLElement, label: string, action: () => void, id: string, disabled = false) {
    const button = document.createElement("button"); button.type = "button"; button.id = id; button.textContent = label; button.disabled = disabled;
    button.addEventListener("click", event => {
      const previous = activePointerClick;
      activePointerClick = event.detail > 0 ? {detail: event.detail, clientX: event.clientX, clientY: event.clientY, timeStamp: event.timeStamp} : undefined;
      try { action(); } finally { activePointerClick = previous; }
    }); parent.append(button); return button;
  }
  function unitSummary(parent: HTMLElement, unit: Unit, expanded = false) {
    const details = document.createElement("details"); details.className = "original-unit-details"; details.open = expanded; details.dataset.unitId = unit.id;
    const summary = document.createElement("summary"); summary.textContent = `${unit.name} · ${unit.stats.hp}/${unit.stats.maxHp} HP${control.state.progression ? ` · ${progressionSummary(control.state, unit.id)}` : ""}${unit.hasActed ? " · Done" : ""}`;
    details.append(summary);
    const stats = document.createElement("dl");
    for (const [label, value] of originalUnitDetails(control.state, unit)) {
      const row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
      dt.textContent = label; dd.textContent = value; row.append(dt, dd); stats.append(row);
    }
    details.append(stats); if (options.profileNote) text(details, options.profileNote); parent.append(details);
  }
  function openJournal() {
    if (destroyed) return;
    stopTimer();
    if (options.showJournal) { options.showJournal(); return; }
    journal.replaceChildren();
    const header = document.createElement("header"); header.className = "original-dialog-heading";
    const title = document.createElement("h2"); title.textContent = "Journal"; header.append(title);
    button(header, "Close journal", () => journal.close(), "original-journal-close"); journal.append(header);
    text(journal, "Original mechanics · story conversations stay in each chapter's Journal.");
    const legend = document.createElement("div"); legend.className = "original-team-legend";
    for (const [kind, label] of [["player", "Blue · Player"], ["enemy", "Red · Enemy"], ["npc", "Green · Unplayable"], ["support", "Yellow · Temporary player support"]]) {
      const span = document.createElement("span"); span.className = `team-${kind}`; span.textContent = label; legend.append(span);
    }
    journal.append(legend);
    text(journal, options.temporarySupportIds?.some(id => control.state.units[id]?.faction === "player") ? "Yellow marks explicitly designated temporary player allies. Original player-faction rules still decide their actions." : "Colors describe control, not a new class or action. This original encounter has no temporary support recruit.");
    for (const unit of Object.values(control.state.units).filter(unit => unit.faction === "player")) unitSummary(journal, unit);
    const heading = document.createElement("h3"); heading.textContent = "Battle history"; journal.append(heading);
    const log = document.createElement("ol"); log.id = "pov-log";
    for (const entry of [...control.state.log].reverse()) { const li = document.createElement("li"); li.textContent = entry; log.append(li); } journal.append(log);
    if (sessionHistory.length) {
      const title = document.createElement("h3"); title.textContent = "Actions this session"; journal.append(title);
      const log = document.createElement("ol"); log.id = "original-session-log";
      for (const entry of [...sessionHistory].reverse()) { const li = document.createElement("li"); li.textContent = entry; log.append(li); } journal.append(log);
    }
    if (phaseHistory.length) {
      const title = document.createElement("h3"); title.textContent = "Phase changes this session"; journal.append(title);
      text(journal, "Recent committed phase changes. Current prototype rules; these details are not saved or replayed.");
      const log = document.createElement("ol"); log.id = "original-phase-log";
      for (const entry of [...phaseHistory].reverse()) {
        const item = document.createElement("li"), details = document.createElement("details"), summary = document.createElement("summary");
        summary.textContent = entry.summary; details.append(summary);
        for (const line of entry.details) text(details, line);
        item.append(details); log.append(item);
      }
      journal.append(log);
    }
    if (!journal.open) journal.showModal();
  }
  journal.addEventListener("close", () => { if (!destroyed) render(); });
  confirmDialog.addEventListener("close", () => { if (!destroyed) render(); });

  let lastProgression: string[] = [];
  let lastPromotion: {summary: string; details: Array<[string, string]>} | undefined;
  function dispatch(action: () => ControllerCompletion<ControllerResult>, label: string, walk?: Walk) {
    if (destroyed || busy) return;
    stopTimer();
    // Selected weapon exists only on the canonical preview clone until confirm.
    const before = control.mode === "forecast" ? control.previewState() : structuredClone(control.state);
    const beforeRaw = JSON.stringify(control.state);
    const actor = control.selectedId ? control.state.units[control.selectedId]?.name : undefined;
    try {
      const {result, phaseReceipts} = action();
      error = "";
      const results = result ? Array.isArray(result) ? result : [result] : [];
      const changed = beforeRaw !== JSON.stringify(control.state);
      if (changed) {
        const hasCombat = results.some(result => result.kind === "combat" && result.rounds.length > 0);
        busy = Boolean(hasCombat && options.presentAction);
        // The host snapshots/saves committed state before any display capture or
        // callback. Its metadata is separate from our return-only receipts.
        options.onCommit(control.state, { presentationPending: busy, results, phaseReceipts: structuredClone(phaseReceipts) });
        if (destroyed) return;
        phaseHistory.push(...phaseReceipts.map(receipt => committedPhaseDisplay(control.state, receipt)));
        if (phaseHistory.length > PHASE_DISPLAY_LIMIT) phaseHistory.splice(0, phaseHistory.length - PHASE_DISPLAY_LIMIT);
        pendingWalk = originalMovementAnimation(before, control.state, walk);
        if (pendingWalk) lastWalk = pendingWalk;
        const recorded = `${actor ? `${actor}: ` : ""}${label}`;
        sessionHistory.push(recorded); options.onActionRecorded?.(recorded);
        const progression = committedProgressionMessages(control.state, results);
        if (progression.length) lastProgression = progression;
        sessionHistory.push(...progression);
        const promotions = results.flatMap(result => result.promotionEvents ?? []);
        if (promotions.length) {
          promotionPointerGuard.arm(activePointerClick);
          const event = promotions.at(-1)!;
          lastPromotion = {summary: committedPromotionMessages(control.state, [{kind: "none", promotionEvents: [event]}])[0], details: promotionDetails(control.state, event)};
        }
        sessionHistory.push(...committedPromotionMessages(control.state, results));
        if (sessionHistory.length > 100) sessionHistory.splice(0, sessionHistory.length - 100);
        if (busy) {
          let completed = false;
          const finish = () => {
            if (destroyed || completed) return;
            completed = true;
            busy = false; render(); options.onPresentationComplete?.();
          };
          const started = options.presentAction!(before, structuredClone(control.state), results, finish);
          if (!started) finish();
        }
      }
    } catch (failure) { busy = false; error = failure instanceof Error ? failure.message : String(failure); }
    if (!destroyed) { render(); focusControl(); }
  }
  function back() {
    const previousWalk = lastWalk;
    const walk = previousWalk && ["command", "canto-command"].includes(control.mode) && previousWalk.unitId === control.selectedId
      ? { unitId: previousWalk.unitId, path: [...previousWalk.path].reverse() } : undefined;
    dispatch(() => control.cancelDetailed(), "Back", walk);
  }
  function clickTile(to: Position) {
    cursor = { ...to };
    const actor = control.selectedId ? control.state.units[control.selectedId] : undefined;
    const route = actor && ["move", "canto"].includes(control.mode) ? reachableTiles(control.state, actor.id).get(positionKey(to)) : undefined;
    const walk = actor && route ? { unitId: actor.id, path: [{ ...actor.position }, ...route.path.map(point => ({ ...point }))] } : undefined;
    dispatch(() => control.clickTileDetailed(to), `${walk ? "Move to" : "Select"} ${originalCoordinate(to)}`, walk);
  }
  // Accessible alternate control for dense boards: list the same rendered
  // selectable positions, then dispatch the original single click. No new
  // movement eligibility or controller state is inferred by this UI.
  function mapChoiceTiles():HTMLButtonElement[]{
    if(destroyed||busy||control.finished||control.state.phase!=="player")return [];
    const mode=control.mode;
    const candidates=[...field.querySelectorAll<HTMLButtonElement>("#pov-board .pov-tile:not(:disabled)")];
    if(mode==="idle")return candidates.filter(tile=>!!tile.querySelector(".original-token"));
    if(mode==="move"||mode==="canto")return candidates.filter(tile=>tile.classList.contains("reachable"));
    if(["target","staff","trade-target","rescue-target","take-target","give-target","drop-target"].includes(mode))return candidates.filter(tile=>tile.classList.contains("targetable"));
    return [];
  }
  function openMapChoices(){
    if(!mapChoiceTiles().length)return;
    mapPicker.replaceChildren();
    const title=document.createElement("h2");title.textContent="Map choices";mapPicker.append(title);
    text(mapPicker,"Choose a visible unit or eligible destination using the same tactical map controls.");
    const label=document.createElement("label");label.htmlFor="original-map-select";label.textContent="Map tile";mapPicker.append(label);
    const select=document.createElement("select");select.id="original-map-select";
    for(const tile of mapChoiceTiles()){
      const option=document.createElement("option");option.value=tile.dataset.x+","+tile.dataset.y;option.textContent=tile.getAttribute("aria-label")??option.value;select.append(option);
    }
    mapPicker.append(select);
    const actions=document.createElement("div");actions.className="original-command-list";
    button(actions,"Close",()=>mapPicker.close(),"original-map-close");
    button(actions,"Choose tile",()=>{
      const current=mapChoiceTiles().find(tile=>tile.dataset.x+","+tile.dataset.y===select.value);
      if(!current){mapPicker.close();return;}
      const to={x:Number(current.dataset.x),y:Number(current.dataset.y)};
      mapPicker.close();clickTile(to);
    },"original-map-confirm");
    mapPicker.append(actions);mapPicker.showModal();select.focus({preventScroll:true});
  }
  mapPicker.addEventListener("close",()=>{
    if(destroyed||busy)return;
    const trigger=field.querySelector<HTMLButtonElement>("#original-map-choices:not(:disabled)");
    if(trigger)trigger.focus({preventScroll:true});else focusControl(true);
  });
  function focusControl(afterPlayback = false) {
    if ((!keyboard && !afterPlayback) || destroyed || busy || journal.open || confirmDialog.open || mapPicker.open) return;
    const selection = ["idle", "move", "canto"].includes(control.mode)
      ? `.pov-tile[data-x="${cursor.x}"][data-y="${cursor.y}"]` : ".original-command-list button:not(:disabled), #pov-panel button:not(:disabled)";
    const target = root.querySelector<HTMLButtonElement>(selection);
    if (!afterPlayback || (target && !target.disabled)) target?.focus({ preventScroll: true });
    else {
      // On an automated phase, the board is disabled; keep its stable heading
      // focused instead of dropping the player to the top of the document.
      phase.tabIndex = -1;
      phase.focus({ preventScroll: true });
    }
  }
  function endTurn() {
    if (destroyed || busy) return;
    stopTimer(); confirmDialog.replaceChildren();
    const heading = document.createElement("h2"); heading.textContent = "End player phase?"; confirmDialog.append(heading);
    text(confirmDialog, "Any remaining unit actions will be forfeited.");
    button(confirmDialog, "Cancel", () => confirmDialog.close(), "original-cancel-end-turn");
    button(confirmDialog, "Confirm", () => { confirmDialog.close(); dispatch(() => control.endPhaseDetailed(), "End Turn"); }, "original-confirm-end-turn");
    confirmDialog.showModal();
  }
  function showPhase() {
    const key = `${control.state.turn}:${control.state.phase}`;
    if (key === phaseKey) return;
    phaseKey = key; phaseAnimation?.cancel();
    announcement.textContent = `${phaseName(control.state.phase)} Turn · ${control.state.turn}`;
    announcement.dataset.team = control.state.phase; announcement.hidden = false;
    phaseAnimation = announcement.animate([{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { duration: reduced() ? 300 : 600 });
    phaseAnimation.onfinish = () => { announcement.hidden = true; };
  }
  function playWalk(board: HTMLElement) {
    const walk = pendingWalk; pendingWalk = undefined;
    if (!walk || reduced() || walk.path.length < 2) return;
    const end = walk.path.at(-1)!;
    const token = board.querySelector<HTMLElement>(`[data-unit-id="${walk.unitId}"]`);
    const tile = token?.closest<HTMLElement>(".pov-tile");
    if (!token || !tile) return;
    const rect = tile.getBoundingClientRect();
    token.dataset.walking = "true";
    const frames = walk.path.map(point => ({ transform: `translate(${(point.x - end.x) * rect.width}px, ${(point.y - end.y) * rect.height}px)` }));
    const animation = token.animate(frames, { duration: Math.min(420, (walk.path.length - 1) * 70), easing: "linear" });
    walkAnimation = animation;
    animation.onfinish = () => { token.removeAttribute("data-walking"); if (walkAnimation === animation) walkAnimation = undefined; };
  }
  function paintToken(parent: HTMLElement, unit: Unit) {
    const token = document.createElement("span"); token.className = `original-token faction-${unit.faction}${unit.hasActed ? " spent" : ""}`;
    token.dataset.unitId = unit.id; token.setAttribute("aria-hidden", "true");
    if (unit.faction === "player" && options.temporarySupportIds?.includes(unit.id)) token.classList.add("presentation-support");
    const artwork = options.unitToken?.(unit);
    if (artwork) { token.classList.add("has-art"); token.append(artwork); parent.append(token); return; }
    // Original geometric placeholder, never a named GoT cast assignment.
    const weapon = getEquippedWeapon(control.state, unit.id);
    const hasStaff = unit.inventory.some(id => getItemDefinition(control.state, id).itemType === "staff");
    const equipment = weapon?.weaponType === "bow" ? '<path d="M30 13 Q43 26 30 42 M30 13 V42" fill="none" stroke="#e7cb8c" stroke-width="2"/>' : hasStaff && !weapon ? '<path d="M33 16 V45" stroke="#dcc59d" stroke-width="3"/><circle cx="33" cy="13" r="4" fill="#d8dfc1"/>' : weapon ? '<path d="M29 25 L35 8 L38 9 L32 28 Z" fill="#e1e4d3"/>' : "";
    token.innerHTML = '<svg viewBox="0 0 40 52" focusable="false"><ellipse cx="20" cy="48" rx="15" ry="3" fill="#07172280"/><path class="original-cloth" d="M12 20 L7 41 H33 L28 20 Z"/><path d="M13 37 H19 V48 H10 V44 H13 Z M22 37 H28 V44 H32 V48 H22 Z" fill="#263540"/><path d="M13 7 H27 V22 H13 Z" fill="#c3ac8b"/><path d="M11 7 H29 V13 H11 Z M14 3 H26 V8 H14 Z" fill="#a7bbc7"/><path d="M9 23 L16 21 L18 35 L11 41 L6 34 Z" fill="#d0dce0"/>' + equipment + '</svg>';
    const mark = document.createElement("small"); mark.className = "original-token-mark";
    mark.textContent = unit.rescuedUnitId ? "R" : unit.id === control.state.seizeUnitId ? "L" : control.state.objective.type === "defeat-boss" && unit.id === control.state.objective.bossId ? "B" : control.state.classes[unit.classId].name.slice(0, 1);
    token.append(mark); parent.append(token);
  }
  function renderBoard() {
    const state = control.state;
    const board = document.createElement("div"); board.id = "pov-board"; board.className = "original-board";
    board.setAttribute("role", "group"); board.setAttribute("aria-label", "Original tactical battlefield");
    board.style.gridTemplateColumns = `repeat(${state.map.width},minmax(0,1fr))`;
    board.style.gridTemplateRows = `repeat(${state.map.height},minmax(0,1fr))`;
    board.style.aspectRatio = `${state.map.width}/${state.map.height}`;
    board.style.setProperty("--map-ratio", String(state.map.width / state.map.height));
    const moving = control.selectedId && ["move", "canto"].includes(control.mode);
    const reach = moving ? reachableTiles(state, control.selectedId!) : new Map();
    const attackArea = moving ? attackableTilesFromReach(state, control.selectedId!) : new Set<string>();
    const supportKind = control.mode === "trade-target" ? "trade" : control.mode === "rescue-target" ? "rescue" : control.mode === "take-target" ? "take" : control.mode === "give-target" ? "give" : undefined;
    const targets = ["target", "staff", "forecast"].includes(control.mode) ? control.targets() : supportKind ? control.alliedTargets(supportKind) : [];
    const drops = ["drop-target", "drop-confirm"].includes(control.mode) ? control.dropTargets() : [];
    for (let y = 0; y < state.map.height; y++) for (let x = 0; x < state.map.width; x++) {
      const to = { x, y }, key = positionKey(to), terrain = terrainAt(state, to), unit = unitAt(state, to);
      const tile = document.createElement("button"); tile.type = "button";
      tile.className = `pov-tile terrain-${terrain.id}`; tile.dataset.x = String(x); tile.dataset.y = String(y);
      tile.tabIndex = same(to, cursor) ? 0 : -1;
      if (state.objective.type === "seize" && same(to, state.objective.tile)) { tile.classList.add("objective"); tile.dataset.objective = "true"; }
      if (reach.has(key)) tile.classList.add("reachable");
      else if (attackArea.has(key)) tile.classList.add("attack-area");
      if (unit?.id === control.selectedId) tile.classList.add("selected");
      if ((unit && targets.includes(unit.id)) || drops.some(point => same(point, to))) tile.classList.add("targetable");
      tile.disabled = state.phase !== "player" || control.finished || busy;
      tile.setAttribute("aria-label", `${originalCoordinate(to)}, ${terrain.name}${unit && !unit.hidden ? `, ${unit.name}, ${unit.stats.hp}/${unit.stats.maxHp} HP, ${unit.faction}${unit.hasActed ? ", acted" : ""}${unit.rescuedUnitId ? ", carrying " + state.units[unit.rescuedUnitId].name : ""}` : ""}`);
      const coord = document.createElement("small"); coord.className = "pov-coordinate"; coord.textContent = originalCoordinate(to); tile.append(coord);
      if (unit && !unit.hidden) { paintToken(tile, unit); const hp = document.createElement("small"); hp.className = "pov-tile-hp"; hp.textContent = String(unit.stats.hp); tile.append(hp); }
      tile.addEventListener("click", () => clickTile(to));
      const inspect = () => { const info = field.querySelector("#original-terrain"); if (info) info.textContent = `${originalCoordinate(to)} · ${terrain.name} · DEF ${terrain.defense} · AVO ${terrain.avoid}`; };
      tile.addEventListener("pointerenter", inspect); tile.addEventListener("focus", inspect);
      tile.addEventListener("keydown", event => {
        const step = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[event.key];
        if (!step) return;
        event.preventDefault();
        const next = board.querySelector<HTMLButtonElement>(`[data-x="${x + step[0]}"][data-y="${y + step[1]}"]`);
        if (next) { tile.tabIndex = -1; next.tabIndex = 0; cursor = { x: x + step[0], y: y + step[1] }; next.focus({ preventScroll: true }); }
      });
      board.append(tile);
    }
    field.append(board); playWalk(board);
  }
  function paintCommand(parent: HTMLElement, command: OriginalViewCommand) {
    const label = options.commandLabels?.[command.id] ?? command.label;
    const b = button(parent, label, () => command.id === "back" ? back() : dispatch(command.invokeDetailed, label), command.id === "back" ? "pov-back" : `original-${command.id}`, Boolean(command.disabled) || busy);
    b.dataset.command = command.id;
    if (command.itemId) b.dataset.itemId = command.itemId;
    if (command.unitId) b.dataset.unitId = command.unitId;
    if (command.detail) { const small = document.createElement("small"); small.textContent = command.detail; b.append(small); }
  }
  function renderPromotionDetails(parent: HTMLElement, rows: Array<[string, string]>) {
    const list = document.createElement("dl"); list.className = "original-promotion-details";
    for (const [label, value] of rows) {
      const row = document.createElement("div"), key = document.createElement("dt"), detail = document.createElement("dd");
      key.textContent = label; detail.textContent = value; row.append(key, detail); list.append(row);
    }
    parent.append(list);
  }
  function renderPanel() {
    const panel = document.createElement("section"); panel.className = "original-panel";
    panel.id = control.mode === "forecast" ? "pov-panel" : "original-panel";
    panel.dataset.mode = control.mode === "forecast" ? "attack-confirm" : control.mode;
    const title = document.createElement("h2"); title.textContent = originalModeTitles[control.mode]; panel.append(title);
    const unit = control.state.units[control.selectedId ?? control.inspectedId ?? ""];
    if (control.mode === "forecast") {
      options.renderForecast(panel, control, back, () => dispatch(() => control.confirmCombatDetailed(), "Attack"));
      if (busy) panel.querySelectorAll<HTMLButtonElement>("button").forEach(button => { button.disabled = true; });
    } else {
      if (control.mode === "promotion-confirm") {
        const content = document.createElement("div"); content.className = "original-promotion-content"; content.tabIndex = 0; content.setAttribute("aria-label", "Promotion details");
        const preview = control.promotionPreview();
        if (preview) {
          text(content, `${preview.before.actor.name} → ${control.state.classes[preview.after.actor.classId].name}. Fixed target; nothing is committed until Confirm.`);
          renderPromotionDetails(content, promotionDetails(control.state, preview));
        } else text(content, "This preview is no longer eligible. Back returns to Items without applying it.");
        panel.append(content);
      }
      if (lastPromotion && control.mode !== "promotion-confirm") {
        const receipt = document.createElement("details"); receipt.id = "original-promotion-receipt"; receipt.className = "original-promotion-receipt";
        const summary = document.createElement("summary");
        summary.textContent = lastPromotion.summary;
        receipt.append(summary); renderPromotionDetails(receipt, lastPromotion.details); panel.append(receipt);
      }
      if (lastProgression.length) {
        const receipt = text(panel, lastProgression.join("\n"), "original-progression-results");
        receipt.id = "original-progression-results"; receipt.setAttribute("role", "status");
      }
      if (unit && control.mode !== "promotion-confirm") unitSummary(panel, unit);
      const note = originalCommandNote(control); if (note) text(panel, note, "original-command-note");
      const list = document.createElement("div"); list.className = "original-command-list";
      for (const command of originalCommands(control)) if (!options.hideUnavailableCommands || !command.disabled) paintCommand(list, command);
      if (control.mode === "idle" && options.retryCheckpoint) button(list, "Replay from checkpoint", options.retryCheckpoint, "original-retry-checkpoint", busy);
      panel.append(list);
      if (["target", "staff"].includes(control.mode) && !control.targets().length) text(panel, "No eligible targets in range.");
    }
    field.append(panel);
  }
  function render() {
    if (destroyed) return;
    stopTimer(); cancelWalk();if(mapPicker.open)mapPicker.close();
    document.body.dataset.povScreen = "battle";
    document.body.dataset.povMode = control.mode;
    document.body.dataset.povPlayback = busy ? "playing" : "idle";
    phase.textContent = `${phaseName(control.state.phase)} Phase · Turn ${control.state.turn}`;
    objective.textContent = options.objectiveLabel ?? originalObjectiveText(control.state);
    phaseSummary.textContent = phaseHistory.at(-1)?.summary ?? "";
    phaseSummary.hidden = busy || !phaseHistory.length;
    field.replaceChildren(); renderBoard(); renderPanel();
    const footer = document.createElement("footer"); footer.className = "original-field-controls";
    const terrain = text(footer, `${originalReadyCount(control.state)} ready · Blue: move · Red: attack`); terrain.id = "original-terrain";
    button(footer,"Map choices",openMapChoices,"original-map-choices",!mapChoiceTiles().length);
    button(footer, "Journal", openJournal, "original-journal");
    button(footer, "End Turn", endTurn, "original-end-turn", control.mode !== "idle" || control.state.phase !== "player" || control.finished || busy);
    field.append(footer);
    const failure = document.createElement("p"); failure.id = "original-error"; failure.setAttribute("role", "alert"); failure.textContent = error; root.append(failure);
    root.querySelectorAll("#original-error").forEach((node, index, nodes) => { if (index !== nodes.length - 1) node.remove(); });
    const outcome = evaluateObjective(control.state);
    if (outcome.victory || outcome.defeat) {
      const result = document.createElement("section"); result.className = "original-outcome";
      text(result, outcome.victory ? "Victory" : "Defeat");
      button(result, "Continue", options.onExit, "original-result-continue", busy); field.append(result);
    }
    // A phase can change in the committed result before playback ends. Show
    // its banner afterward instead of letting it expire behind the exchange.
    if (busy) { phaseAnimation?.cancel(); announcement.hidden = true; }
    else showPhase();
    if (!busy && !control.finished && control.state.phase !== "player" && !journal.open && !confirmDialog.open) {
      aiTimer = setTimeout(() => { aiTimer = undefined; dispatch(() => control.enemyStepDetailed(), `${phaseName(control.state.phase)} action`); }, reduced() ? 200 : 550);
    }
  }
  document.addEventListener("keydown", event => {
    promotionPointerGuard.arm();
    activePointerClick = undefined;
    keyboard = true;
    if (options.handleEscape === false || event.defaultPrevented || event.key !== "Escape" || destroyed || journal.open || confirmDialog.open || mapPicker.open || busy) return;
    if (control.state.phase === "player") { event.preventDefault(); back(); }
  }, { signal: listeners.signal });
  document.addEventListener("pointerdown", event => {
    keyboard = false;
    if (!(event.target instanceof Node) || !root.contains(event.target)) promotionPointerGuard.arm();
  }, { signal: listeners.signal });
  render();
  return {
    refresh: render,
    focusAfterPlayback: () => focusControl(true),
    openJournal,
    setReducedMotion(value) { reducedOverride = value; if (value) cancelWalk(); },
    destroy() {
      if (destroyed) return;
      destroyed = true; promotionPointerGuard.arm(); activePointerClick = undefined; listeners.abort(); stopTimer(); cancelWalk(); phaseAnimation?.cancel(); options.cancelPresentation?.();
      phaseHistory.length = 0;
      journal.close(); confirmDialog.close(); mapPicker.close(); root.remove();
    }
  };
}

