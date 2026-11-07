import type { PrecombatForecast } from "./combatForecast";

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
  panel.append(body);
  const essential = element("div", undefined, "pov-forecast-essential");
  essential.setAttribute("aria-label", "Essential combat comparison");
  for (const [role, side] of [["attacker", forecast.attacker], ["defender", forecast.defender]] as const) {
    const card = element("section", undefined, "pov-forecast-side"); card.dataset.role = role; card.dataset.unitId = side.id;
    card.setAttribute("aria-label", `${role === "attacker" ? "Attacker" : "Defender"}: ${side.name}`);
    const header = element("header"); header.append(element("strong", side.name), element("small", side.weaponName)); card.append(header);
    const stats = element("dl", undefined, "pov-forecast-core-stats");
    const metric = (key: string, label: string, value: string) => {
      const row = element("div"); row.dataset.stat = key;
      const cell = element("dd", value); cell.dataset.side = role;
      row.append(element("dt", label), cell); stats.append(row);
    };
    metric("hp", "HP", `${side.hp}/${side.maxHp}`);
    metric("damage", "DMG", side.damageLabel);
    metric("hit", "HIT", side.hit === null ? "—" : `${side.hit}%`);
    metric("crit", "CRIT", side.crit === null ? "—" : `${side.crit}%`);
    card.append(stats); essential.append(card);
  }
  body.append(essential);
  const secondary = element("div"); secondary.id = "pov-forecast-secondary"; secondary.tabIndex = 0;
  secondary.setAttribute("role", "region"); secondary.setAttribute("aria-label", "Additional combat details"); body.append(secondary);
  const reactions = element("div", undefined, "pov-forecast-reactions");
  const counter = element("p", forecast.counter); counter.id = "pov-forecast-counter";
  const followup = element("p", forecast.followup); followup.id = "pov-forecast-followup";
  reactions.append(counter, followup);
  const order = element("ol"); order.id = "pov-exchange-order";
  for (const strike of forecast.order) {
    const line = element("li", `${strike.role === "initial" ? "Opening" : strike.role === "counter" ? "Counter" : "Follow-up"}: ${strike.text}`);
    line.dataset.strikeRole = strike.role; order.append(line);
  }
  const details = element("details"); details.id = "pov-forecast-details";
  details.append(element("summary", "Details: stats, weapons & attack order"));
  if (forecast.model !== "fe7") details.append(element("p", "Legacy combat · guaranteed hits", "pov-forecast-rule-label"));
  details.append(reactions);
  const columns = element("div", undefined, "pov-forecast-details-columns");
  for (const side of [forecast.attacker, forecast.defender]) {
    const column = element("section"); column.append(element("h3", side.name));
    const list = element("dl");
    for (const [name, value] of [["Class", side.className], ["Attack speed", String(side.attackSpeed)], ["Range", side.range], ["Uses", side.uses], ...side.details]) { const item = element("div"); item.append(element("dt", name), element("dd", value)); list.append(item); }
    column.append(list); columns.append(column);
  }
  details.append(columns, order); secondary.append(details);
  const explanation = element("p", forecast.explanation, "pov-forecast-explanation"); explanation.id = "pov-forecast-explanation"; details.append(explanation);
  if (forecast.attacker.hpAfter !== undefined && forecast.defender.hpAfter !== undefined) details.append(element("p", `Final HP: ${forecast.attacker.name} ${forecast.attacker.hpAfter}; ${forecast.defender.name} ${forecast.defender.hpAfter}.`, "pov-forecast-final"));
  const actions = element("div", undefined, "pov-forecast-actions");
  const cancelButton = element("button", "Cancel attack"); cancelButton.id = "pov-back"; cancelButton.addEventListener("click", cancel);
  const confirmButton = element("button", "Confirm attack"); confirmButton.id = "pov-confirm-attack"; confirmButton.addEventListener("click", confirm);
  actions.append(cancelButton, confirmButton); panel.append(actions);
}
