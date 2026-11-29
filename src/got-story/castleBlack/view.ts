import type { CombatClip } from "../../got-pov/combatPresentation";
import { buildOriginalCombatClips } from "../../got-pov/originalCombatPresentation";
import { createCheckpointGuard, STALE_CHECKPOINT } from "../checkpointGuard";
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
  const canWrite = restored.status === "missing" || restored.status === "valid";
  const save = () => {
    if (!canWrite) return;
    const result = guard.write(storage => checkpoint.save(storage, index));
    saveFailed = !result.ok;
    notice = result.ok ? "Lesson checkpoint saved." : result.message;
  };
  const next = () => { index++; battle = index === LESSONS.length ? undefined : createCastleBlackLesson(index); save(); };

  const section = document.createElement("section");
  section.className = "pov-card castle-lesson"; section.dataset.testid = "castle-lesson";
  container.append(section);
  function render(focus?: string) {
    section.replaceChildren();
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
        if (section.isConnected) {
          render(id);
          if (!section.querySelector(`[data-testid="${id}"]:not(:disabled)`)) section.querySelector<HTMLHeadingElement>("h3, h2")?.focus();
        }
      };
      parent.append(node); return node;
    }
    const title = info("h2", "Castle Black · Yard practice"); title.tabIndex = -1;
    info("p", "Jon trains in the yard as a recruit of the Night’s Watch. This is a practice vignette, before his vows.");
    button(section, "Return to chapter menu", "castle-return", onReturn);
    if (!battle) {
      info("h3", "Training complete").tabIndex = -1;
      info("p", "Your practice is complete. The next full fight is the High Road ambush; that chapter is not in this build.");
      button(section, "Return to the story menu", "castle-done", onDone);
      button(section, "Replay practice", "castle-replay", () => { index = 0; battle = createCastleBlackLesson(index); lastExchange = ""; save(); });
    } else {
      const controller = battle;
      info("h3", `Lesson ${index+1} of ${LESSONS.length}: ${LESSONS[index]}`).tabIndex = -1;
      info("p", instructions[index]);
      if (index < 2) {
        const board = document.createElement("div"); board.className = "castle-grid"; board.setAttribute("role", "group"); board.setAttribute("aria-label", "Practice grid"); section.append(board);
        const jon = controller.state.units.lord, partner = controller.state.units.bandit;
        for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) {
          const at = (p: {x:number;y:number}) => p.x === x && p.y === y;
          const name = at(jon.position) ? "Jon" : at(partner.position) ? "Watch recruit" : `Tile ${x+1}, ${y+1}`;
          const usable = controller.mode === "idle" && at(jon.position) ||
            controller.mode === "move" && (index === 1 ? at(jon.position) : isPracticeDestination(controller, {x,y})) ||
            controller.mode === "target" && at(partner.position) && controller.targets().includes(partner.id);
          const tile = button(board, name, `castle-tile-${x}-${y}`, () => { controller.clickTile({x,y}); }, !usable);
          tile.dataset.unit = at(jon.position) ? "jon" : at(partner.position) ? "recruit" : "";
          if (usable) tile.dataset.active = "true";
        }
      }
      const commands = document.createElement("div"); commands.className = "castle-commands"; section.append(commands);
      if (index === 0 && controller.mode === "command")
        button(commands, "Wait", "castle-wait", () => { controller.execute({type: "wait", unitId: "lord"}); next(); });
      if (index === 1 && controller.mode === "command")
        button(commands, "Attack", "castle-attack", () => controller.chooseWeapon(controller.state.units.lord.equippedItemId!));
      const forecast = controller.forecast();
      if (forecast) {
        const side = (name: string, data: typeof forecast.attacker) => data.canCounter ?
          `${name}: ${data.damage} damage, ${data.hit}% Hit, ${data.crit}% Crit, ${data.attackCount} strike(s)` : `${name}: no counter`;
        const p = info("p", `Combat forecast. ${side("Jon", forecast.attacker)}. ${side("Watch recruit", forecast.defender)}.`, "castle-forecast");
        p.className = "castle-forecast";
        button(commands, "Confirm practice attack", "castle-confirm", () => {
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
      }
      if (controller.mode !== "idle") button(commands, "Back", "castle-back", () => controller.cancel());
      if (index === 2) button(commands, "End Turn", "castle-end-turn", () => { controller.endPhase(); next(); });
    }
    if (lastExchange) info("p", lastExchange, "castle-resolution");
    info("p", notice, "castle-save-status");
    if (saveFailed && notice === STALE_CHECKPOINT) button(section, "Reload saved practice", "castle-reload", () => {
      section.remove(); mountCastleBlack(container, onReturn, onDone, play);
    });
    else if (saveFailed) button(section, "Retry saving", "castle-retry", save);
    if (focus) section.querySelector<HTMLButtonElement>(`[data-testid="${focus}"]:not(:disabled)`)?.focus();
  }
  render();
}
