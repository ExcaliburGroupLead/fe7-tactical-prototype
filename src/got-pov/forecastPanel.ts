import type { PrecombatForecast, PrecombatSide } from "./combatForecast";

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

/** In-game confirmation surface. Only callbacks can commit or cancel; rendering
 * never calls the combat resolver or writes a save. */
export function renderForecastPanel(panel: HTMLElement, forecast: PrecombatForecast, cancel: () => void, confirm: () => void): void {
  panel.replaceChildren();
  panel.setAttribute("aria-label", "Attack forecast");
  const heading = element("h2", "Attack forecast"); heading.id = "pov-forecast-title";
  panel.append(heading);
  const body = element("div"); body.id = "pov-forecast";
  body.dataset.model = forecast.model;
  body.setAttribute("role", "region"); body.setAttribute("aria-labelledby", heading.id);
  body.tabIndex = 0; // Native keyboard scrolling when the viewport is short.
  panel.append(body);
  if (forecast.model !== "fe7") body.append(element("p", "Legacy combat · guaranteed hits", "pov-forecast-rule-label"));
  const table = element("table"); table.className = "pov-forecast-table";
  table.setAttribute("aria-label", "Combat comparison");
  const head = table.createTHead().insertRow();
  const unitHeading = (side: PrecombatSide, role: string) => {
    const cell = element("th"); cell.scope = "col"; cell.dataset.unitId = side.id;
    cell.append(element("span", role, "pov-forecast-role"), element("strong", side.name), element("small", side.weaponName), element("small", side.className, "pov-forecast-class"));
    return cell;
  };
  const versus = element("th", "VS"); versus.scope = "col"; versus.className = "pov-forecast-stat";
  head.append(unitHeading(forecast.attacker, "Attacker"), versus, unitHeading(forecast.defender, "Defender"));
  const rows = table.createTBody();
  const metric = (key: string, label: string, value: (side: PrecombatSide) => string) => {
    const row = rows.insertRow(); row.dataset.stat = key;
    const name = element("th", label); name.scope = "row";
    const left = element("td", value(forecast.attacker)); left.dataset.side = "attacker";
    const right = element("td", value(forecast.defender)); right.dataset.side = "defender";
    row.append(left, name, right);
  };
  metric("hp", "HP", side => `${side.hp}/${side.maxHp}${side.hpAfter !== undefined ? ` → ${side.hpAfter}` : ""}`);
  metric("damage", "DMG", side => side.damageLabel);
  metric("hit", "HIT", side => side.hit === null ? "—" : `${side.hit}%`);
  metric("crit", "CRIT", side => side.crit === null ? "—" : `${side.crit}%`);
  metric("speed", "AS", side => String(side.attackSpeed));
  metric("range", "RNG", side => side.range);
  metric("uses", "USES", side => side.uses);
  body.append(table);
  const reactions = element("div", undefined, "pov-forecast-reactions");
  const counter = element("p", forecast.counter); counter.id = "pov-forecast-counter";
  const followup = element("p", forecast.followup); followup.id = "pov-forecast-followup";
  reactions.append(counter, followup); body.append(reactions);
  const order = element("ol"); order.id = "pov-exchange-order";
  for (const strike of forecast.order) {
    const line = element("li", `${strike.role === "initial" ? "Opening" : strike.role === "counter" ? "Counter" : "Follow-up"}: ${strike.text}`);
    line.dataset.strikeRole = strike.role; order.append(line);
  }
  const details = element("details"); details.id = "pov-forecast-details";
  details.append(element("summary", "Unit stats, weapons & attack order"));
  const columns = element("div", undefined, "pov-forecast-details-columns");
  for (const side of [forecast.attacker, forecast.defender]) {
    const column = element("section"); column.append(element("h3", side.name));
    const list = element("dl");
    for (const [name, value] of side.details) { const item = element("div"); item.append(element("dt", name), element("dd", value)); list.append(item); }
    column.append(list); columns.append(column);
  }
  details.append(columns, order); body.append(details);
  const explanation = element("p", forecast.explanation, "pov-forecast-explanation"); explanation.id = "pov-forecast-explanation"; body.append(explanation);
  if (forecast.attacker.hpAfter !== undefined && forecast.defender.hpAfter !== undefined) body.append(element("p", `Final HP: ${forecast.attacker.name} ${forecast.attacker.hpAfter}; ${forecast.defender.name} ${forecast.defender.hpAfter}.`, "pov-forecast-final"));
  const actions = element("div", undefined, "pov-forecast-actions");
  const cancelButton = element("button", "Cancel attack"); cancelButton.id = "pov-back"; cancelButton.addEventListener("click", cancel);
  const confirmButton = element("button", "Confirm attack"); confirmButton.id = "pov-confirm-attack"; confirmButton.addEventListener("click", confirm);
  actions.append(cancelButton, confirmButton); panel.append(actions);
}
