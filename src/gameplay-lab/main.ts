import "./styles.css";
import { exampleProgression as config } from "./example";
import { draftRoster } from "./roster";
import { simulateGrowth } from "./growth";
import { advanceClass, availableAdvancements, createProgressionState, getClassBenefits, getLevel, grantExperience, type ProgressionTransition } from "./progression";

let state = createProgressionState(config, "soldier");
let history = ["Created a new Foot Soldier test unit."];
let comparisonLevels = 9;
let comparisonSeed = 7;
const root = document.querySelector<HTMLElement>("#gameplay-lab")!;
root.innerHTML = `
  <header><p class="eyebrow">SEPARATE GAME · MECHANICS WORKBENCH</p><h1>Class &amp; advancement lab</h1>
  <p>Try fixed classes and defined promotion paths with a neutral training unit.</p></header>
  <aside class="notice"><strong>Provisional test data</strong><p>Class names, XP thresholds and bonuses are experiments. Story characters, scenes and artwork remain with the other workstream.</p></aside>
  <div class="lab-layout">
    <section class="card" aria-labelledby="unit-heading"><h2 id="unit-heading">Test trainee</h2><h3 id="lab-class"></h3><p id="lab-role"></p>
      <dl class="metrics"><div><dt>Career level</dt><dd id="lab-level"></dd></div><div><dt>Career XP</dt><dd id="lab-xp"></dd></div></dl>
      <p id="lab-next"></p><h3>Current class bonuses</h3><dl id="lab-benefits" class="bonuses"></dl>
      <p id="lab-abilities"></p><p class="muted">Ability tags describe proposed class training; their combat effects are not implemented in this lab.</p>
      <div id="lab-role-plan"></div>
    </section>
    <section class="card" aria-labelledby="progression-heading"><h2 id="progression-heading">Progression</h2>
      <p>Test an XP award without choosing its eventual combat or objective source.</p>
      <div class="actions"><button id="award-small">Award 25 XP</button><button id="award-level">Award 100 XP</button></div>
      <h3>Defined promotion path</h3><div id="lab-promotion-options"></div><p id="lab-error" role="alert"></p>
      <p class="muted">This experiment preserves career level and XP on promotion. Promotion resets, class levels, growths and final caps remain design decisions.</p>
    </section>
    <section class="card"><h2>New test unit</h2><p>Start a fresh trainee on another fixed class path. This replaces the test unit; it does not reclass the current one.</p>
      <div class="actions"><button id="new-soldier">New soldier test unit</button><button id="new-scout">New scout test unit</button><button id="new-pikeman">New pikeman test unit</button><button id="new-archer">New archer test unit</button><button id="new-rider">New rider test unit</button><button id="new-medic">New medic test unit</button></div>
      <p class="muted">Example settings: 100 XP per career level, promotion eligible at level 5, test cap at level 10. XP beyond the test cap is discarded. Growth comparisons below are separate experiments and do not apply stats to the trainee.</p>
    </section>
    <section class="card"><h2>Progression record</h2><ol id="lab-log" aria-live="polite"></ol></section>
    <section class="card wide-card" aria-labelledby="growth-heading"><h2 id="growth-heading">Compare growth methods</h2>
      <p>Compare fixed cumulative growth with one reproducible random trajectory for the same starting role. No growth method has been selected for the game.</p>
      <div class="growth-inputs"><label for="growth-levels">Level-ups to simulate<input id="growth-levels" type="number" min="0" max="20" step="1" value="9"></label><label for="growth-seed">Random seed<input id="growth-seed" type="number" min="0" max="4294967295" step="1" value="7"></label><button id="compare-growth">Compare growth</button></div>
      <p id="lab-growth-context"></p><table id="lab-growth-table"><thead><tr><th scope="col">Attribute</th><th scope="col">Base</th><th scope="col">Fixed</th><th scope="col">Seeded</th></tr></thead><tbody></tbody></table>
      <p id="lab-growth-error" role="alert"></p><p class="muted">Rates and stat labels are provisional. Fixed growth rounds accumulated gains down; seeded growth varies by level. Both respect caps. This is one random sample, not an estimate of the average. Movement, class bonuses and promotion bonuses are excluded. Changing test XP or promoting does not reroll this preview.</p>
    </section>
    <section class="card wide-card"><h2>Draft class roster</h2><p>These are proposed tactical jobs. Equipment, reach, counters, reconnaissance and care effects still need combat prototypes; the roster is not a claim that those mechanics are already implemented.</p><div id="lab-roster" class="roster-grid"></div></section>
  </div>`;

