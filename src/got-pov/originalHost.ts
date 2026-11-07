import type { CombatClip } from "./combatPresentation";
import { buildOriginalCombatClips } from "./originalCombatPresentation";
import { BattleController } from "../battleController";
import { evaluateObjective } from "../rules/objectives";
import type { GameState } from "../rules/types";
import { buildOriginalPrecombatForecast } from "./combatForecast";
import { renderForecastPanel } from "./forecastPanel";
import { mountOriginalBattle } from "./originalControllerView";
import {
  createOriginalCampaign, createOriginalController, loadOriginalCampaign, nextOriginalEncounter,
  originalEncounterName, retryOriginalEncounter, saveOriginalCampaign, startOriginalEncounter,
  updateOriginalBattle, type OriginalCampaign
} from "./originalCampaign";
import type { SaveStorage } from "./persistence";

interface HostOptions {
  storage: SaveStorage;
  reducedMotion: boolean;
  onStatus(message: string, error?: string): void;
  onScreenChange(): void;
  onExit(): void;
  confirm(title: string, description: string, action: () => void): void;
  playClips(clips: readonly CombatClip[], done: () => void): void;
  cancelPresentation(): void;
}

/** Bridges the GoT shell to the original controller. This file owns lifecycle
 * and persistence only; it never resolves an action, movement, AI or combat. */
export class OriginalTacticsHost {
  campaign: OriginalCampaign;
  controller: BattleController;
  hasResume = false;
  loadError = "";
  private recovery = false;
  private savingBlocked = false;
  private mounted?: ReturnType<typeof mountOriginalBattle>;
  private mountedElement?: HTMLElement;
  private actionSequence = 0;
  private mountedOptions?: Parameters<typeof mountOriginalBattle>[1];

  constructor(private options: HostOptions) {
    const loaded = loadOriginalCampaign(options.storage);
    this.campaign = loaded.status === "valid" ? loaded.state : createOriginalCampaign();
    this.controller = createOriginalController(this.campaign);
    this.hasResume = loaded.status === "valid";
    if (loaded.status === "invalid" || loaded.status === "unavailable") {
      this.loadError = loaded.message;
      // A failed read may hide an existing save even when writes still work.
      // Only a successful load or explicit replacement may resume writes.
      this.recovery = this.savingBlocked = true;
    }
  }
  get screen() { return this.recovery ? "recovery" : this.campaign.screen; }
  get stage() { return this.campaign.stageIndex; }
  get name() { return originalEncounterName(this.stage); }
  get battle() { return this.controller.state; }

  private notifySave() {
    if (this.savingBlocked) { this.options.onStatus("Playing without saving; the unreadable original-rules save is preserved."); return; }
    const result = saveOriginalCampaign(this.options.storage, this.campaign);
    if (result.ok) { this.hasResume = true; this.loadError = ""; this.options.onStatus("Saved locally · original mechanics."); }
    else this.options.onStatus("Progress is only in this session; save failed.", result.message);
  }
  save() {
    if (this.campaign.screen === "battle") this.campaign = updateOriginalBattle(this.campaign, this.controller.state);
    this.notifySave();
  }
  load() {
    const loaded = loadOriginalCampaign(this.options.storage);
    if (loaded.status === "valid") {
      this.destroyView(); this.campaign = loaded.state; this.controller = createOriginalController(this.campaign);
      this.hasResume = true; this.recovery = this.savingBlocked = false; this.loadError = "";
      this.options.onStatus("Loaded original-mechanics campaign.");
    } else if (loaded.status === "missing") this.options.onStatus("No original-mechanics save found; the current run is unchanged.");
    else {
      this.loadError = loaded.message;
      this.recovery = this.savingBlocked = true; this.destroyView();
      this.options.onStatus("The current run has not been replaced.", loaded.message);
    }
  }
  reset() {
    this.destroyView(); this.campaign = createOriginalCampaign(); this.controller = createOriginalController(this.campaign);
    this.recovery = this.savingBlocked = false; this.loadError = ""; this.notifySave();
  }
  /** Leave after snapshotting the original rollback anchor, not a UI preview. */
  leave() {
    if (this.campaign.screen === "battle") this.campaign = updateOriginalBattle(this.campaign, this.controller.state);
    this.destroyView(); this.controller = createOriginalController(this.campaign);
  }
  openJournal(): boolean { if (!this.mounted) return false; this.mounted.openJournal(); return true; }
  setReducedMotion(value: boolean) {
    this.options.reducedMotion = value;
    if (this.mountedOptions) this.mountedOptions.reducedMotion = value;
    this.mounted?.setReducedMotion(value);
  }
  destroyView() { this.mounted?.destroy(); this.mounted = undefined; this.mountedElement = undefined; this.mountedOptions = undefined; }

  private button(parent: HTMLElement, text: string, action: () => void, id?: string) {
    const node = document.createElement("button"); node.textContent = text; if (id) node.id = id;
    node.addEventListener("click", () => {
      try { action(); } catch (error) { this.options.onStatus("The action was not completed.", error instanceof Error ? error.message : String(error)); }
      this.options.onScreenChange();
    }); parent.append(node); return node;
  }
  private text(parent: HTMLElement, text: string, tag: "p" | "h2" = "p") {
    const node = document.createElement(tag); node.textContent = text; parent.append(node); return node;
  }

