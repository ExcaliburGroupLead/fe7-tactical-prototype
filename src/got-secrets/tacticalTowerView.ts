import { restoreBattleController } from "../battleSnapshotController";
import { mountOriginalBattle, type OriginalBattleView } from "../got-pov/originalControllerView";
import type { GameState } from "../rules/types";
import type { StorySaveResult } from "../got-story/persistence";
import { installStoryTap } from "../got-story/storyTap";
import { EXCHANGES } from "./story";
import { acknowledgeTacticalTowerExchange, createTacticalTowerScenario, tacticalTowerHistory, tacticalTowerMode, TACTICAL_TOWER_PROFILE_NOTE, type TacticalTowerEvents } from "./tacticalTower";
import { tacticalTowerUnitToken } from "./tacticalTowerArt";
import "./tacticalTowerView.css";

export interface TacticalTowerViewOptions {
  battle: GameState;
  events: TacticalTowerEvents;
  initialSaveWarning?: string;
  reducedMotion(): boolean;
  paused(): boolean;
  commit(battle: GameState, events: TacticalTowerEvents): StorySaveResult;
  progress(events: TacticalTowerEvents): void;
  continueStory(): void;
}
export interface TacticalTowerView { refresh(): void; openJournal(): void; showSaveResult(result: StorySaveResult): void; destroy(): void }
const PORTRAITS: Readonly<Record<string, string>> = {
  Cersei: new URL("../../assets/got-book-one/dialogue-portraits/cersei.png", import.meta.url).href,
  Jaime: new URL("../../assets/got-book-one/dialogue-portraits/jaime.png", import.meta.url).href
};

/** Mounts ordinary original-controller input or authored dialogue, never both.
 * The outer chapter owns the one atomic save and narrative continuation. */