const text = (selector: string, value: string) => { root.querySelector(selector)!.textContent = value; };
const name = (classId: string) => config.classDefinitions.find(entry => entry.id === classId)!.name;

function apply(transition: ProgressionTransition) {
  state = transition.state;
  for (const event of transition.events) {
    history.push(event.type === "level-up" ? `Career level: ${event.fromLevel} → ${event.toLevel}.` : `Promoted: ${name(event.fromClassId)} → ${name(event.toClassId)}.`);
  }
  history = history.slice(-20);
}

function act(action: () => void) {
  try { action(); text("#lab-error", ""); }
  catch (error) { text("#lab-error", error instanceof Error ? error.message : String(error)); }
  render();
}

function newUnit(classId: string) {
  state = createProgressionState(config, classId);
  history = [`Created a new ${name(classId)} test unit.`];
  (root.querySelector("#growth-levels") as HTMLInputElement).value = String(comparisonLevels);
  (root.querySelector("#growth-seed") as HTMLInputElement).value = String(comparisonSeed);
  text("#lab-growth-error", "");
}

root.querySelector("#award-small")!.addEventListener("click", () => act(() => apply(grantExperience(state, 25, config))));
root.querySelector("#award-level")!.addEventListener("click", () => act(() => apply(grantExperience(state, 100, config))));
root.querySelector("#new-soldier")!.addEventListener("click", () => act(() => newUnit("soldier")));
root.querySelector("#new-scout")!.addEventListener("click", () => act(() => newUnit("scout")));
for (const [buttonId, classId] of [["pikeman", "pikeman"], ["archer", "archer"], ["rider", "rider"], ["medic", "field-medic"]]) {
  root.querySelector(`#new-${buttonId}`)!.addEventListener("click", () => act(() => newUnit(classId)));
}

function roleForUnit() {
  const role = draftRoster.find(entry => entry.id === state.advancementHistory[0]);
  if (!role) throw new Error("No growth profile for this test unit's starting role");
  return role;
}

function renderGrowth() {
  const role = roleForUnit();
  const fixed = simulateGrowth(role.growth, comparisonLevels, "fixed", comparisonSeed);
  const seeded = simulateGrowth(role.growth, comparisonLevels, "seeded-random", comparisonSeed);
  text("#lab-growth-context", `${role.name}: ${comparisonLevels} level-ups from the same base, seed ${comparisonSeed}. Promotion bonuses are not included.`);
  const body = root.querySelector("#lab-growth-table tbody")!;
  body.replaceChildren();
  for (const stat of Object.keys(role.growth.startingStats)) {
    const row = document.createElement("tr"); row.dataset.stat = stat;
    const heading = document.createElement("th"); heading.scope = "row";
    const label = document.createElement("span"); label.textContent = stat[0].toUpperCase() + stat.slice(1);
    const rate = document.createElement("small"); rate.textContent = `${role.growth.rates[stat]}% · cap ${role.growth.caps[stat]}`;
    heading.append(label, rate); row.append(heading);
    for (const value of [role.growth.startingStats[stat], fixed.stats[stat], seeded.stats[stat]]) {
      const cell = document.createElement("td"); cell.textContent = String(value); row.append(cell);
    }
    body.append(row);
  }
}