  render(host: HTMLElement) {
    if (this.campaign.screen === "battle" && !this.recovery) {
      if (this.mounted && this.mountedElement?.isConnected) { this.mounted.refresh(); return; }
      this.destroyView(); host.replaceChildren();
      const element = document.createElement("div"); element.id = "pov-original-battle"; host.append(element); this.mountedElement = element;
      this.mountedOptions = {
        controller: this.controller, reducedMotion: this.options.reducedMotion,
        onCommit: (state: GameState, metadata?: { presentationPending: boolean }) => {
          this.campaign = updateOriginalBattle(this.campaign, state); this.notifySave();
          if (this.campaign.screen === "results" && !metadata?.presentationPending) queueMicrotask(() => this.options.onScreenChange());
        },
        onExit: () => { this.leave(); this.options.onExit(); },
        presentAction: (before, after, results, done) => {
          try {
            const clips = buildOriginalCombatClips(before, after, results, `original-${++this.actionSequence}`);
            if (!clips.length) return false;
            this.options.playClips(clips, done); return true;
          } catch (error) {
            this.options.onStatus("The action is committed; its animation could not play.", error instanceof Error ? error.message : String(error));
            return false;
          }
        },
        cancelPresentation: () => this.options.cancelPresentation(),
        onPresentationComplete: () => this.options.onScreenChange(),
        renderForecast: (panel: HTMLElement, controller: BattleController, cancel: () => void, confirm: () => void) => {
          panel.id = "pov-panel"; panel.dataset.mode = "attack-confirm";
          renderForecastPanel(panel, buildOriginalPrecombatForecast(controller.previewState(), controller.selectedId!, controller.targetId!), cancel, confirm);
        }
      };
      this.mounted = mountOriginalBattle(element, this.mountedOptions);
      return;
    }
    this.destroyView(); host.replaceChildren();
    const panel = document.createElement("section"); panel.className = "pov-card pov-original-overview"; host.append(panel);
    if (this.recovery) {
      this.text(panel, "Original-rules save needs recovery", "h2");
      this.text(panel, "The saved data could not be read or validated and has not been changed. Older editions also remain untouched.");
      this.button(panel, "Retry loading", () => this.load());
      this.button(panel, "Continue without saving", () => { this.recovery = false; this.options.onStatus("Playing without saving; unreadable data preserved."); });
      this.button(panel, "Replace invalid save", () => this.options.confirm("Replace invalid save?", "Replace only the unreadable original-mechanics campaign with a new one? Older edition saves stay unchanged.", () => { this.reset(); this.options.onScreenChange(); }));
      return;
    }
    this.text(panel, `${this.name} · Trial ${this.stage + 1} of 3`, "h2");
    if (this.campaign.screen === "briefing") {
      const boss = this.battle.objective.type === "defeat-boss" ? this.battle.units[this.battle.objective.bossId].name : "the opposition";
      const required = this.battle.requiredUnitIds.map(id => this.battle.units[id].name).join(", ");
      this.text(panel, `Defeat ${boss}. Protect ${required}. The original movement, equipment, combat, support actions and phase rules control this encounter.`);
      this.text(panel, "Select a unit, choose a reachable tile, then choose an action. Back cancels an uncommitted move. Review both sides of the combat forecast before confirming.");
      this.text(panel, "The original company brings swords, bows, healing staves, items and a mounted ally. Inventory, Trade, Rescue, Drop and remaining-movement Canto use the same rules as the grid prototype.");
      this.text(panel, "These three trials use the original prototype roster and rules. Each new trial restores its starting company and supplies. The earlier GoT XP and promotion experiment remains in legacy saves; it is not part of the original mechanics.");
      this.button(panel, "Start training encounter", () => {
        this.campaign = startOriginalEncounter(this.campaign); this.controller = createOriginalController(this.campaign); this.notifySave();
      }, "pov-start-original-encounter");
      return;
    }
    const result = evaluateObjective(this.battle);
    const outcome = this.text(panel, result.victory ? "Victory" : "Defeat", "h2"); outcome.id = "pov-original-result";
    this.text(panel, result.victory ? "The company completed the original encounter objective." : "A required company member has fallen.");
    if (result.victory && this.stage < 2) this.button(panel, `Continue to ${originalEncounterName(this.stage + 1)}`, () => {
      this.campaign = nextOriginalEncounter(this.campaign); this.controller = createOriginalController(this.campaign); this.notifySave();
    }, "pov-next-encounter");
    if (result.victory && this.stage === 2) {
      const complete = this.text(panel, "All three trials complete. Your final battle state is saved."); complete.id = "pov-campaign-complete";
    }
    this.button(panel, result.victory ? "Replay from checkpoint" : "Retry encounter", () => {
      const retry = () => { this.campaign = retryOriginalEncounter(this.campaign); this.controller = createOriginalController(this.campaign); this.notifySave(); this.options.onScreenChange(); };
      if (result.victory) this.options.confirm("Replay from checkpoint?", "Restore this encounter's original starting company, supplies and RNG checkpoint?", retry);
      else retry();
    });
    this.button(panel, "Return to main menu", () => this.options.onExit());
  }
}