export function mountTacticalTower(host: HTMLElement, options: TacticalTowerViewOptions): TacticalTowerView {
  const controller = restoreBattleController(options.battle, createTacticalTowerScenario);
  let events = {...options.events}, disposed = false, view: OriginalBattleView | undefined;
  let removeTap: (() => void) | undefined;
  const sessionActions: string[] = [];
  const root = document.createElement("section"); root.className = "tactical-tower"; root.setAttribute("aria-label", "Canonical tower route"); host.replaceChildren(root);
  const content = document.createElement("div"); content.className = "tactical-tower-content";
  const save = document.createElement("p"); save.id = "canonical-tower-save"; save.setAttribute("role", "status");
  const journal = document.createElement("dialog"); journal.id = "canonical-tower-journal"; journal.setAttribute("aria-label", "Tower journal");
  root.append(content, save, journal);
  function button(parent: HTMLElement, text: string, id: string, handler: () => void) {
    const node = document.createElement("button"); node.type = "button"; node.id = id; node.textContent = text; node.addEventListener("click", handler); parent.append(node); return node;
  }
  function line(parent: HTMLElement, text: string) { const p = document.createElement("p"); p.textContent = text; parent.append(p); }
  function showSaveResult(result: StorySaveResult) {
    save.textContent = result.ok ? "Committed route and heard exchanges saved. Uncommitted movement returns to its starting square on reload." : `${result.message} Open Menu for saved-chapter recovery.`;
    save.dataset.failed = String(!result.ok);
  }
  function persist() { showSaveResult(options.commit(controller.state, events)); }
  function openJournal() {
    if (disposed) return;
    journal.replaceChildren();
    const title = document.createElement("h2"); title.textContent = "Tower journal"; journal.append(title);
    button(journal, "Close journal", "canonical-tower-journal-close", () => journal.close());
    line(journal, TACTICAL_TOWER_PROFILE_NOTE);
    const actions = document.createElement("ol"); actions.id = "canonical-tower-actions";
    for (const entry of controller.state.log) { const item = document.createElement("li"); item.textContent = entry; actions.append(item); } journal.append(actions);
    if (sessionActions.length) {
      line(journal, "Actions this visit"); const list = document.createElement("ol"); list.id = "canonical-tower-session-actions";
      for (const action of sessionActions) { const item = document.createElement("li"); item.textContent = action; list.append(item); } journal.append(list);
    }
    const lines = document.createElement("ol"); lines.id = "canonical-tower-exchanges";
    for (const entry of tacticalTowerHistory(events)) { const item = document.createElement("li"); item.textContent = `${entry.speaker}: ${entry.text}`; lines.append(item); } journal.append(lines);
    if (!journal.open) journal.showModal();
  }
  function acknowledge(expected: number) {
    if (disposed || options.paused() || journal.open) return;
    events = acknowledgeTacticalTowerExchange(controller.state, events, expected);
    persist(); options.progress({...events}); renderMode();
  }
  function renderMode() {
    if (disposed) return;
    const mode = tacticalTowerMode(controller.state, events); root.dataset.towerMode = mode;
    root.inert = options.paused();
    if (mode === "climb") {
      if (view) { view.setReducedMotion(options.reducedMotion()); return; }
      content.replaceChildren();
      view = mountOriginalBattle(content, {
        controller, reducedMotion: options.reducedMotion, handleEscape: false, unitToken: tacticalTowerUnitToken,
        hideUnavailableCommands: true, commandLabels: {seize: "Listen at window"},
        objectiveLabel: "Reach G1, then Listen at window · Original movement and turns",
        profileNote: TACTICAL_TOWER_PROFILE_NOTE, showJournal: openJournal,
        onActionRecorded(entry) { sessionActions.push(entry); },
        onCommit() {
          persist();
          if (tacticalTowerMode(controller.state, events) !== "climb") queueMicrotask(renderMode);
        },
        onExit: renderMode,
        renderForecast() { throw new Error("The authored tower has no combat or weapons."); }
      });
      return;
    }
    view?.destroy(); view = undefined; content.replaceChildren();
    const panel = document.createElement("section"); panel.id = "canonical-tower-dialogue"; panel.setAttribute("aria-label", mode === "complete" ? "Tower complete" : "Overheard exchange");
    const heading = document.createElement("h2");
    if (mode === "complete") {
      heading.textContent = "All three exchanges heard"; panel.append(heading);
      line(panel, "Bran has reached the window. Continue the unchanged story when you are ready.");
      button(panel, "Continue story", "canonical-tower-continue", () => { if (!options.paused() && !journal.open) options.continueStory(); });
    } else {
      const index = events.heard, exchange = EXCHANGES[index];
      const image = document.createElement("img"); image.src = PORTRAITS[exchange.speaker]; image.alt = `${exchange.speaker}, portrait from the existing character sheet`; image.className = "canonical-tower-portrait";
      heading.textContent = exchange.speaker; panel.append(image, heading);
      panel.tabIndex = -1;
      panel.addEventListener("keydown", event => {
        if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || !["Enter", " ", "ArrowRight"].includes(event.key)) return;
        if (["Enter", " "].includes(event.key) && (event.target as Element)?.closest("button,a")) return;
        event.preventDefault(); event.stopPropagation(); acknowledge(index);
      });
      line(panel, `Overheard exchange ${index + 1} / ${EXCHANGES.length}`);
      const speech = document.createElement("p"); speech.id = "canonical-tower-speech"; speech.textContent = exchange.text; panel.append(speech);
      button(panel, "Next", "canonical-tower-next", () => acknowledge(index));
    }
    button(panel, "Journal", "canonical-tower-journal-open", openJournal); content.append(panel);
    if (mode === "listening") panel.focus({preventScroll: true});
  }
  // Keep one recognizer across dialogue renders so its compatibility-click
  // suppression survives the passage change caused by the pointer release.
  removeTap = installStoryTap(content, {canAdvance: () => !disposed && !options.paused() && !journal.open && tacticalTowerMode(controller.state, events) === "listening",
    revision: () => String(events.heard), advance: () => acknowledge(events.heard)});
  save.textContent = options.initialSaveWarning ? `${options.initialSaveWarning} Open Menu for saved-chapter recovery.` : "Original grid movement · provisional character profile · committed route and heard exchanges resume after reload.";
  save.dataset.failed = String(Boolean(options.initialSaveWarning));
  renderMode();
  return {
    refresh: renderMode,
    openJournal,
    showSaveResult,
    destroy() { if (disposed) return; disposed = true; removeTap?.(); view?.destroy(); journal.close(); root.remove(); }
  };
}