root.querySelector("#compare-growth")!.addEventListener("click", () => {
  try {
    const rawLevels = (root.querySelector("#growth-levels") as HTMLInputElement).value.trim();
    const rawSeed = (root.querySelector("#growth-seed") as HTMLInputElement).value.trim();
    if (!rawLevels || !rawSeed) throw new Error("Enter both a level-up count and a seed.");
    const levels = Number(rawLevels);
    const seed = Number(rawSeed);
    if (!Number.isSafeInteger(levels) || levels < 0 || levels > 20) throw new Error("Choose 0 to 20 whole level-ups for this comparison.");
    simulateGrowth(roleForUnit().growth, levels, "seeded-random", seed);
    comparisonLevels = levels; comparisonSeed = seed;
    renderGrowth(); text("#lab-growth-error", "");
  } catch (error) { text("#lab-growth-error", error instanceof Error ? error.message : String(error)); }
});

const roster = root.querySelector("#lab-roster")!;
for (const role of draftRoster) {
  const item = document.createElement("article"); item.className = "roster-entry";
  const heading = document.createElement("h3"); heading.textContent = `${role.name} → ${role.promotionName}`;
  const job = document.createElement("p"); job.textContent = role.job;
  item.append(heading, job); roster.append(item);
}

function render() {
  const level = getLevel(state, config);
  const definition = config.classDefinitions.find(entry => entry.id === state.classId)!;
  const benefits = getClassBenefits(state, config);
  text("#lab-class", definition.name);
  text("#lab-role", definition.role ?? "");
  text("#lab-level", String(level));
  text("#lab-xp", String(state.xp));
  const next = config.levelThresholds[level];
  text("#lab-next", next === undefined ? "Test level cap reached." : `${next - state.xp} XP until the next career level.`);
  for (const selector of ["#award-small", "#award-level"]) (root.querySelector(selector) as HTMLButtonElement).disabled = next === undefined;
  const bonusList = root.querySelector("#lab-benefits")!;
  bonusList.replaceChildren();
  for (const [stat, value] of Object.entries(benefits.statModifiers)) {
    const row = document.createElement("div");
    const key = document.createElement("dt"); key.textContent = stat;
    const amount = document.createElement("dd"); amount.textContent = value > 0 ? `+${value}` : String(value);
    row.append(key, amount); bonusList.append(row);
  }
  text("#lab-abilities", `Training tags: ${benefits.abilityIds.join(", ") || "none"}`);
  const role = roleForUnit();
  const rolePlan = root.querySelector("#lab-role-plan")!;
  rolePlan.replaceChildren();
  for (const description of [`Proposed job: ${role.job}.`, `Proposed equipment: ${role.proposedEquipment.join(", ")}.`, `Strength: ${role.strengths}`, `Tradeoff: ${role.tradeoffs}`]) {
    const paragraph = document.createElement("p"); paragraph.textContent = description; rolePlan.append(paragraph);
  }
  const promotions = root.querySelector("#lab-promotion-options")!;
  promotions.replaceChildren();
  const eligible = new Set(availableAdvancements(state, config).map(edge => edge.toClassId));
  const paths = config.advancements.filter(edge => edge.fromClassId === state.classId);
  for (const path of paths) {
    const explanation = document.createElement("p"); explanation.textContent = `Requires career level ${path.minimumLevel}${path.requiredAbilityIds?.length ? ` and ${path.requiredAbilityIds.join(", ")}` : ""}.`;
    const button = document.createElement("button"); button.textContent = `Promote to ${name(path.toClassId)}`;
    button.disabled = !eligible.has(path.toClassId);
    button.addEventListener("click", () => act(() => apply(advanceClass(state, path.toClassId, config))));
    promotions.append(explanation, button);
  }
  if (!paths.length) { const end = document.createElement("p"); end.textContent = "End of this test promotion path. No further class change is defined."; promotions.append(end); }
  root.querySelector("#lab-log")!.replaceChildren(...history.map(entry => { const item = document.createElement("li"); item.textContent = entry; return item; }));
  renderGrowth();
}

render();
