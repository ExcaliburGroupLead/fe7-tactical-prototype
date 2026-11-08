import { committedProgressionMessages } from "./progressionPresentation";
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
import type { SaveResult, SaveStorage } from "./persistence";

export interface HostOptions {
  storage: SaveStorage;
  reducedMotion: boolean;
  onStatus(message: string, error?: string): void;
  onScreenChange(): void;
  onExit(): void;
  confirm(title: string, description: string, action: () => void): void;
  playClips(clips: readonly CombatClip[], done: () => void): void;
  cancelPresentation(): void;
}

/** A campaign owns its versioned save boundary; this host shares only UI/lifecycle. */
export interface TacticsCampaignShape {
  stageIndex?: number;
  screen: "briefing" | "battle" | "results";
  battle: GameState;
  checkpoint: GameState;
}
export interface TacticsCampaignService<T extends TacticsCampaignShape> {
  progression: boolean;
  label: string;
  create(): T;
  controller(campaign: T): BattleController;
  load(storage: SaveStorage): { status: "missing" } | { status: "valid"; state: T } | { status: "invalid" | "unavailable"; message: string };
  save(storage: SaveStorage, campaign: T): SaveResult;
  update(campaign: T, battle: GameState): T;
  start(campaign: T): T;
  next?(campaign: T): T;
  /** Optional presentation metadata. Legacy services retain their original text. */
  presentation?: {
    editionId: string;
    name(campaign: T): string;
    description: string;
    briefing: readonly string[];
    profileNote: string;
    startLabel: string;
    completedText: string;
    retryDescription: string;
    stageCount: number;
    allowBattleRetry?: boolean;
    replacementDescription?: string;
  };
  retry(campaign: T): T;
}
export const originalCampaignService: TacticsCampaignService<OriginalCampaign> = {
  progression: false, label: "original mechanics", create: createOriginalCampaign, controller: createOriginalController,
  load: loadOriginalCampaign, save: saveOriginalCampaign, update: updateOriginalBattle,
  start: startOriginalEncounter, next: nextOriginalEncounter, retry: retryOriginalEncounter
};

/** Bridges the GoT shell to the original controller. This file owns lifecycle
 * and persistence only; it never resolves an action, movement, AI or combat. */
export class OriginalTacticsHost<T extends TacticsCampaignShape = OriginalCampaign> {
  campaign: T;
  controller: BattleController;
  hasResume = false;
  loadError = "";
  private recovery = false;
  private savingBlocked = false;
  private mounted?: ReturnType<typeof mountOriginalBattle>;
  private mountedElement?: HTMLElement;
  private actionSequence = 0;
  private lastProgression: string[] = [];
  private status: [message: string, error?: string];
  private mountedOptions?: Parameters<typeof mountOriginalBattle>[1];

  constructor(private options: HostOptions, private service: TacticsCampaignService<T> = originalCampaignService as unknown as TacticsCampaignService<T>) {
    const loaded = this.service.load(options.storage);
    this.campaign = loaded.status === "valid" ? loaded.state : this.service.create();
    this.controller = this.service.controller(this.campaign);
    this.hasResume = loaded.status === "valid";
    this.status = [loaded.status === "valid" ? `Loaded ${this.label} campaign.` : `No committed ${this.label} action has been saved yet.`];
    if (loaded.status === "invalid" || loaded.status === "unavailable") {
      this.loadError = loaded.message;
      this.status = [`The ${this.label} save could not be read; existing data is preserved.`, loaded.message];
      // A failed read may hide an existing save even when writes still work.
      // Only a successful load or explicit replacement may resume writes.
      this.recovery = this.savingBlocked = true;
    }
  }
  get progression() { return this.service.progression; }
  get label() { return this.service.label; }
  get screen() { return this.recovery ? "recovery" : this.campaign.screen; }
  get stage() { return this.campaign.stageIndex ?? 0; }
  get name() { return this.service.presentation?.name(this.campaign) ?? originalEncounterName(this.stage); }
  get editionId() { return this.service.presentation?.editionId ?? (this.progression ? "company-trials-v2" : "fixed-v1"); }
  get stageCount() { return this.service.presentation?.stageCount ?? 3; }
  get battle() { return this.controller.state; }

