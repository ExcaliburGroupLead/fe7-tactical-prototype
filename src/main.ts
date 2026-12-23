import Phaser from "phaser";
import { createElement, ArrowLeft, RotateCcw, Flag, Swords, Heart, Shield, Backpack } from "lucide";
import "./styles.css";
import { BattleController } from "./battleController";
import { createPlayableScenario } from "./content/playableScenario";
import { TacticalScene, TILE } from "./presentation/scene";
import { actionError } from "./rules/actions";
import { calculateAid, canUseItem, getEffectiveStats, getItemDefinition, isOnMap, terrainAt, unitAt } from "./rules/stats";
import { evaluateObjective } from "./rules/objectives";
import type { Position } from "./rules/types";

const control = new BattleController(createPlayableScenario);
const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <header class="topbar"><div class="brand"><span class="brand-mark" data-icon="shield"></span><div><span class="eyebrow">TACTICAL STUDY / 01</span><h1>Eastern Watchpost</h1></div></div>
    <div class="phase" id="phase" aria-live="polite"></div><button class="icon-button" id="restart" title="Restart battle" aria-label="Restart battle"><span data-icon="restart"></span></button></header>
  <div class="objective"><span data-icon="flag"></span><strong>Defeat Garron</strong><span class="objective-separator"></span><span>Protect Rowan</span><span class="chapter">Original encounter</span></div>
  <div class="workspace"><section class="battlefield" aria-label="Battlefield"><div class="map-meta"><span id="terrain">Eastern approach</span><span id="coordinates">8 x 7</span></div>
    <div id="map-shell"><div id="game" aria-hidden="true"></div><div id="tile-grid" role="group" aria-label="Battle map"></div><div id="outcome"></div></div>
    <div class="map-footer"><span class="legend"><i class="blue"></i>Company <i class="red"></i>Hostiles</span><span id="remaining"></span></div>
    <section class="journal" aria-label="Battle journal"><h2>Battle Journal</h2><ol id="log" aria-live="polite"></ol></section></section>
    <aside class="inspector"><div class="panel-top"><h2 id="panel-title">Company</h2><button id="back" class="icon-button" title="Back" aria-label="Back"><span data-icon="back"></span></button></div><div id="panel"></div>
      <p id="error" role="alert"></p><div class="phase-actions"><button id="end-phase" class="primary">End Player Phase <span data-icon="flag"></span></button></div></aside></div>
  <dialog id="confirmation"><h2 id="dialog-title"></h2><p id="dialog-description"></p><div class="dialog-actions"><button id="dialog-cancel">Cancel</button><button id="dialog-confirm" class="primary">Confirm</button></div></dialog>`;

const icons = { back: ArrowLeft, restart: RotateCcw, flag: Flag, swords: Swords, heart: Heart, shield: Shield, bag: Backpack };
function paintIcons() {
  document.querySelectorAll<HTMLElement>("[data-icon]").forEach((node) => {
    const icon = icons[node.dataset.icon as keyof typeof icons];
    if (icon) node.replaceWith(createElement(icon, { width: 18, height: 18, "aria-hidden": "true", "stroke-width": 1.8 }));
  });
}
const scene = new TacticalScene(control, () => render());
new Phaser.Game({ type: Phaser.AUTO, parent: "game", width: control.state.map.width * TILE, height: control.state.map.height * TILE,
  backgroundColor: "#8ea96a", pixelArt: true, scene: [scene], scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH } });

const grid = document.querySelector<HTMLDivElement>("#tile-grid")!;
const panel = document.querySelector<HTMLDivElement>("#panel")!;
const dialog = document.querySelector<HTMLDialogElement>("#confirmation")!;
let aiTimer: ReturnType<typeof setTimeout> | undefined;
let confirmAction: (() => void) | undefined;

function safely(action: () => void) {
  try { action(); document.querySelector("#error")!.textContent = ""; }
  catch (error) { document.querySelector("#error")!.textContent = error instanceof Error ? error.message : String(error); }
  render();
}

function showConfirmation(title: string, description: string, action: () => void) {
  document.querySelector("#dialog-title")!.textContent = title;
  document.querySelector("#dialog-description")!.textContent = description;
  confirmAction = action;
  dialog.showModal();
}
document.querySelector("#dialog-cancel")!.addEventListener("click", () => dialog.close());
document.querySelector("#dialog-confirm")!.addEventListener("click", () => { dialog.close(); safely(() => confirmAction?.()); });
document.querySelector("#restart")!.addEventListener("click", () => showConfirmation("Restart battle?", "All progress in this encounter will be lost.", () => { clearTimeout(aiTimer); aiTimer = undefined; control.restart(); }));
document.querySelector("#end-phase")!.addEventListener("click", () => showConfirmation("End player phase?", "Any remaining unit actions will be forfeited.", () => control.endPhase()));
document.querySelector("#back")!.addEventListener("click", () => safely(() => control.cancel()));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !dialog.open) { event.preventDefault(); safely(() => control.cancel()); }
});

for (let y = 0; y < control.state.map.height; y++) for (let x = 0; x < control.state.map.width; x++) {
  const tile = document.createElement("button");
  tile.className = "tile-hit";
  tile.dataset.x = String(x); tile.dataset.y = String(y);
  tile.tabIndex = x === 1 && y === 5 ? 0 : -1;
  tile.addEventListener("click", () => safely(() => control.clickTile({ x, y })));
  const inspect = () => {
    const terrain = terrainAt(control.state, { x, y });
    document.querySelector("#terrain")!.textContent = `${terrain.name}  /  DEF ${terrain.defense}  /  AVO ${terrain.avoid}`;
    document.querySelector("#coordinates")!.textContent = `${String.fromCharCode(65 + x)}${y + 1}`;
  };
  tile.addEventListener("pointerenter", inspect);
  tile.addEventListener("focus", inspect);
  tile.addEventListener("keydown", (event) => {
    const directions: Record<string, Position> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    const next = grid.querySelector<HTMLButtonElement>(`[data-x="${x + direction.x}"][data-y="${y + direction.y}"]`);
    if (next) { tile.tabIndex = -1; next.tabIndex = 0; next.focus(); }
  });
  grid.append(tile);
}

function command(label: string, handler: () => void, options: { icon?: keyof typeof icons; disabled?: boolean; detail?: string; primary?: boolean } = {}) {
  const button = document.createElement("button");
  button.className = `command ${options.primary ? "primary" : ""}`;
  button.disabled = options.disabled ?? false;
  if (options.icon) button.append(createElement(icons[options.icon], { width: 18, height: 18, "aria-hidden": "true" }));
  const text = document.createElement("span"); text.textContent = label; button.append(text);
  if (options.detail) { const detail = document.createElement("small"); detail.textContent = options.detail; button.append(detail); }
  button.addEventListener("click", () => safely(handler));
  panel.append(button);
  return button;
}

function renderPanel() {
  const { state, mode, selectedId, inspectedId } = control;
  const unit = state.units[selectedId ?? inspectedId ?? ""];
  const headings = { idle: "Company", move: "Movement", command: "Commands", weapons: "Weapons", target: "Attack Target", forecast: "Combat Forecast", items: "Inventory", staff: "Heal Target", canto: "Canto", "canto-command": "Canto Commands",
    "trade-target": "Trade Partner", "trade-own": "Offer Item", "trade-other": "Receive Item", "trade-confirm": "Confirm Trade",
    "rescue-target": "Rescue Ally", "rescue-confirm": "Confirm Rescue", "drop-target": "Drop Destination", "drop-confirm": "Confirm Drop", "take-target": "Choose Carrier", "take-confirm": "Confirm Take", "give-target": "Choose Receiver", "give-confirm": "Confirm Give", "promotion-confirm": "Confirm Promotion" };
  document.querySelector("#panel-title")!.textContent = headings[mode];
  panel.replaceChildren();
  if (unit && isOnMap(unit)) {
    const stats = getEffectiveStats(state, unit.id);
    const item = unit.equippedItemId ? getItemDefinition(state, unit.equippedItemId).name : "Unarmed";
    panel.innerHTML = `<div class="unit-heading"><span class="unit-badge ${unit.faction}">${unit.name[0]}</span><div><h3>${unit.name}</h3><span>${state.classes[unit.classId].name}</span></div><strong class="unit-state">${unit.hasActed ? "DONE" : unit.faction === "enemy" ? "ENEMY" : "READY"}</strong></div>
      <div class="hp-line"><span>HP</span><strong>${unit.stats.hp}<small> / ${unit.stats.maxHp}</small></strong><progress value="${unit.stats.hp}" max="${unit.stats.maxHp}" aria-label="${unit.name} HP"></progress></div>
      <dl class="stats">${[["STR", stats.str], ["MAG", stats.mag], ["SKL", stats.skl], ["SPD", stats.spd], ["LCK", stats.lck], ["DEF", stats.def], ["RES", stats.res], ["CON", stats.con], ["MOV", stats.mov], ["AID", calculateAid(state, unit.id)]].map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join("")}</dl><div class="equipment"><span data-icon="swords"></span>${item}</div>`;
    if (unit.rescuedUnitId) {
      const carrying = document.createElement("p"); carrying.className = "support-status"; carrying.id = "carrying";
      carrying.textContent = `Carrying ${state.units[unit.rescuedUnitId].name}. Skill and Speed are halved. Carrier combat is unavailable pending validation.`;
      panel.append(carrying);
    }
    if (["move", "canto", "canto-command"].includes(mode)) {
      const budget = document.createElement("p"); budget.className = "support-status"; budget.id = "movement-budget";
      budget.textContent = `Movement remaining: ${unit.stats.mov - (state.activation?.movementSpent ?? 0)}${mode.startsWith("canto") ? ". Canto: move, then Wait. Back cancels only the destination." : ""}`;
      panel.append(budget);
    }
  }
  if (mode === "idle") {
    if (!unit) panel.innerHTML = `<p class="section-label">Eastern Company</p>`;
    for (const ally of Object.values(state.units).filter((u) => u.faction === "player")) {
      command(ally.name, () => control.clickTile(ally.position), { disabled: !isOnMap(ally) || state.phase !== "player" || control.finished, detail: ally.carriedBy ? `Carried by ${state.units[ally.carriedBy].name}` : !isOnMap(ally) ? "Fallen" : `${ally.stats.hp}/${ally.stats.maxHp} HP${ally.hasActed ? " / Done" : ""}` });
    }
    return;
  }
  if (!unit) return;
  const weapons = unit.inventory.filter((id) => canUseItem(state, unit.id, id) && getItemDefinition(state, id).itemType === "weapon");
  const staves = unit.inventory.filter((id) => canUseItem(state, unit.id, id) && getItemDefinition(state, id).itemType === "staff");
  if (mode === "canto-command") {
    command("Wait", () => control.execute({ type: "wait", unitId: unit.id }), { icon: "shield" });
  } else if (mode === "command") {
    command("Attack", () => { control.mode = "weapons"; }, { icon: "swords", disabled: !weapons.length || Boolean(unit.rescuedUnitId) });
    for (const id of staves) command("Heal", () => control.chooseWeapon(id), { icon: "heart", detail: `${state.itemInstances[id].uses} uses` });
    command("Items", () => { control.mode = "items"; }, { icon: "bag", disabled: !unit.inventory.length });
    command("Trade", () => control.beginSupport("trade"), { icon: "bag", disabled: !control.alliedTargets("trade").length });
    if (state.activation?.committed) {
      const limit = document.createElement("p"); limit.className = "support-status";
      limit.textContent = state.activation?.postTakeTrade === true ? "Take committed. One first Trade is available with an eligible ally or the carried passenger. Back finishes commands without undoing Take." : "Support action committed. Further trades this activation await validation. Back finishes commands without undoing the action.";
      panel.append(limit);
    }
    command("Rescue", () => control.beginSupport("rescue"), { icon: "shield", disabled: !control.alliedTargets("rescue").length });
    command("Give", () => control.beginSupport("give"), { icon: "shield", disabled: !control.alliedTargets("give").length });
    command("Take", () => control.beginSupport("take"), { icon: "shield", disabled: !control.alliedTargets("take").length });
    if (unit.rescuedUnitId) command("Drop", () => control.beginSupport("drop"), { icon: "shield", disabled: !control.dropTargets().length });
    command("Wait", () => control.execute({ type: "wait", unitId: unit.id }), { icon: "shield" });
  } else if (mode === "weapons") {
    for (const id of weapons) command(getItemDefinition(state, id).name, () => control.chooseWeapon(id), { icon: "swords", detail: `${state.itemInstances[id].uses} uses` });
  } else if (mode === "items") {
    for (const id of unit.inventory) {
      const item = getItemDefinition(state, id);
      const action = item.itemType === "weapon" ? { type: "equip" as const, unitId: unit.id, itemInstanceId: id } : { type: "useItem" as const, unitId: unit.id, itemInstanceId: id };
      command(`${item.itemType === "weapon" ? "Equip" : "Use"} ${item.name}`, () => control.execute(action), { detail: `${state.itemInstances[id].uses}/${item.maxUses}`, disabled: Boolean(actionError(state, action)) });
    }
  } else if (mode === "trade-target" || mode === "rescue-target" || mode === "take-target" || mode === "give-target") {
    const kind = mode === "trade-target" ? "trade" : mode === "take-target" ? "take" : mode === "give-target" ? "give" : "rescue";
    for (const id of control.alliedTargets(kind)) {
      const ally = state.units[id];
      command(`${kind === "trade" ? "Trade with" : kind === "take" ? "Take from" : kind === "give" ? "Give to" : "Rescue"} ${ally.name}`, () => control.clickTile(ally.position), { detail: kind === "take" ? `Carrying ${state.units[ally.rescuedUnitId!].name}` : kind === "rescue" ? `CON ${ally.stats.con} / AID ${calculateAid(state, unit.id)}` : `${ally.inventory.length}/5 items` });
    }
  } else if (mode === "trade-own" || mode === "trade-other") {
    const owner = mode === "trade-own" ? unit : state.units[control.targetId!];
    for (const slot of control.inventorySlots(owner.id)) {
      const id = owner.inventory[slot];
      const label = `${owner.name}: ${id ? getItemDefinition(state, id).name : "Empty slot"}`;
      const action = mode === "trade-other" ? { type: "trade" as const, unitId: unit.id, targetId: owner.id, unitSlot: control.tradeUnitSlot!, targetSlot: slot } : undefined;
      const eligible = action ? !actionError(state, action) : control.inventorySlots(control.targetId!).some((targetSlot) =>
        !actionError(state, { type: "trade", unitId: unit.id, targetId: control.targetId!, unitSlot: slot, targetSlot }));
      command(label, () => control.chooseTradeSlot(slot), { detail: id ? `${state.itemInstances[id].uses} uses` : "Receive an item", disabled: !eligible });
    }
  } else if (mode === "trade-confirm") {
    const ally = state.units[control.targetId!];
    const nameAt = (inventory: string[], slot: number) => inventory[slot] ? getItemDefinition(state, inventory[slot]).name : "Empty slot";
    const preview = document.createElement("p"); preview.className = "support-status";
    preview.textContent = `${unit.name}: ${nameAt(unit.inventory, control.tradeUnitSlot!)} ↔ ${ally.name}: ${nameAt(ally.inventory, control.tradeTargetSlot!)}. Confirm commits this exchange and movement; commands stay available.`;
    panel.append(preview);
    command("Confirm Trade", () => control.confirmSupport(), { primary: true, icon: "bag" });
  } else if (mode === "rescue-confirm") {
    const preview = document.createElement("p"); preview.className = "support-status";
    preview.textContent = `Rescue ${state.units[control.targetId!].name}? The passenger leaves the map. Confirm commits the action${state.classes[unit.classId].canto ? " and uses only remaining movement for Canto" : " and ends the unit's turn"}.`;
    panel.append(preview);
    command("Confirm Rescue", () => control.confirmSupport(), { primary: true, icon: "shield" });
  } else if (mode === "give-confirm") {
    const preview = document.createElement("p");
    preview.textContent = `Give ${state.units[unit.rescuedUnitId!].name} to ${state.units[control.targetId!].name}? Confirm commits the transfer and movement; commands stay available.`;
    panel.append(preview);
    command("Confirm Give", () => control.confirmSupport(), { icon: "shield" });
  } else if (mode === "take-confirm") {
    const donor = state.units[control.targetId!];
    const preview = document.createElement("p"); preview.className = "support-status";
    preview.textContent = `Take ${state.units[donor.rescuedUnitId!].name} from ${donor.name}? Confirm commits the transfer and movement; commands stay available.`;
    panel.append(preview);
    command("Confirm Take", () => control.confirmSupport(), { primary: true, icon: "shield" });
  } else if (mode === "drop-target") {
    for (const to of control.dropTargets()) command(`Drop at ${String.fromCharCode(65 + to.x)}${to.y + 1}`, () => control.clickTile(to), { detail: terrainAt(state, to).name });
  } else if (mode === "drop-confirm") {
    const to = control.dropPosition!;
    const preview = document.createElement("p"); preview.className = "support-status";
    preview.textContent = `Drop ${state.units[unit.rescuedUnitId!].name} at ${String.fromCharCode(65 + to.x)}${to.y + 1}? That ally's action ends for this player phase.`;
    panel.append(preview);
    command("Confirm Drop", () => control.confirmSupport(), { primary: true, icon: "shield" });
  } else if (mode === "target" || mode === "staff") {
    const targets = control.targets();
    const label = document.createElement("p"); label.className = "section-label"; label.textContent = getItemDefinition(state, control.weaponId!).name; panel.append(label);
    for (const id of targets) command(state.units[id].name, () => control.clickTile(state.units[id].position), { detail: `${state.units[id].stats.hp} HP`, icon: mode === "staff" ? "heart" : "swords" });
    if (!targets.length) { const text = document.createElement("p"); text.className = "empty"; text.textContent = "No targets in range"; panel.append(text); }
  } else if (mode === "forecast") {
    const forecast = control.forecast()!;
    const target = state.units[control.targetId!];
    const box = document.createElement("section"); box.className = "forecast";
    const damage = (side: typeof forecast.attacker) => side.canCounter ? `${side.damage}${side.attackCount > 1 ? ` x${side.attackCount}` : ""}` : "--";
    box.innerHTML = `<div class="forecast-names"><strong>${unit.name}</strong><span>VS</span><strong>${target.name}</strong></div>
      <div class="forecast-weapons"><span>${getItemDefinition(state, control.weaponId!).name}</span><span>${target.equippedItemId ? getItemDefinition(state, target.equippedItemId).name : "Unarmed"}</span></div>
      <div class="forecast-row"><strong>${unit.stats.hp}</strong><span>HP</span><strong>${target.stats.hp}</strong></div>
      <div class="forecast-row damage"><strong>${damage(forecast.attacker)}</strong><span>DMG</span><strong>${damage(forecast.defender)}</strong></div>
      <div class="forecast-row"><strong>${forecast.attacker.hit}%</strong><span>HIT</span><strong>${forecast.defender.canCounter ? `${forecast.defender.hit}%` : "--"}</strong></div>
      <div class="forecast-row"><strong>${forecast.attacker.crit}%</strong><span>CRIT</span><strong>${forecast.defender.canCounter ? `${forecast.defender.crit}%` : "--"}</strong></div>`;
    panel.append(box);
    command("Confirm Attack", () => control.confirmCombat(), { primary: true, icon: "swords" });
  }
}

