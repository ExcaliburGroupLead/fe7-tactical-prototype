import { trialFigureMarkup } from "../../got-pov/trialPixelPoses";
import type { CombatClip } from "../../got-pov/combatPresentation";
import { buildOriginalCombatClips } from "../../got-pov/originalCombatPresentation";
import { checkpointComparisonMessage, createCheckpointGuard, STALE_CHECKPOINT } from "../checkpointGuard";
import { orderedCheckpoint } from "../orderedCheckpoint";
import { CASTLE_BLACK_CONTENT, CASTLE_BLACK_KEY, createCastleBlackLesson, isPracticeDestination, LESSONS } from "./lesson";
import "./view.css";

const checkpoint = orderedCheckpoint(CASTLE_BLACK_KEY, CASTLE_BLACK_CONTENT, 0, LESSONS.length);
const instructions = [
  "Select Jon, choose the marked square, then choose Wait to commit the move. Back cancels a preview.",
  "Select Jon and his current square. Choose Attack, select the recruit, and read both sides of the forecast before confirming the practice exchange.",
  "Choose End Turn. This finishes the player phase. The practice bout ends here."
];

export function mountCastleBlack(container: HTMLElement, onReturn: () => void, onDone: () => void, play: (clips: readonly CombatClip[], done: () => void) => void): void {
  // Opt-in art proposal; the existing yard remains the default.
  const reviewYard = new URLSearchParams(location.search).get("castle-yard") === "review";
  const guard = createCheckpointGuard({
    getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value),
    removeItem: key => localStorage.removeItem(key)
  }, CASTLE_BLACK_KEY);
  const restored = guard.load(checkpoint.load);
  let index = restored.status === "valid" ? restored.checkpoint.passageIndex : 0;
  let battle = index === LESSONS.length ? undefined : createCastleBlackLesson(index);
  let notice: string = restored.status === "invalid" || restored.status === "unavailable" ? restored.message + " Practice can continue in this session." : "";
  let lastExchange = "";
  let saveFailed = false;
  let recovery: ReturnType<typeof checkpoint.load> | {status: "recheck"} | undefined =
    restored.status === "invalid" || restored.status === "unavailable" ? restored : undefined;
  const write = (target: number, replaceInvalid = false) => {
    const result = guard.write(storage => checkpoint.save(storage, target, replaceInvalid));
    saveFailed = !result.ok;
    notice = result.ok ? "Lesson checkpoint saved." : result.message;
    if (result.ok) recovery = undefined;
    else if (result.message === STALE_CHECKPOINT) {
      recovery = {status: "recheck"};
    }
    return result.ok;
  };
  const save = () => { if (!recovery) write(index); };
  const loadForRecovery = () => {
    recovery = guard.load(checkpoint.load);
    saveFailed = false;
    if (recovery.status === "missing") notice = "Nothing is saved. Choose Save open practice to keep your current progress.";
    else if (recovery.status === "valid") notice = "Saved practice found. Choose Resume saved practice to open it instead of this session.";
    else notice = recovery.message + " Practice can continue in this session.";
  };
  const switchLesson = (target: number) => {
    index = target;
    battle = index === LESSONS.length ? undefined : createCastleBlackLesson(index);
    lastExchange = "";
  };
  const resumeSaved = () => {
    if (recovery?.status !== "valid") return;
    const comparison = guard.compare();
    if (comparison !== "match") {
      notice = checkpointComparisonMessage(comparison);
      recovery = {status: "recheck"};
      return;
    }
    switchLesson(recovery.checkpoint.passageIndex);
    recovery = undefined;
    saveFailed = false;
    notice = "Saved practice resumed.";
  };
  const restartDamaged = () => {
    if (recovery?.status !== "invalid" || !window.confirm("Replace the damaged Castle Black checkpoint and restart practice? This discards the practice currently open in this tab.")) return;
    // Keep the pre-confirmation baseline: write() rechecks it before any change.
    if (write(0, true)) switchLesson(0);
  };
  const next = () => { index++; battle = index === LESSONS.length ? undefined : createCastleBlackLesson(index); save(); };

  const section = document.createElement("section");
  section.className = "pov-card castle-lesson"; section.dataset.testid = "castle-lesson";
  container.append(section);
  function render(focus?: string) {
    section.replaceChildren();
    let lessonHeading: HTMLElement | undefined;
    let nextControl: HTMLButtonElement | undefined;
    function info(tag: "h2" | "h3" | "p", value: string, key?: string) {
      const elem = document.createElement(tag); elem.textContent = value;
      if (key) { elem.dataset.testid = key; elem.setAttribute("role", "status"); }
      section.append(elem); return elem;
    }
    function button(parent: HTMLElement, caption: string, id: string, action: () => void | false, disabled = false) {
      const node = document.createElement("button"); node.type = "button"; node.textContent = caption; node.dataset.testid = id;
      node.disabled = disabled;
      node.onclick = () => {
        try { if (action() === false) return; }
        catch (error) { notice = error instanceof Error ? error.message : "That action could not be completed."; }
        if (section.isConnected) render(id);
      };
      parent.append(node); return node;
    }
    const title = info("h2", "Castle Black · Yard practice"); title.tabIndex = -1;
    info("p", "Jon trains in the yard as a recruit of the Night’s Watch. This is a practice vignette, before his vows.");
    button(section, "Return to chapter menu", "castle-return", onReturn);
    if (!battle) {
      lessonHeading = info("h3", "Training complete");
      lessonHeading.tabIndex = -1;
      info("p", "Your practice is complete. Continue the campaign to the Crossroads Inn and High Road briefing. Replay practice does not rewind the campaign.");
      button(section, "Continue the campaign", "castle-done", onDone);
      button(section, "Replay practice", "castle-replay", () => { index = 0; battle = createCastleBlackLesson(index); lastExchange = ""; save(); });
    } else {
      const controller = battle;
      lessonHeading = info("h3", `Lesson ${index+1} of ${LESSONS.length}: ${LESSONS[index]}`);
      lessonHeading.tabIndex = -1;
      info("p", instructions[index]);
      if (index < 2) {
        const board = document.createElement("div"); board.className = "castle-grid"; board.setAttribute("role", "group"); board.setAttribute("aria-label", "Practice grid"); section.append(board);
        if (reviewYard) board.dataset.yardReview = "true";
        const jon = controller.state.units.lord, partner = controller.state.units.bandit;
        for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) {
          const at = (p: {x:number;y:number}) => p.x === x && p.y === y;
          const name = at(jon.position) ? "Jon" : at(partner.position) ? "Watch recruit" : `Tile ${x+1}, ${y+1}`;
          const usable = controller.mode === "idle" && at(jon.position) ||
            controller.mode === "move" && (index === 1 ? at(jon.position) : isPracticeDestination(controller, {x,y})) ||
            controller.mode === "target" && at(partner.position) && controller.targets().includes(partner.id);
          const tile = button(board, name, `castle-tile-${x}-${y}`, () => { controller.clickTile({x,y}); }, !usable);
          tile.dataset.unit = at(jon.position) ? "jon" : at(partner.position) ? "recruit" : "";
          if (reviewYard && tile.dataset.unit) {
            const label = document.createElement("span");
            label.className = "castle-unit-label";
            label.textContent = name;
            label.setAttribute("aria-hidden", "true");
            // Preserve the same in-flow caption and accessible name as the control.
            tile.append(label);
            const team = tile.dataset.unit === "jon" ? "player" : "enemy";
            tile.insertAdjacentHTML("afterbegin", trialFigureMarkup({ team }, "sword", "ready"));
          }
          if (usable) {
            tile.dataset.active = "true";
            nextControl ??= tile;
          }
        }
      }
      const commands = document.createElement("div"); commands.className = "castle-commands"; section.append(commands);
      if (index === 0 && controller.mode === "command")
        nextControl = button(commands, "Wait", "castle-wait", () => { controller.execute({type: "wait", unitId: "lord"}); next(); });
      if (index === 1 && controller.mode === "command")
        nextControl = button(commands, "Attack", "castle-attack", () => controller.chooseWeapon(controller.state.units.lord.equippedItemId!));
      const forecast = controller.forecast();
      if (forecast) {
        const side = (name: string, data: typeof forecast.attacker) => data.canCounter ?
          `${name}: ${data.damage} damage, ${data.hit}% Hit, ${data.crit}% Crit, ${data.attackCount} strike(s)` : `${name}: no counter`;
        const p = info("p", `Combat forecast. ${side("Jon", forecast.attacker)}. ${side("Watch recruit", forecast.defender)}.`, "castle-forecast");
        p.className = "castle-forecast";
        p.id = "castle-combat-forecast";
        nextControl = button(commands, "Confirm practice attack", "castle-confirm", () => {
          const before = controller.previewState();
          const result = controller.confirmCombat();
          lastExchange = controller.state.log.filter(line => !/phase|turn/i.test(line)).slice(0, 3).join(" ");
          next();
          render();
          const focusNext = () => section.querySelector<HTMLButtonElement>('[data-testid="castle-end-turn"]')?.focus();
          try {
            const clips = buildOriginalCombatClips(before, controller.state, [result], "castle-practice", true);
            if (clips.length) play(clips, focusNext);
            else focusNext();
          } catch {
            // The practice was already committed. A presentation failure cannot roll it back.
            const fallback = document.createElement("p");
            fallback.setAttribute("role", "status");
            fallback.textContent = "Practice resolved. The animation could not play.";
            section.append(fallback);
            focusNext();
          }
          return false;
        });
        nextControl.setAttribute("aria-describedby", p.id);
      }
      if (controller.mode !== "idle") button(commands, "Back", "castle-back", () => controller.cancel());
      if (index === 2) nextControl = button(commands, "End Turn", "castle-end-turn", () => { controller.endPhase(); next(); });
    }
    if (lastExchange) info("p", lastExchange, "castle-resolution");
    info("p", notice, "castle-save-status");
    if (recovery?.status === "missing") button(section, "Save open practice", "castle-save-open", () => { write(index); });
    if (recovery?.status === "valid") button(section, "Resume saved practice", "castle-resume-saved", resumeSaved);
    if (recovery?.status === "invalid") button(section, "Restart damaged practice", "castle-restart-damaged", restartDamaged);
    if (recovery) button(section, "Retry loading checkpoint", "castle-retry-load", loadForRecovery);
    else if (saveFailed) button(section, "Retry saving", "castle-retry", save);
    if (focus) {
      // Re-render replaces the nodes. Preserve the same enabled choice, or
      // continue at the next actionable step instead of jumping to the title.
      const surviving = section.querySelector<HTMLButtonElement>(`[data-testid="${focus}"]:not(:disabled)`);
      (surviving ?? nextControl ?? lessonHeading ?? title).focus();
    }
  }
  render();
}