  /** Re-announce only this edition's known status; Continue never rereads or writes storage. */
  announceStatus() { this.options.onStatus(...this.status); }
  private reportStatus(...status: [message: string, error?: string]) {
    this.status = status; this.announceStatus();
  }

  private notifySave() {
    // Continue also resumes a protected or quota-limited run during this session.
    this.hasResume = true;
    if (this.savingBlocked) { this.reportStatus(`Playing without saving; the unreadable ${this.label} save is preserved.`); return; }
    const result = this.service.save(this.options.storage, this.campaign);
    if (result.ok) { this.hasResume = true; this.loadError = ""; this.reportStatus(`Saved locally · ${this.label}.`); }
    else this.reportStatus("Progress is only in this session; save failed.", result.message);
  }
  save() {
    if (this.campaign.screen === "battle") this.campaign = this.service.update(this.campaign, this.controller.state);
    this.notifySave();
  }
  load() {
    const loaded = this.service.load(this.options.storage);
    if (loaded.status === "valid") {
      this.destroyView(); this.lastProgression = []; this.campaign = loaded.state; this.controller = this.service.controller(this.campaign);
      this.hasResume = true; this.recovery = this.savingBlocked = false; this.loadError = "";
      this.reportStatus(`Loaded ${this.label} campaign.`);
    } else if (loaded.status === "missing") this.reportStatus(`No ${this.label} save found; the current run is unchanged.`);
    else {
      this.loadError = loaded.message;
      this.recovery = this.savingBlocked = true; this.destroyView();
      this.reportStatus("The current run has not been replaced.", loaded.message);
    }
  }
  reset(campaign: T = this.service.create()) {
    this.destroyView(); this.lastProgression = []; this.campaign = campaign; this.controller = this.service.controller(this.campaign);
    this.recovery = this.savingBlocked = false; this.loadError = ""; this.notifySave();
  }
  retry() {
    this.options.confirm("Replay from checkpoint?", this.service.presentation?.retryDescription ??
      (this.progression ? "Restore this trial’s carried starting levels, EXP, stats, inventory, uses and RNG? Progress earned during this trial will be undone." : "Restore this encounter's original starting company, supplies and RNG checkpoint?"), () => {
      this.destroyView(); this.lastProgression = []; this.campaign = this.service.retry(this.campaign);
      this.controller = this.service.controller(this.campaign); this.notifySave(); this.options.onScreenChange();
    });
  }
  /** Leave after snapshotting the original rollback anchor, not a UI preview. */
  leave() {
    if (this.campaign.screen === "battle") this.campaign = this.service.update(this.campaign, this.controller.state);
    this.destroyView(); this.controller = this.service.controller(this.campaign);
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
      try { action(); } catch (error) { this.reportStatus("The action was not completed.", error instanceof Error ? error.message : String(error)); }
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
        profileNote: this.service.presentation?.profileNote ?? (this.progression ? "Progression edition · authored neutral balance · prototype RNG" : undefined),
        retryCheckpoint: this.service.presentation?.allowBattleRetry ? () => this.retry() : undefined,
        onCommit: (state, metadata) => {
          const progression = committedProgressionMessages(state, metadata?.results ?? []);
          if (progression.length) this.lastProgression = progression;
          this.campaign = this.service.update(this.campaign, state); this.notifySave();
          if (this.campaign.screen === "results" && !metadata?.presentationPending) queueMicrotask(() => this.options.onScreenChange());
        },
        onExit: () => { this.leave(); this.options.onExit(); },
        presentAction: (before, after, results, done) => {
          try {
            const clips = buildOriginalCombatClips(before, after, results, `original-${++this.actionSequence}`);
            if (!clips.length) return false;
            this.options.playClips(clips, done); return true;
          } catch (error) {
            this.reportStatus("The action is committed; its animation could not play.", error instanceof Error ? error.message : String(error));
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
      this.text(panel, `${this.service.presentation ? this.label : this.progression ? "Progression" : "Original-rules"} save needs recovery`, "h2");
      this.text(panel, "The saved data could not be read or validated and has not been changed. Older editions also remain untouched.");
      this.button(panel, "Retry loading", () => this.load());
      this.button(panel, "Continue without saving", () => { this.recovery = false; this.hasResume = true; this.reportStatus("Playing without saving; unreadable data preserved."); });
      this.button(panel, "Replace invalid save", () => this.options.confirm("Replace invalid save?", this.service.presentation?.replacementDescription ?? `Replace only the unreadable ${this.label} campaign with a new one? Other edition saves stay unchanged.`, () => { this.reset(); this.options.onScreenChange(); }));
      return;
    }
    this.text(panel, this.stageCount === 1 ? this.name : `${this.name} · Trial ${this.stage + 1} of ${this.stageCount}`, "h2");
    if (this.service.presentation) this.text(panel, this.service.presentation.description);
    else if (this.progression) this.text(panel, "Progression edition · authored neutral campaign balance. Prototype RNG; not ROM character metadata or named GoT cast. Promotions are not enabled.");
    if (this.campaign.screen === "briefing") {
      if (this.service.presentation) {
        for (const line of this.service.presentation.briefing) this.text(panel, line);
      } else {
      const boss = this.battle.objective.type === "defeat-boss" ? this.battle.units[this.battle.objective.bossId].name : "the opposition";
      const required = this.battle.requiredUnitIds.map(id => this.battle.units[id].name).join(", ");
      this.text(panel, `Defeat ${boss}. Protect ${required}. The original movement, equipment, combat, support actions and phase rules control this encounter.`);
      this.text(panel, "Select a unit, choose a reachable tile, then choose an action. Back cancels an uncommitted move. Review both sides of the combat forecast before confirming.");
      this.text(panel, "The original company brings swords, bows, healing staves, items and a mounted ally. Inventory, Trade, Rescue, Drop and remaining-movement Canto use the same rules as the grid prototype.");
      this.text(panel, this.progression ? "All three trials carry earned levels, EXP, weapon experience, stats, inventory and remaining uses. Training regroup restores HP, revives allies and clears temporary status/carry links. Retry restores this trial’s carried starting checkpoint, including RNG." : "These three trials use the original prototype roster and rules. Each new trial restores its starting company and supplies. The earlier GoT XP and promotion experiment remains in legacy saves; it is not part of the original mechanics.");
      }
      this.button(panel, this.service.presentation?.startLabel ?? "Start training encounter", () => {
        this.campaign = this.service.start(this.campaign); this.controller = this.service.controller(this.campaign); this.notifySave();
      }, "pov-start-original-encounter");
      return;
    }
    if (this.progression) {
      const roster = document.createElement("ul"); roster.id = "company-trials-results";
      for (const unit of Object.values(this.battle.units).filter(unit => unit.faction === "player")) {
        const progress = this.battle.progression!.units[unit.id];
        const item = document.createElement("li"); item.textContent = `${unit.name} · Level ${progress.level} · EXP ${progress.experience === 255 ? "MAX" : progress.experience + "/100"}`; roster.append(item);
      }
      panel.append(roster);
      for (const line of this.lastProgression) this.text(panel, line);
    }
    const result = evaluateObjective(this.battle);
    const outcome = this.text(panel, result.victory ? "Victory" : "Defeat", "h2"); outcome.id = "pov-original-result";
    this.text(panel, result.victory ? "The company completed the original encounter objective." : "A required company member has fallen.");
    if (result.victory && this.stage < this.stageCount - 1 && this.service.next) this.button(panel, `Continue to ${originalEncounterName(this.stage + 1)}`, () => {
      this.lastProgression = []; this.campaign = this.service.next!(this.campaign); this.controller = this.service.controller(this.campaign); this.notifySave();
    }, "pov-next-encounter");
    if (result.victory && this.stage === this.stageCount - 1) {
      const complete = this.text(panel, this.service.presentation?.completedText ?? "All three trials complete. Your final battle state is saved."); complete.id = "pov-campaign-complete";
    }
    this.button(panel, result.victory ? "Replay from checkpoint" : "Retry encounter", () => {
      const retry = () => { this.lastProgression = []; this.campaign = this.service.retry(this.campaign); this.controller = this.service.controller(this.campaign); this.notifySave(); this.options.onScreenChange(); };
      if (result.victory) this.retry();
      else retry();
    });
    this.button(panel, "Return to main menu", () => this.options.onExit());
  }
}