function render() {
  scene.redraw();
  const { state, mode } = control;
  const result = evaluateObjective(state);
  document.querySelector("#phase")!.innerHTML = `<span class="phase-dot ${state.phase}"></span><strong>${state.phase === "player" ? "Player" : state.phase === "enemy" ? "Enemy" : "Ally"} Phase</strong><span class="turn">TURN ${String(state.turn).padStart(2, "0")}</span>`;
  document.querySelector("#remaining")!.textContent = `${Object.values(state.units).filter((u) => u.faction === "player" && isOnMap(u) && !u.hasActed).length} ready`;
  (document.querySelector("#back") as HTMLButtonElement).disabled = mode === "idle" || state.phase !== "player" || control.finished;
  (document.querySelector("#end-phase") as HTMLButtonElement).disabled = mode !== "idle" || state.phase !== "player" || control.finished;
  for (const tile of grid.querySelectorAll<HTMLButtonElement>("button")) {
    const position = { x: Number(tile.dataset.x), y: Number(tile.dataset.y) };
    const unit = unitAt(state, position);
    tile.setAttribute("aria-label", `${String.fromCharCode(65 + position.x)}${position.y + 1}, ${terrainAt(state, position).name}${unit ? `, ${unit.name}, ${unit.stats.hp} HP${unit.hasActed ? ", done" : ""}${unit.rescuedUnitId ? `, carrying ${state.units[unit.rescuedUnitId].name}` : ""}` : ""}`);
    tile.disabled = control.finished || state.phase !== "player";
  }
  renderPanel();
  document.querySelector("#outcome")!.innerHTML = result.victory || result.defeat ? `<div class="result ${result.defeat ? "loss" : ""}"><span>ENCOUNTER COMPLETE</span><h2>${result.victory ? "Victory" : "Defeat"}</h2><p>${result.victory ? "The watchpost is secured." : "Rowan has fallen."}</p></div>` : "";
  document.querySelector("#log")!.replaceChildren(...state.log.slice(-5).reverse().map((entry) => { const li = document.createElement("li"); li.textContent = entry; return li; }));
  document.body.dataset.mode = mode;
  paintIcons();
  if (state.phase !== "player" && !control.finished && !aiTimer) {
    aiTimer = setTimeout(() => { aiTimer = undefined; safely(() => control.enemyStep()); }, 450);
  }
}

render();
