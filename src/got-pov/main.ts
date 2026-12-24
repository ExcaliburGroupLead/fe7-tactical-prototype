import "./styles.css";
import { availableAdvancements, getLevel } from "../gameplay-lab/progression";
import { createBattleUnits, encounters, encounterIndex, getEncounter, getLoadout, nextEncounterDefinition, playerIds, povProgression, POV_FE7_SAVE_KEY, POV_RELEASE_SAVE_KEY, POV_SAVE_KEY } from "./catalog";
import { applyBattleAction, attackForecast, reachableTiles } from "./battle";
import { advanceEncounter, commitActivationWithEvents, createPovState, endPlayerPhaseWithEvents, promoteMember, retryEncounter, runEnemyTurnWithEvents, startEncounter, type ActivationCommand, type CampaignTransition } from "./campaign";
import { attackRangeTiles, enemyThreatTiles } from "./tacticalInspection";
import { previewWalkDuration, previewWalkPath } from "./tacticalPresentation";
import { buildPrecombatForecast } from "./combatForecast";
import { renderForecastPanel } from "./forecastPanel";
import { OriginalTacticsHost, type HostOptions } from "./originalHost";
import { promotionTrialsService } from "./promotionTrialsService";
import { createPromotionTrialsCampaign } from "./promotionTrialsCampaign";
import type { PromotionTrialCaseId } from "../content/promotionTrials";
import { companyTrialsService } from "./companyTrialsService";
import { buildCombatClips } from "./combatPresentation";
import { createCombatPlayer, figureMarkup } from "./combatPlayer";
import { loadSave, saveGame, type SaveStorage } from "./persistence";
import { RELEASE_TUTORIAL_SAVE_KEY, saveTutorialGame } from "../got-prologue/tutorialPersistence";
import { DIRECTED_PROLOGUE_CONTENT } from "../got-prologue/directed";
import { CASTLE_BLACK_KEY } from "../got-story/castleBlack/lesson";
import { mountCastleBlack } from "../got-story/castleBlack/view";
import { campaignHandoff, mountCrossroads } from "../got-story/crossroads";
import { mountHighRoad } from "../got-story/highRoad/view";
import { mountPostHighRoad } from "../got-story/postHighRoad/view";
import { mountWolfswoodRescue } from "../got-story/wolfswood/view";
import { mountPostWolfswood } from "../got-story/postWolfswood/view";
import { canEnterWolfswood, continuingCampaignStage, guardedWolfswoodStorage, hasCompletedHighRoad, hasCompletedWolfswood, mountedPostWolfswoodAdmission } from "../got-story/continuousCampaign";
import { initialTutorialProgress } from "../got-prologue/tutorial";
import { readPrologueMessage } from "./prologueBridge";
import { loadStorySave, STORY_PASSAGE_COUNTS } from "../got-story/persistence";
import { readStoryMessage, SECRETS_DIRECTED_SAVE_KEY, type StoryChapter } from "../got-story/bridge";
import type { BattleState, PlayerId, Point, PovState } from "./types";

type Mode = "idle" | "move" | "command" | "attack-target" | "attack-confirm" | "heal-target" | "heal-confirm" | "interact-confirm";
const isRelease = document.querySelector("#got-pov")?.getAttribute("data-release") === "true";
let saveKey = isRelease ? POV_FE7_SAVE_KEY : POV_SAVE_KEY;
const storage: SaveStorage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: key => window.localStorage.removeItem(key)
};
let canonicalMode = isRelease;
let state = createPovState("fixed", isRelease ? "fe7" : undefined);
let home = isRelease;
let resumeAvailable = false;
let keyboardInput = false;
let lastTile: Point = { x: 1, y: 4 };
let mode: Mode = "idle";
let selectedId: PlayerId | undefined;
let plannedTo: Point | undefined;
let targetId: string | undefined;
let inspectedId: string | undefined;
let showThreats = false;
let pendingWalk: { unitId: string; path: Point[] } | undefined;
let walkAnimation: Animation | undefined;
let lastPhaseKey = "";
let phaseAnimation: Animation | undefined;
let errorText = "";
let saveStatus = "No committed action has been saved yet.";
let saveError = "";
let recovery = false;
let autosaveBlocked = false;
let aiTimer: ReturnType<typeof setTimeout> | undefined;
let confirmation: (() => void) | undefined;
const systemMotion=matchMedia("(prefers-reduced-motion: reduce)");
let motionOverride:boolean|undefined;
try { const saved=localStorage.getItem("got-pov:reduced-motion:v1"); if(saved==="true"||saved==="false")motionOverride=saved==="true"; } catch { /* Use system preference when storage is unavailable. */ }
let reducedMotion=motionOverride??systemMotion.matches;
// The standalone prologue's explicit ending link opens the same mechanics
// view as the visible toolbar control. It does not grant story/game rewards.
const entryUrl = new URL(location.href);
const encounterEntry = entryUrl.searchParams.get("encounter") === "1";
if (isRelease && encounterEntry) { home = false; resumeAvailable = true; }
if (encounterEntry) {
  entryUrl.searchParams.delete("encounter");
  history.replaceState(null, "", entryUrl);
}
let opening = !encounterEntry;
let prologueFrame: HTMLIFrameElement | undefined;
let archivedPrologue = false;
type TowerEdition = "canonical" | "legacy";
const requestedTower = new URLSearchParams(location.search).get("tower");
const towerArchiveEntry: TowerEdition | undefined = requestedTower === "canonical" || requestedTower === "legacy" ? requestedTower : undefined;
const ARCHIVED_TOWER_KEYS: Record<TowerEdition, string> = { canonical: "got-story:secrets-canonical:save:v1", legacy: "got-story:secrets:save:v1" };
let storyTowerArchive: TowerEdition | undefined;
function checkpointPresent(key: string): boolean {
  try { return storage.getItem(key) !== null; } catch { return true; } // Keep recovery routes findable if storage is temporarily unavailable.
}
let storyChapter: StoryChapter | "workshop" | "castle-black" | "crossroads" | "high-road" | "post-high-road" | "wolfswood-rescue" | "post-wolfswood" | undefined;
let storyFrame: HTMLIFrameElement | undefined;
let lastStoryChapter: StoryChapter | undefined;
try {
  const saved = localStorage.getItem("got-integrated:last-chapter:v1");
  if (saved === "wolves" || saved === "secrets") lastStoryChapter = saved;
} catch { /* Chapter navigation still works without storage. */ }
function leaveStory() { storyChapter = undefined; storyFrame = undefined; }
function openStory(chapter: StoryChapter | "workshop" | "castle-black" | "crossroads" | "high-road" | "post-high-road" | "wolfswood-rescue" | "post-wolfswood", archive = towerArchiveEntry) {
  if(chapter==="post-high-road"&&!hasCompletedHighRoad(storage))throw Error("Complete the verified High Road escape first.");
  if(chapter==="wolfswood-rescue"&&!canEnterWolfswood(storage))throw Error("Complete the verified High Road escape and rescue briefing first.");
  if(chapter==="post-wolfswood"&&!hasCompletedWolfswood(storage))throw Error("Complete the verified Wolfswood rescue first.");
  storyTowerArchive = chapter === "secrets" ? archive : undefined;
  originalHost?.leave();
  clearAI(); cancelPlayback(); clearControl(); home = false; opening = false;
  storyChapter = chapter; storyFrame = undefined; prologueFrame = undefined;
  if (chapter !== "workshop" && chapter !== "castle-black" && chapter !== "crossroads" && chapter !== "high-road" && chapter !== "post-high-road" && chapter !== "wolfswood-rescue" && chapter !== "post-wolfswood") {
    lastStoryChapter = chapter;
    try { localStorage.setItem("got-integrated:last-chapter:v1", chapter); } catch { /* Optional navigation hint. */ }
  }
}

const loaded = isRelease ? { status: "missing" as const } : loadSave(storage, saveKey);
if (loaded.status === "valid") { state = loaded.state; resumeAvailable = true; opening = state.screen === "briefing" && encounterIndex(state.battle.encounterId) === 0 && !encounterEntry; saveStatus = "Loaded local save."; }
else if (loaded.status === "invalid") { recovery = true; autosaveBlocked = true; saveError = `${loaded.message} The saved data has been preserved.`; }
else if (loaded.status === "unavailable") { saveError = loaded.message; saveStatus = "Storage unavailable; progress is only in this session."; }

const root = document.querySelector<HTMLElement>("#got-pov")!;
document.body.dataset.povRelease = String(isRelease);
root.innerHTML = `
  <header class="pov-header"><p class="pov-eyebrow">${isRelease ? "A TACTICAL CAMPAIGN" : "SEPARATE GAME · DEVELOPMENT SLICE"}</p><h1>${isRelease ? "The Others Return" : "GoT proof-of-value"}</h1><p>${isRelease ? "Company Trials · three encounters, one company" : "The Others Return · tactical gameplay slice"}</p>
    ${isRelease ? '<button id="pov-compact-menu" type="button" aria-expanded="false" aria-controls="pov-header-actions">Menu</button>' : ""}<div id="pov-header-actions" class="pov-header-actions"><div class="pov-toolbar"><button id="pov-save">Save game</button><button id="pov-load">Load saved game</button><button id="pov-new">${isRelease ? "New game" : "New campaign"}</button><button id="pov-prologue">View prologue</button><button id="pov-journal">Journal</button>${isRelease ? '<button id="pov-home">Main menu</button><button id="pov-story-menu">Story & art</button>' : ""}</div>
    ${isRelease ? '<button id="pov-help">How to play</button>' : ""}
    <label class="pov-motion"><input id="pov-reduced-motion" type="checkbox"> Reduced motion</label></div>
  </header>
  <aside class="pov-content-note"><strong>Prologue: The Others Return</strong><p>${isRelease ? "Watch the White Walker prologue. Learn the controls at Castle Black; Company Trials are separate practice battles." : "Learn movement, previews, attacks, turns and escape in the White Walker prologue. Then lead a company through three connected tactical encounters. Squads and tuning are prototypes; story-cast assignments remain in development."}</p></aside>
  <nav id="pov-campaign-progress" aria-label="Tactical campaign progress"></nav>
  <div class="pov-save-status"><p id="pov-status" role="status"></p><p id="pov-save-error" role="alert"></p></div>
  <p id="pov-error" role="alert"></p><p id="pov-animation-error" role="alert"></p><div id="pov-combat-host"></div><div id="pov-view"></div>
  <div id="pov-turn-banner" role="status" aria-live="polite" hidden></div>
  <dialog id="pov-journal-dialog" aria-labelledby="pov-journal-title"><div class="pov-journal-heading"><h2 id="pov-journal-title">Journal</h2><button id="pov-journal-close">Close journal</button></div><div id="pov-journal-content"></div></dialog>
  <dialog id="pov-dialog"><h2 id="pov-dialog-title"></h2><p id="pov-dialog-description"></p><div class="pov-actions"><button id="pov-dialog-cancel">Cancel</button><button id="pov-dialog-confirm">Confirm</button></div></dialog>`;
if (isRelease) root.insertAdjacentHTML("beforeend", `<dialog id="pov-help-dialog" aria-labelledby="pov-help-title"><h2 id="pov-help-title">How to play</h2><p>New games use the original grid game's mechanics. Select a blue unit, choose a reachable tile, then choose an action. Back cancels an uncommitted move. A confirmed action spends it; Trade cannot be undone by going Back.</p><p>Read both sides of HP, DMG, HIT and CRIT before Confirm attack. Cancel attack or Escape spends nothing. Hit uses the original two-roll check, critical hits multiply damage by three, and forecasts do not promise final HP. A living defender counters in weapon range; four more attack speed can grant a follow-up while weapon uses remain. Weight beyond constitution reduces attack speed.</p><p>Movement and terrain costs depend on class. Terrain also affects combat defense and avoidance. Weapon ranges, rank eligibility, triangle advantages, effectiveness and remaining uses come from the original rules. Bows cannot attack adjacent targets.</p><p>Use Items to equip a weapon or use a consumable. The cleric's Heal command uses a finite staff, not care charges. Trade exchanges inventory with an eligible adjacent ally. Rescue and Drop carry eligible allies. Eligible mounted support actions can leave remaining-movement Canto, with only movement or Wait available.</p><p>Defeat each trial's commander and protect the required unit. The progression edition carries earned levels, EXP, weapon experience, stats and supplies across trials. Training regroup restores HP and clears status/carry links. The fixed-v1 edition instead restores its base company each map. Retry restores the active edition’s actual starting checkpoint. Progression balance is authored, its RNG is the prototype stream, and promotions are not enabled in Company Trials. The separate Promotion Practice menu offers independent wounded/full-HP fixtures with a fixed promotion target; no progress carries between those cases.</p><p>Keyboard: Tab to controls, arrow keys across the map, Enter or Space to select, Escape to go Back or skip combat. On touch screens, tap units, destinations and commands. Reduced motion and Skip preserve every already-committed result. Journal contains action history.</p><p>Saves stay in this browser and local server address. Pending movement is not saved; committed inventory, support actions, RNG and remaining Canto are preserved. Older edition saves remain separate and keep their original rules.</p><button id="pov-help-close">Return to game</button></dialog>`);
const view = root.querySelector<HTMLElement>("#pov-view")!;
const dialog = root.querySelector<HTMLDialogElement>("#pov-dialog")!;
const helpDialog = root.querySelector<HTMLDialogElement>("#pov-help-dialog");
const journalDialog = root.querySelector<HTMLDialogElement>("#pov-journal-dialog")!;
let originalPlaybackDone: (() => void) | undefined;
const originalHostOptions: HostOptions = {
  storage, reducedMotion,
  onStatus: (message, error = "") => {
    saveStatus = message; saveError = error;
    root.querySelector("#pov-status")!.textContent = message;
    root.querySelector("#pov-save-error")!.textContent = error;
  },
  onScreenChange: () => render(),
  onExit: () => safely(returnHome),
  playClips: playResolvedClips,
  cancelPresentation: () => { originalPlaybackDone = undefined; combatPlayer.cancel(); view.inert = false; },
  confirm
};
function playResolvedClips(clips: Parameters<HostOptions["playClips"]>[0], done: () => void) {
  root.querySelector("#pov-animation-error")!.textContent = "";
  originalPlaybackDone = done;
  // Arm the lock before play: an immediate rendering failure can finish synchronously.
  view.inert = true;
  document.body.dataset.povPlayback = "playing";
  try { combatPlayer.play(clips, reducedMotion); }
  catch (error) { cancelPlayback(); throw error; }
  requestAnimationFrame(() => {
    if (combatPlayer.isPlaying()) root.querySelector<HTMLButtonElement>("#pov-combat-skip")?.focus({ preventScroll: true });
  });
}
const fixedOriginalHost = isRelease ? new OriginalTacticsHost(originalHostOptions) : undefined;
const progressionHost = isRelease ? new OriginalTacticsHost({ ...originalHostOptions }, companyTrialsService) : undefined;
const promotionHost = isRelease ? new OriginalTacticsHost({ ...originalHostOptions }, promotionTrialsService) : undefined;
let originalHost: typeof fixedOriginalHost | typeof progressionHost | typeof promotionHost = fixedOriginalHost;
if (originalHost?.hasResume && (originalHost.stage > 0 || originalHost.screen !== "briefing")) opening = false;
root.querySelector("#pov-journal")!.addEventListener("click", () => { if (canonicalMode && originalHost?.openJournal()) return; renderJournal(); journalDialog.showModal(); });
root.querySelector("#pov-journal-close")!.addEventListener("click", () => journalDialog.close());
root.querySelector("#pov-help")?.addEventListener("click", () => helpDialog?.showModal());
root.querySelector("#pov-help-close")?.addEventListener("click", () => helpDialog?.close());
const motionControl = root.querySelector<HTMLInputElement>("#pov-reduced-motion")!;
motionControl.checked = reducedMotion;
const compactMenu=root.querySelector<HTMLButtonElement>("#pov-compact-menu");
const headerActions=root.querySelector<HTMLElement>("#pov-header-actions")!;
const closeCompactMenu=(focus=false)=>{compactMenu?.setAttribute("aria-expanded","false");if(focus)compactMenu?.focus({preventScroll:true});};
compactMenu?.addEventListener("click",event=>{
  const open=compactMenu.getAttribute("aria-expanded")==="true";compactMenu.setAttribute("aria-expanded",String(!open));
  if(!open&&event.detail===0)headerActions.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({preventScroll:true});
});
document.addEventListener("pointerdown",event=>{if(compactMenu?.getAttribute("aria-expanded")==="true"&&event.target instanceof Node&&!headerActions.contains(event.target)&&!compactMenu.contains(event.target))closeCompactMenu();});
const combatPlayer = createCombatPlayer(root.querySelector<HTMLElement>("#pov-combat-host")!, {
  onError: () => {
    root.querySelector("#pov-animation-error")!.textContent = "The action resolved, but its animation could not play. Your committed game state is preserved.";
  },
  onComplete: () => {
    const done = originalPlaybackDone; originalPlaybackDone = undefined;
    view.inert = false; done?.();
    render();
    // Rendering the canonical screen can replace the board or remove Skip.
    // Leave any surviving focus (such as a toolbar control or dialog) alone.
    const active = document.activeElement;
    if (done && canonicalMode && !home && !opening && !storyChapter &&
        (!active || active === document.body || active.id === "pov-combat-skip")) {
      originalHost?.focusAfterPlayback(view);
    }
    if (!isRelease && !home && !opening) requestAnimationFrame(() => {
      (state.screen === "results" ? view : root.querySelector(".pov-battle-status"))?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }
});
function syncMotion(){
  reducedMotion=motionOverride??systemMotion.matches;motionControl.checked=reducedMotion;
  originalHost?.setReducedMotion(reducedMotion);
  if(reducedMotion){cancelWalk();if(combatPlayer.isPlaying())combatPlayer.skip();}
}
motionControl.addEventListener("change",()=>{
  motionOverride=motionControl.checked;
  try{localStorage.setItem("got-pov:reduced-motion:v1",String(motionOverride));}catch{ /* The preference still applies in this session. */ }
  syncMotion();
});
systemMotion.addEventListener("change",()=>{if(motionOverride===undefined)syncMotion();});

function paragraph(parent: HTMLElement, text: string, className = ""): HTMLParagraphElement {
  const node = document.createElement("p"); node.textContent = text; node.className = className; parent.append(node); return node;
}
function heading(parent: HTMLElement, text: string, level: "h2" | "h3" = "h2") {
  const node = document.createElement(level); node.textContent = text; parent.append(node); return node;
}
function button(parent: HTMLElement, label: string, action: () => void, disabled = false) {
  const node = document.createElement("button"); node.textContent = label; node.disabled = disabled;
  node.addEventListener("click", () => safely(action)); parent.append(node); return node;
}
function card(parent: HTMLElement, title?: string) {
  const node = document.createElement("section"); node.className = "pov-card"; parent.append(node); if (title) heading(node, title); return node;
}
function coordinate(to: Point) { return `${String.fromCharCode(65 + to.x)}${to.y + 1}`; }
function same(a: Point, b: Point) { return a.x === b.x && a.y === b.y; }
function clearControl() { cancelWalk(); pendingWalk = undefined; selectedId = undefined; plannedTo = undefined; targetId = undefined; inspectedId = undefined; mode = "idle"; }
function cancelWalk() {
  walkAnimation?.cancel(); walkAnimation = undefined;
  root.querySelectorAll("[data-walking]").forEach(token => token.removeAttribute("data-walking"));
}
function playWalk(board: HTMLElement) {
  const walk = pendingWalk; pendingWalk = undefined;
  if (!walk || reducedMotion || walk.path.length < 2) return;
  const token = board.querySelector<HTMLElement>(`[data-unit-id="${walk.unitId}"]`);
  const end = walk.path[walk.path.length - 1];
  const tile = board.querySelector<HTMLElement>(`[data-x="${end.x}"][data-y="${end.y}"]`);
  if (!token || !tile || typeof token.animate !== "function") return;
  const size = tile.getBoundingClientRect();
  const frames = walk.path.map(point => ({ transform: `translate(${(point.x - end.x) * size.width}px, ${(point.y - end.y) * size.height}px)` }));
  token.dataset.walking = "true";
  const animation = token.animate(frames, { duration: previewWalkDuration(walk.path), easing: "linear" });
  walkAnimation = animation;
  animation.onfinish = () => { token.removeAttribute("data-walking"); if (walkAnimation === animation) walkAnimation = undefined; };
}
function announcePhase() {
  const key = `${state.battle.instanceId}:${state.battle.turn}:${state.battle.phase}`;
  if (key === lastPhaseKey) return;
  lastPhaseKey = key;
  const banner = root.querySelector<HTMLElement>("#pov-turn-banner")!;
  phaseAnimation?.cancel();
  banner.textContent = `${state.battle.phase === "player" ? "Player" : "Enemy"} Turn · ${state.battle.turn}`;
  banner.dataset.team = state.battle.phase; banner.hidden = false;
  phaseAnimation = banner.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: reducedMotion ? 350 : 620 });
  phaseAnimation.onfinish = () => { banner.hidden = true; };
}
function clearAI() { if (aiTimer) clearTimeout(aiTimer); aiTimer = undefined; }

function persist() {
  if (canonicalMode && originalHost) { originalHost.save(); return; }
  if (autosaveBlocked) { saveStatus = "Playing without saving; the invalid saved data is preserved."; return; }
  const result = saveGame(storage, state, saveKey);
  if (result.ok) { saveStatus = "Saved locally."; saveError = ""; }
  else { saveStatus = "Progress is only in this session; save failed."; saveError = result.message; }
}
function cancelPlayback() { originalPlaybackDone = undefined; combatPlayer.cancel(); view.inert = false; view.classList.remove("pov-playback-locked"); }
function commit(next: PovState) { clearAI(); cancelPlayback(); state = next; resumeAvailable = true; clearControl(); persist(); }
function commitTransition(transition: CampaignTransition) {
  const before = state.battle;
  clearAI(); state = transition.state; resumeAvailable = true; clearControl(); persist();
  root.querySelector("#pov-animation-error")!.textContent = "";
  try {
    const clips = buildCombatClips(before, state.battle, transition.events);
    if (clips.length) {
      combatPlayer.play(clips, reducedMotion);
      requestAnimationFrame(() => {
        if (!isRelease && combatPlayer.isPlaying()) root.querySelector("#pov-combat")?.scrollIntoView({ block: "center", behavior: "instant" });
      });
    }
  } catch {
    cancelPlayback();
    root.querySelector("#pov-animation-error")!.textContent = "The action resolved, but its animation could not play. Your committed game state is preserved.";
  }
}
function safely(action: () => void) {
  const previousMode = mode, previousInspection = inspectedId;
  const previousScreen = state.screen, previousHome = home, previousOpening = opening, previousStoryChapter = storyChapter;
  try { action(); errorText = ""; }
  catch (error) { errorText = error instanceof Error ? error.message : String(error); }
  render();
  if (isRelease && !combatPlayer.isPlaying() && (previousScreen !== state.screen || previousHome !== home || previousOpening !== opening || previousStoryChapter !== storyChapter)) {
    requestAnimationFrame(() => { if (!dialog.open && !helpDialog?.open) view.scrollTo({ top: 0, behavior: "instant" }); });
  }
  if (isRelease && keyboardInput && !home && !opening && state.screen === "battle") {
    requestAnimationFrame(() => {
      if (home || opening || dialog.open || helpDialog?.open) return;
      if (combatPlayer.isPlaying()) (root.querySelector("#pov-combat-skip") as HTMLElement | null)?.focus();
      else {
        const selector = mode === "move" || (mode === "idle" && !inspectedId) ? `.pov-tile[data-x="${lastTile.x}"][data-y="${lastTile.y}"]` : "#pov-panel button:not(:disabled)";
        (root.querySelector(selector) as HTMLElement | null)?.focus({ preventScroll: true });
      }
    });
  }
  // Preserve the older demo's scrolling workflow; only the release uses the
  // fixed playfield. Its historical actual-input acceptance remains meaningful.
  if (!isRelease && matchMedia("(max-width: 760px)").matches && !home && !opening && state.screen === "battle" && !combatPlayer.isPlaying() && (previousMode !== mode || previousInspection !== inspectedId)) {
    requestAnimationFrame(() => {
      if (opening || state.screen !== "battle" || combatPlayer.isPlaying()) return;
      const active = mode === "move" || (mode === "idle" && !inspectedId) ? "#pov-board" : "#pov-panel";
      root.querySelector(active)?.scrollIntoView({ block: "start", behavior: "instant" });
    });
  }
}
function confirm(title: string, description: string, action: () => void) {
  root.querySelector("#pov-dialog-title")!.textContent = title;
  root.querySelector("#pov-dialog-description")!.textContent = description;
  confirmation = action; dialog.showModal();
}
root.querySelector("#pov-dialog-cancel")!.addEventListener("click", () => { dialog.close(); confirmation = undefined; });
root.querySelector("#pov-dialog-confirm")!.addEventListener("click", () => { const action = confirmation; dialog.close(); confirmation = undefined; safely(() => action?.()); });
root.querySelector("#pov-save")!.addEventListener("click", () => safely(() => {
  if (autosaveBlocked) confirm("Replace invalid save?", "Replace the preserved invalid saved data with the current committed game state?", () => { autosaveBlocked = false; persist(); });
  else { persist(); if (mode !== "idle") saveStatus += " Pending movement and menus were not saved."; }
}));
root.querySelector("#pov-load")!.addEventListener("click", () => safely(() => {
  leaveStory(); clearAI(); cancelPlayback();
  if (canonicalMode && originalHost) { originalHost.load(); home = false; opening = false; return; }
  const result = loadSave(storage, saveKey);
  if (result.status === "valid") { clearAI(); clearControl(); state = result.state; resumeAvailable = true; home = false; opening = false; recovery = false; autosaveBlocked = false; saveError = ""; saveStatus = "Loaded local save."; }
  else if (result.status === "missing") { saveStatus = "No saved game found; the current run is unchanged."; }
  else { clearAI(); saveError = result.message; saveStatus = "The current run has not been replaced."; if (result.status === "invalid") { recovery = true; autosaveBlocked = true; } }
}));
function prepareNewCampaign(): () => void {
  return fixedOriginalHost
    ? fixedOriginalHost.prepareReplacement(() => newCampaign(true))
    : () => newCampaign();
}
function newCampaign(confirmed = false) {
  if (isRelease) {
    if (!confirmed && !fixedOriginalHost?.canSaveCurrent()) {
      confirm("Start a new campaign?", "Replace the current fixed-v1 Company Trials campaign? Story, tutorial and other edition saves remain unchanged.", prepareNewCampaign());
      return;
    }
    // A verified trial reset is independent of story/archive storage. Do not
    // leave the current battle, change routes or discard state if it failed.
    if (!fixedOriginalHost?.resetVerified()) return;
  }
  originalHost?.leave(); originalHost = fixedOriginalHost; originalHost?.setReducedMotion(reducedMotion);
  leaveStory();
  if (!isRelease) {
    const reset = saveTutorialGame(storage, -1, initialTutorialProgress(), { replaceInvalid: true });
    if (!reset.ok) throw new Error(reset.message);
  }
  canonicalMode = isRelease;
  saveKey = isRelease ? POV_FE7_SAVE_KEY : POV_SAVE_KEY;
  clearAI(); cancelPlayback(); clearControl(); state = createPovState("fixed", isRelease ? "fe7" : undefined); resumeAvailable = true; home = false; opening = !isRelease; archivedPrologue = false; prologueFrame = undefined; recovery = false; autosaveBlocked = false;
  if (!isRelease) persist();
}
function openProgression(reset = false) {
  if (!progressionHost) return;
  originalHost?.leave(); originalHost = progressionHost; originalHost.setReducedMotion(reducedMotion);
  leaveStory(); clearAI(); cancelPlayback(); clearControl();
  canonicalMode = true; home = false; opening = false;
  recovery = false; autosaveBlocked = false;
  if (reset) progressionHost.reset();
  else progressionHost.announceStatus();
}
function newProgression() {
  if (progressionHost?.hasResume || progressionHost?.loadError) {
    confirm("Start a new progression campaign?", "Replace only the Company Trials progression save? Fixed, legacy and tutorial saves remain unchanged.", progressionHost.prepareReplacement(() => openProgression(true)));
  } else openProgression(true);
}
function openPromotion(caseId?: PromotionTrialCaseId) {
  if (!promotionHost) return;
  originalHost?.leave(); originalHost = promotionHost; originalHost.setReducedMotion(reducedMotion);
  leaveStory(); clearAI(); cancelPlayback(); clearControl();
  canonicalMode = true; home = false; opening = false; recovery = false; autosaveBlocked = false;
  if (caseId) promotionHost.reset(createPromotionTrialsCampaign(caseId));
  else promotionHost.announceStatus();
}
function newPromotion(caseId: PromotionTrialCaseId) {
  if (promotionHost?.hasResume || promotionHost?.loadError) {
    confirm("Replace Promotion Practice?", `Start an independent ${caseId === "full" ? "Full HP" : "Wounded"} case and replace only the Promotion Practice save? No progress carries between cases. Company Trials, fixed-v1 and historical saves remain unchanged.`, () => openPromotion(caseId));
  } else openPromotion(caseId);
}
root.querySelector("#pov-new")!.addEventListener("click", () => {
  if (canonicalMode && originalHost === promotionHost && promotionHost) { safely(() => newPromotion(promotionHost.campaign.caseId)); return; }
  if (canonicalMode && originalHost?.progression) { safely(newProgression); return; }
  confirm("Start a new campaign?", isRelease ? "Start a fixed-v1 Company Trials campaign and reset its save? Story, tutorial and other edition saves remain unchanged." : "This replaces the current run and its local save. The prologue and all training progress will reset.", prepareNewCampaign());
});
root.querySelector("#pov-prologue")!.addEventListener("click", () => safely(() => { originalHost?.leave(); leaveStory(); clearAI(); cancelPlayback(); clearControl(); opening = !opening; archivedPrologue = false; prologueFrame = undefined; }));
function returnHome() { originalHost?.leave(); leaveStory(); clearAI(); cancelPlayback(); clearControl(); home = true; prologueFrame = undefined; requestAnimationFrame(() => view.scrollTo({ top: 0, behavior: "instant" })); }
root.querySelector("#pov-home")?.addEventListener("click", () => safely(returnHome));
root.querySelector("#pov-story-menu")?.addEventListener("click", () => safely(returnHome));
window.addEventListener("message", event => {
  if (home || recovery || !storyFrame?.isConnected || !storyChapter || storyChapter === "workshop" || storyChapter === "castle-black" || storyChapter === "crossroads" || storyChapter === "high-road" || storyChapter === "post-high-road" || storyChapter === "wolfswood-rescue" || storyChapter === "post-wolfswood") return;
  const message = readStoryMessage(event, storyFrame.contentWindow, location.origin, storyChapter);
  // The host owns the viewport; validated legacy height messages never grow the page.
  if (message?.type === "height") return;
  if (message?.type === "complete" || message?.type === "navigate") safely(() => {
    if (message.target === "tactics") {
      if (isRelease && !storyTowerArchive) openStory("castle-black");
      else { leaveStory(); opening = false; saveStatus = "Archived chapter complete. Company Trials keeps its separate tactical progress."; }
    }
    else if (message.target === "prologue") { leaveStory(); opening = true; archivedPrologue = false; prologueFrame = undefined; }
    else openStory(message.target);
  });
});
window.addEventListener("message", event => {
  if (home || storyChapter || !opening || recovery || !prologueFrame?.isConnected) return;
  const message = readPrologueMessage(event, prologueFrame.contentWindow, location.origin, isRelease && !archivedPrologue ? DIRECTED_PROLOGUE_CONTENT : undefined);
  if (message?.type === "height") return;
  if (message?.type === "complete") safely(() => {
    if (isRelease && !archivedPrologue) { openStory("wolves"); return; }
    opening = false; clearControl(); saveStatus = "Prologue complete. The tactical encounter is ready; existing training progress is preserved."; });
});

function previewBattle(): BattleState {
  if (!selectedId || !plannedTo) return state.battle;
  const unit = state.battle.units.find(entry => entry.id === selectedId)!;
  return same(unit.position, plannedTo) ? state.battle : applyBattleAction(state.battle, { type: "move", unitId: selectedId, to: plannedTo }).state;
}
function can(action: ActivationCommand, battle = previewBattle()) {
  try { applyBattleAction(battle, action); return true; } catch { return false; }
}
function targets(kind: "attack" | "heal", battle = previewBattle()) {
  if (!selectedId) return [];
  return battle.units.filter(unit => unit.hp > 0 && can({ type: kind, unitId: selectedId!, targetId: unit.id }, battle));
}
function finish(command: ActivationCommand) {
  if (!selectedId) throw new Error("Select an active unit first");
  const unit = state.battle.units.find(entry => entry.id === selectedId)!;
  commitTransition(commitActivationWithEvents(state, selectedId, plannedTo ?? unit.position, command));
}
function back() {
  if (mode === "attack-confirm") { mode = "attack-target"; targetId = undefined; }
  else if (mode === "heal-confirm") { mode = "heal-target"; targetId = undefined; }
  else if (["attack-target", "heal-target", "interact-confirm"].includes(mode)) { mode = "command"; targetId = undefined; }
  else if (mode === "command") {
    if (selectedId && plannedTo) pendingWalk = { unitId: selectedId, path: previewWalkPath(state.battle, selectedId, plannedTo).reverse() };
    mode = "move"; plannedTo = undefined;
  }
  else clearControl();
}
document.addEventListener("keydown", event => {
  if(event.key==="Escape"&&compactMenu?.getAttribute("aria-expanded")==="true"&&getComputedStyle(compactMenu).display!=="none"){
    event.preventDefault();event.stopImmediatePropagation();closeCompactMenu(true);return;
  }
  if (isRelease) keyboardInput = true;
  if (event.key === "Escape" && combatPlayer.isPlaying() && (canonicalMode || storyChapter === "castle-black" || storyChapter === "high-road" || storyChapter === "wolfswood-rescue")) {
    event.preventDefault(); event.stopImmediatePropagation(); combatPlayer.skip(); return;
  }
  if (canonicalMode) return;
  if (event.key !== "Escape" || dialog.open || helpDialog?.open || journalDialog.open || home || storyChapter) return;
  event.preventDefault();
  if (combatPlayer.isPlaying()) combatPlayer.skip();
  else safely(back);
});
document.addEventListener("pointerdown", () => { keyboardInput = false; });

function clickTile(to: Point) {
  lastTile = { ...to };
  if (combatPlayer.isPlaying() || state.screen !== "battle" || state.battle.phase !== "player" || state.battle.outcome) return;
  const battle = previewBattle();
  const occupant = battle.units.find(unit => unit.hp > 0 && same(unit.position, to));
  if (mode === "idle") {
    if (occupant?.team === "player" && !occupant.acted) { inspectedId = undefined; selectedId = occupant.id as PlayerId; mode = "move"; }
    else inspectedId = occupant?.id;
  } else if (mode === "move" && selectedId) {
    if (!reachableTiles(state.battle, selectedId).some(tile => same(tile, to))) throw new Error("Choose a reachable unoccupied tile");
    pendingWalk = { unitId: selectedId, path: previewWalkPath(state.battle, selectedId, to) };
    plannedTo = { ...to }; mode = "command";
  } else if ((mode === "attack-target" || mode === "heal-target") && occupant) {
    const kind = mode === "attack-target" ? "attack" : "heal";
    if (!targets(kind, battle).some(unit => unit.id === occupant.id)) throw new Error("Choose an eligible target");
    targetId = occupant.id; mode = kind === "attack" ? "attack-confirm" : "heal-confirm";
  }
}

function renderParty(parent: HTMLElement) {
  const list = card(parent, "Company"); list.id = "pov-party";
  const projected = state.screen === "results" && state.battle.outcome === "victory" ? createBattleUnits(state.party, state.growthMode, state.battle.encounterId, state.battle.combatModel) : [];
  for (const id of playerIds) {
    const member = state.party[id];
    const unit = state.battle.units.find(entry => entry.id === id)!;
    const row = document.createElement("article"); row.className = "pov-party-member"; row.dataset.unitId = id;
    heading(row, member.name, "h3");
    const className = povProgression.classDefinitions.find(entry => entry.id === member.progression.classId)!.name;
    paragraph(row, className);
    if (isRelease && unit.loadoutId) paragraph(row, `${getLoadout(unit.loadoutId).name} · AS ${unit.attackSpeed}`, "pov-loadout");
    const stats = document.createElement("dl"); stats.className = "pov-metrics";
    for (const [label, key, value] of [
      ["HP", "hp", `${unit.hp}/${unit.maxHp}`], ["Level", "level", String(getLevel(member.progression, povProgression))],
      [isRelease ? "XP" : "Career XP", "xp", String(member.progression.xp)], [state.rewards.applied ? "Mission XP" : "Pending XP", "pending", String(state.rewards.pendingXp[id])]
    ]) {
      const item = document.createElement("div"); const term = document.createElement("dt"); term.textContent = label;
      const amount = document.createElement("dd"); amount.textContent = value; amount.dataset.stat = key; item.append(term, amount); stats.append(item);
    }
    row.append(stats);
    const next = projected.find(entry => entry.id === id);
    if (next) paragraph(row, `${isRelease ? "Next encounter" : "Derived progression stats"}: max HP ${next.maxHp}, power ${next.power}, guard ${next.guard}${next.healingPower ? `, care ${next.healingPower} HP per supply` : ""}.${isRelease ? "" : " Completed battle HP above is unchanged."}`, "pov-muted");
    if (state.screen === "battle") {
      const select = button(row, isRelease ? "Select" : `Select ${member.name}`, () => { journalDialog.close(); clickTile(unit.position); }, unit.hp <= 0 || unit.acted || state.battle.phase !== "player" || mode !== "idle");
      if (isRelease) select.setAttribute("aria-label", `Select ${member.name}`);
    }
    list.append(row);
  }
}

function renderBoard(parent: HTMLElement, battle: BattleState) {
  const encounter = getEncounter(battle.encounterId);
  const mapCard = card(parent); mapCard.classList.add("pov-map-card");
  const board = document.createElement("div"); board.id = "pov-board"; board.setAttribute("role", "group"); board.setAttribute("aria-label", "Training battlefield");
  board.style.gridTemplateColumns = `repeat(${encounter.width}, minmax(0, 1fr))`;
  board.style.aspectRatio = `${encounter.width}/${encounter.height}`;
  board.style.setProperty("--map-ratio", String(encounter.width / encounter.height));
  const reach = selectedId && mode === "move" ? reachableTiles(state.battle, selectedId) : [];
  const threats = showThreats ? enemyThreatTiles(state.battle, encounter) : [];
  const weaponRange = selectedId && ["command", "attack-target", "attack-confirm"].includes(mode) ? attackRangeTiles(battle, encounter, selectedId, { includeMovement: false }) : [];
  const attackArea = selectedId && mode === "move" ? attackRangeTiles(state.battle, encounter, selectedId).filter(point => !reach.some(tile => same(tile, point))) : [];
  const highlighted = mode.startsWith("attack") ? targets("attack", battle) : mode.startsWith("heal") ? targets("heal", battle) : [];
  for (let y = 0; y < encounter.height; y++) for (let x = 0; x < encounter.width; x++) {
    const to = { x, y }; const terrain = encounter.tiles[y][x];
    const unit = battle.units.find(entry => entry.hp > 0 && same(entry.position, to));
    const tile = document.createElement("button"); tile.className = `pov-tile terrain-${terrain}`; tile.dataset.x = String(x); tile.dataset.y = String(y);
    if (reach.some(point => same(point, to))) tile.classList.add("reachable");
    if (threats.some(point => same(point, to))) tile.classList.add("threatened");
    if (weaponRange.some(point => same(point, to))) tile.classList.add("weapon-range");
    if (attackArea.some(point => same(point, to))) tile.classList.add("attack-area");
    if (unit && highlighted.some(entry => entry.id === unit.id)) tile.classList.add("targetable");
    if (unit?.id === selectedId) tile.classList.add("selected");
    if (same(to, encounter.objective)) tile.classList.add("beacon");
    tile.setAttribute("aria-label", `${coordinate(to)}, ${terrain}${same(to, encounter.objective) ? ", beacon" : ""}${unit ? `, ${unit.name}, ${unit.hp}/${unit.maxHp} HP${unit.acted ? ", acted" : ""}` : ""}`);
    tile.disabled = battle.phase !== "player" || Boolean(battle.outcome);
    const point = document.createElement("small"); point.className = "pov-coordinate"; point.textContent = coordinate(to); tile.append(point);
    if (unit) {
      const token = document.createElement("span"); token.className = `pov-token team-${unit.team}${unit.acted ? " spent" : ""}`;
      token.textContent = unit.id === "medic" ? "+" : unit.id === "bow" || unit.classId === "archer" ? "A" : unit.id === "foe-leader" ? "C" : "S";
      if (isRelease) { token.innerHTML = figureMarkup(unit); token.classList.add("pov-figure-token"); }
      token.dataset.unitId = unit.id;
      token.setAttribute("aria-label", `${unit.team === "player" ? "Player" : "Enemy"} unit`);
      tile.append(token); const hp = document.createElement("small"); hp.className = "pov-tile-hp"; hp.textContent = String(unit.hp); tile.append(hp);
    } else if (same(to, encounter.objective)) { const marker = document.createElement("span"); marker.textContent = state.battle.objectiveSecured ? "✓" : "◆"; tile.append(marker); }
    tile.addEventListener("click", () => safely(() => clickTile(to))); board.append(tile);
    if (isRelease) tile.addEventListener("keydown", event => {
      const directions: Record<string, Point> = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 } };
      const step = directions[event.key]; if (!step) return;
      event.preventDefault();
      const next = { x: Math.max(0, Math.min(encounter.width - 1, x + step.x)), y: Math.max(0, Math.min(encounter.height - 1, y + step.y)) };
      lastTile = next; board.querySelector<HTMLButtonElement>(`[data-x="${next.x}"][data-y="${next.y}"]`)?.focus();
    });
  }
  mapCard.append(board);
  playWalk(board);
  paragraph(mapCard, isRelease ? "Blue figures: your company · Red figures: opposition · ◆: beacon. Dimmed units have already acted." : "S: melee · A: archer · +: medic · C: captain · ◆: beacon. Blue units are yours; red units are enemies.", "pov-muted");
  const toggle = button(mapCard, showThreats ? "Hide enemy threat range" : "Show enemy threat range", () => { showThreats = !showThreats; });
  toggle.id = "pov-threat-toggle"; toggle.setAttribute("aria-pressed", String(showThreats));
  paragraph(mapCard, "Blue tiles: movement · Red tiles: attack reach. Select a red unit to inspect it before committing an action.", "pov-muted");
  if (showThreats) paragraph(mapCard, "Threat shows possible enemy movement + attack reach on the current board. It is not a promise of the next AI action. Walls stop movement; this prototype has no line-of-sight rule.", "pov-muted");
  return mapCard;
}

function renderCommands(parent: HTMLElement, battle: BattleState) {
  const panel = card(parent); panel.id = "pov-panel";
  const unit = battle.units.find(entry => entry.id === selectedId);
  const titles: Record<Mode, string> = { idle: "Choose a unit", move: "Choose a destination", command: "Actions", "attack-target": "Attack target", "attack-confirm": "Attack forecast", "heal-target": "Care target", "heal-confirm": "Care forecast", "interact-confirm": "Secure beacon" };
  panel.dataset.mode = mode;
  panel.dataset.inspection = String(!!inspectedId);
  if (isRelease && mode === "attack-confirm" && unit && targetId) {
    const confirmedTarget = targetId;
    renderForecastPanel(panel, buildPrecombatForecast(battle, unit.id, confirmedTarget),
      () => safely(back),
      () => safely(() => {
        if (mode !== "attack-confirm" || selectedId !== unit.id || targetId !== confirmedTarget) return;
        finish({ type: "attack", unitId: unit.id, targetId: confirmedTarget });
      }));
    return;
  }
  heading(panel, titles[mode]);
  const inspected = inspectedId ? battle.units.find(entry => entry.id === inspectedId && entry.hp > 0) : undefined;
  if (inspected && mode === "idle") {
    const details = document.createElement("section"); details.id = "pov-inspection"; details.dataset.unitId = inspected.id;
    heading(details, inspected.name, "h3");
    const className = povProgression.classDefinitions.find(entry => entry.id === inspected.classId)?.name ?? inspected.classId;
    paragraph(details, `${inspected.team === "enemy" ? "Enemy" : "Ally"} · ${className} · ${inspected.hp}/${inspected.maxHp} HP`);
    paragraph(details, `Power ${inspected.power} · Guard ${inspected.guard} · Move ${inspected.movement} · Range ${inspected.minRange === inspected.maxRange ? inspected.minRange : `${inspected.minRange}–${inspected.maxRange}`}`);
    if (isRelease && inspected.loadoutId) paragraph(details, `${getLoadout(inspected.loadoutId).name} · Attack speed ${inspected.attackSpeed}`);
    if (inspected.id === "foe-leader") paragraph(details, "This captain holds position and attacks only within weapon reach.", "pov-muted");
    if (inspected.healingPower > 0) paragraph(details, `Care ${inspected.healingPower} HP · Supplies ${inspected.healingCharges}`);
    button(details, "Close inspection", () => { inspectedId = undefined; }); panel.append(details);
  }
  if (unit) paragraph(panel, isRelease ? `${unit.name} · ${unit.hp}/${unit.maxHp} HP` : `${unit.name} · ${unit.hp}/${unit.maxHp} HP · power ${unit.power}, guard ${unit.guard}, movement ${unit.movement} · weapon range ${unit.minRange === unit.maxRange ? unit.minRange : `${unit.minRange}–${unit.maxRange}`}`, "pov-unit-summary");

  if (mode !== "idle") { const backButton = button(panel, "Back", back); backButton.id = "pov-back"; }
  if (!unit) { paragraph(panel, battle.phase === "enemy" ? "The enemy phase is resolving." : "Select a ready company unit, then choose a blue destination or its current tile."); return; }
  if (mode === "move") paragraph(panel, "Choose a blue tile. Back returns to the starting square until you commit an action or Wait.");
  if (mode === "command") {
    button(panel, "Attack", () => { mode = "attack-target"; }, !targets("attack", battle).length);
    if (unit.healingPower > 0) { paragraph(panel, `Care supplies: ${unit.healingCharges}`); button(panel, "Provide care", () => { mode = "heal-target"; }, !targets("heal", battle).length); }
    if (!isRelease || can({ type: "interact", unitId: unit.id }, battle)) button(panel, "Secure beacon", () => { mode = "interact-confirm"; }, !can({ type: "interact", unitId: unit.id }, battle));
    button(panel, "Wait", () => finish({ type: "wait", unitId: unit.id }));
  }
  if (mode === "attack-target" || mode === "heal-target") for (const target of targets(mode === "attack-target" ? "attack" : "heal", battle)) {
    button(panel, `${mode === "attack-target" ? "Attack" : "Care for"} ${target.name}`, () => clickTile(target.position));
  }
  if (mode === "attack-confirm" && targetId) {
    const target = battle.units.find(entry => entry.id === targetId)!; const forecast = attackForecast(battle, unit.id, targetId);
    const forecastBox = document.createElement("div"); forecastBox.id = "pov-forecast";
    paragraph(forecastBox, isRelease ? `${unit.name} → ${target.name}. Every strike below hits; a lethal hit stops the exchange.` : `${unit.name} → ${target.name}. Deterministic single strike; no retaliation in this ruleset.`);
    const damage = paragraph(forecastBox, String(forecast.damage)); damage.id = "pov-forecast-damage";
    const after = paragraph(forecastBox, String(forecast.targetHpAfter)); after.id = "pov-forecast-after";
    damage.setAttribute("aria-label", "Forecast damage"); after.setAttribute("aria-label", "Target HP after attack"); panel.append(forecastBox);
    button(panel, "Confirm attack", () => finish({ type: "attack", unitId: unit.id, targetId: target.id }));
  }
  if (mode === "heal-confirm" && targetId) {
    const target = battle.units.find(entry => entry.id === targetId)!;
    paragraph(panel, `Restore ${Math.min(unit.healingPower, target.maxHp - target.hp)} HP to ${target.name}. This spends one care supply and ends the medic's action.`);
    button(panel, "Confirm care", () => finish({ type: "heal", unitId: unit.id, targetId: target.id }));
  }
  if (mode === "interact-confirm") {
    paragraph(panel, "Secure the beacon and end this unit's action. Victory requires all enemies defeated as well.");
    button(panel, "Confirm objective", () => finish({ type: "interact", unitId: unit.id }));
  }
}

function renderBriefing() {
  const encounter = getEncounter(state.battle.encounterId);
  const enemies = state.battle.units.filter(unit => unit.team === "enemy").length;
  const intro = card(view, `Mechanics encounter: ${encounter.name}`);
  paragraph(intro, encounter.briefing);
  paragraph(intro, `Encounter ${encounterIndex(encounter.id) + 1} of ${encounters.length}. Defeat the ${enemies} enemies and secure the beacon at ${coordinate(encounter.objective)} within ${encounter.maxTurns} turns. Each unit can move once, then attack, provide care, interact or Wait. Forest costs two movement; walls block movement.`);
  paragraph(intro, state.battle.combatModel === "fe7" ? "The soldier and medic use iron swords at range one; iron bows fire at range two. Read HP, damage, hit, critical chance and both weapons before confirming an attack. Unit stats, terrain, weapon triangle, weight and remaining uses affect the original combat rules. The medic provides adjacent nonmagical care with three supplies." : isRelease ? "The soldier and medic strike adjacent targets; the bow reaches two to three tiles. A defender counters within weapon range, and four more attack speed grants a follow-up. Read both sides of the forecast before confirming. The medic's care restores adjacent allies with three supplies." : "The soldier attacks adjacent targets. The archer attacks at range 2–3. The medic provides adjacent, nonmagical care with three supplies. Damage is deterministic, with no counterattacks or critical rolls in this provisional slice.");
  paragraph(intro, isRelease ? "Mission XP is awarded at victory. The company begins at career level four; level five opens each class's fixed promotion. Promotion preserves career experience." : "Mission XP stays pending until victory. Demo trainees start at career level 4 so one successful mission can demonstrate their fixed promotion path. These units and numbers are neutral test fixtures, not story-cast assignments.", "pov-muted");
  if (encounterIndex(encounter.id) > 0) paragraph(intro, "Your company keeps all earlier earned XP and promotions. At this checkpoint the company regroups: fallen trainees return, HP and care supplies are restored. This is an explicit demo rule; there is no permanent death in these training encounters.");
  if (isRelease && encounterIndex(encounter.id) === 0) button(intro, "Continue story: Wolves of Winterfell", () => openStory("wolves"));
  button(intro, "Start training encounter", () => commit(startEncounter(state)));
  renderParty(view);
}

function renderPrologue() {
  if (prologueFrame?.isConnected) return;
  view.replaceChildren();
  const panel = card(view, "Prologue · The Others Return");
  panel.classList.add("pov-prologue-card");
  paragraph(panel, isRelease && !archivedPrologue ? "Directed opening. Read or tap through the scene; the first playable tutorial takes place at Castle Black." : "Archived guided prototype. Next waits for each lesson. Its checkpoint is separate from the new story and tutorial.", "pov-muted");
  prologueFrame = document.createElement("iframe");
  prologueFrame.id = "pov-prologue-frame";
  prologueFrame.title = "The Others Return prologue";
  prologueFrame.src = `./the-others-return.html?integrated=1${isRelease ? `&campaign=release${archivedPrologue ? "&archive=1" : ""}` : ""}`;
  prologueFrame.setAttribute("allow", "autoplay");
  panel.append(prologueFrame);
}

function renderStory() {
  if (storyFrame?.isConnected || storyChapter === "castle-black" && view.querySelector(".castle-lesson") || storyChapter === "high-road" && view.querySelector(".high-road") || storyChapter === "crossroads" && view.querySelector('[data-testid="campaign-handoff"]') || storyChapter === "post-high-road" && view.querySelector('[data-testid="post-high-road"]') || storyChapter === "wolfswood-rescue" && view.querySelector('[data-testid="wolfswood-rescue"]') || storyChapter === "post-wolfswood" && view.querySelector('[data-testid="post-wolfswood"]')) return;
  view.replaceChildren();
  if (storyChapter === "castle-black") {
    mountCastleBlack(view, () => safely(returnHome), () => safely(() => openStory("crossroads")), (clips, done) => {
      playResolvedClips(clips, () => {
        cancelPlayback();
        done();
      });
    });
    return;
  }
  if (storyChapter === "crossroads") { mountCrossroads(view, storage, () => safely(returnHome), () => safely(() => openStory("high-road"))); return; }
  if (storyChapter === "high-road") { mountHighRoad(view, storage, () => safely(returnHome), (clips, done) => {
      playResolvedClips(clips, () => { cancelPlayback(); done(); });
    }, () => safely(() => openStory("post-high-road")), () => hasCompletedHighRoad(storage)); return; }
  if(storyChapter==="post-high-road") { mountPostHighRoad(view, storage, () => safely(returnHome), () => safely(() => openStory("wolfswood-rescue")), () => hasCompletedHighRoad(storage)); return; }
  if(storyChapter==="wolfswood-rescue") { mountWolfswoodRescue(view, guardedWolfswoodStorage(storage), () => safely(returnHome), (clips,done) => {
    playResolvedClips(clips, () => { cancelPlayback(); done(); });
  }, () => safely(() => openStory("post-wolfswood")), () => hasCompletedWolfswood(storage)); return; }
  if(storyChapter==="post-wolfswood") { mountPostWolfswood(view,storage,()=>safely(returnHome),mountedPostWolfswoodAdmission(storage)); return; }
  const title = storyChapter === "wolves" ? "Wolves of Winterfell" : storyChapter === "secrets" ? `Winterfell Secrets${storyTowerArchive ? ` · archived ${storyTowerArchive === "legacy" ? "climb" : "grid"}` : ""}` : "Combat visual workshop";
  const panel = card(view, title); panel.classList.add("pov-prologue-card");
  paragraph(panel, storyChapter === "workshop" ? "Review existing character poses and combat framing. Workshop fixtures do not change story outcomes, tactical classes or campaign saves." : "Authored story chapter. Passage checkpoints save separately from Company Trials. Use the chapter controls to replay or continue the story.", "pov-muted");
  const navigation = document.createElement("nav"); navigation.className = "pov-story-toolbar"; panel.append(navigation);
  button(navigation, "Return to chapter menu", returnHome);
  button(navigation, "Go to trials", () => { leaveStory(); opening = false; });
  storyFrame = document.createElement("iframe"); storyFrame.id = "pov-story-frame";
  storyFrame.title = title;
  const page = storyChapter === "wolves" ? "wolves-of-winterfell.html" : storyChapter === "secrets" ? "winterfell-secrets.html" : "got-visual.html";
  if (storyTowerArchive) paragraph(panel, "Archived prototype. Its original controls and checkpoint are separate from the directed story chapter.", "pov-muted");
  storyFrame.src = `./${page}?integrated=1${storyTowerArchive ? `&tower=${storyTowerArchive}` : ""}`; storyFrame.setAttribute("allow", "autoplay"); panel.append(storyFrame);
}

function renderBattle() {
  const battle = previewBattle();
  const encounter = getEncounter(battle.encounterId);
  const status = card(view); status.classList.add("pov-battle-status");
  const phase = heading(status, `${battle.phase === "player" ? "Player" : "Enemy"} Phase · Turn ${battle.turn}/${encounter.maxTurns}`); phase.id = "pov-phase";
  paragraph(status, `${encounter.name} · Defeat enemies and secure ${coordinate(encounter.objective)} · Beacon ${battle.objectiveSecured ? "secured" : "not secured"} · ${battle.units.filter(unit => unit.team === "enemy" && unit.hp > 0).length} enemies remain`);
  if (isRelease && battle.combatModel !== "fe7") {
    const legacyLabel = paragraph(status, "Legacy campaign · guaranteed hits · original save preserved", "pov-legacy-mode"); legacyLabel.id = "pov-legacy-mode";
  }
  const layout = document.createElement("div"); layout.className = "pov-battle-layout"; view.append(layout);
  const map = renderBoard(layout, battle);
  const end = button(map, isRelease ? "End Turn" : "End player phase", () => confirm("End player phase?", "Remaining unit actions will be forfeited.", () => commitTransition(endPlayerPhaseWithEvents(state))), mode !== "idle" || battle.phase !== "player"); end.id = "pov-end-phase";
  renderCommands(layout, battle);
  if (!isRelease) {
    renderParty(view);
    const record = card(view, "Battle record"); renderBattleLog(record);
  }
  announcePhase();
}

function renderBattleLog(parent: HTMLElement) {
  const log = document.createElement("ol"); log.id = "pov-log";
  for (const entry of [...state.battle.log].reverse()) { const item = document.createElement("li"); item.textContent = entry; log.append(item); }
  parent.append(log);
}
function renderJournal() {
  const content = root.querySelector<HTMLElement>("#pov-journal-content")!;
  content.replaceChildren();
  if (canonicalMode && originalHost) {
    heading(content, `${originalHost.name} · Action history`, "h3");
    paragraph(content, "Original mechanics company. Story dialogue stays in each chapter's Journal.", "pov-muted");
    const log = document.createElement("ol"); log.id = "pov-log";
    for (const entry of [...originalHost.battle.log].reverse()) { const line = document.createElement("li"); line.textContent = entry; log.append(line); }
    content.append(log); return;
  }
  paragraph(content, "Company Trials · neutral training company. Named story characters and their conversations remain in each chapter's Journal.", "pov-muted");
  const legend = document.createElement("div"); legend.className = "pov-team-legend";
  legend.innerHTML = '<span class="team-player">Blue · Player</span><span class="team-enemy">Red · Enemy</span><span class="team-neutral">Green · Unplayable</span><span class="team-support">Yellow · Temporary support</span>';
  content.append(legend);
  paragraph(content, "These trials use player and enemy units only. Green and yellow do not add recruits or support mechanics.", "pov-muted");
  if (isRelease && state.screen === "battle") renderParty(content);
  heading(content, "Action history", "h3");
  // Legacy battle record remains inline, avoiding duplicate IDs.
  if (isRelease || state.screen !== "battle") renderBattleLog(content);
  else paragraph(content, state.battle.log.join("\n"));
}

function renderResults() {
  const encounter = getEncounter(state.battle.encounterId);
  const outcome = state.battle.outcome!; const result = card(view, outcome === "victory" ? "Victory" : "Defeat"); result.id = "pov-result";
  paragraph(result, outcome === "victory" ? "The training enemies are defeated and the beacon is secured. Real mission XP has been applied once." : "The training encounter ended in defeat. Pending rewards were not applied to the company.");
  paragraph(result, `${encounter.name} · Encounter ${encounterIndex(encounter.id) + 1} of ${encounters.length}.${isRelease ? "" : " The prologue's story outcomes and cast remain separate from these training rewards."}`, "pov-muted");
  renderParty(view);
  if (outcome === "victory") {
    const promotions = card(view, "Between-mission promotions"); promotions.id = "pov-promotions";
    paragraph(promotions, "A defined promotion replaces class bonuses once and preserves career XP in this provisional ruleset.");
    for (const id of playerIds) {
      const member = state.party[id];
      for (const path of availableAdvancements(member.progression, povProgression)) {
        const name = povProgression.classDefinitions.find(entry => entry.id === path.toClassId)!.name;
        button(promotions, `Promote ${member.name} to ${name}`, () => commit(promoteMember(state, id, path.toClassId)));
      }
    }
    const next = nextEncounterDefinition(encounter.id);
    if (next) {
      const onward = card(view, "Continue the campaign");
      paragraph(onward, `Next: ${next.name}. Earned XP and chosen promotions carry forward. HP and care supplies refill at the next checkpoint. You can promote the company above before continuing.`);
      const continueButton = button(onward, `Continue to ${next.name}`, () => { commit(advanceEncounter(state)); view.scrollTo({ top: 0, behavior: "instant" }); }); continueButton.id = "pov-next-encounter";
    } else {
      const complete = card(view, "Campaign complete"); complete.id = "pov-campaign-complete";
      paragraph(complete, isRelease ? "All three beacons are secured. You brought the company through its trials." : "You completed all three tactical encounters. You can revisit the tutorial or replay this encounter from its checkpoint.");
      if (isRelease) button(complete, "Return to main menu", returnHome);
    }
  }
  const replay = card(view, "Replay from the checkpoint");
  paragraph(replay, "Retry restores the company and reward ledger from before this encounter. Mission XP and promotions from this attempt are discarded, so replaying cannot duplicate rewards.");
  button(replay, outcome === "defeat" ? "Retry encounter" : "Replay from checkpoint", () => {
    if (outcome === "defeat") commit(retryEncounter(state));
    else confirm("Replay from checkpoint?", "Discard this mission's earned XP and promotions and restore the pre-mission company?", () => commit(retryEncounter(state)));
  });
}

function renderRecovery() {
  const panel = card(view, "Saved game needs recovery");
  paragraph(panel, "The saved data was not accepted and has not been changed. You can retry loading, keep playing without saving, or explicitly replace it.");
  button(panel, "Continue without saving", () => { recovery = false; if (isRelease) { home = false; resumeAvailable = true; } clearControl(); saveStatus = "Playing without saving; invalid saved data preserved."; });
  button(panel, "Replace invalid save", () => confirm("Replace invalid save?", "Start a new campaign and replace the preserved invalid local save?", prepareNewCampaign()));
}

function renderHome() {
  originalHost?.destroyView();
  const practice = card(view, "Promotion Practice"); practice.id = "pov-promotion-menu";
  paragraph(practice, "Two independent neutral fixtures: Wounded (18/23 HP) and Full HP (23/23 HP). Preview one fixed promotion with the original controller. Current HP stays unchanged; a Promotion Seal is consumed and the action ends without Canto.");
  paragraph(practice, "Authored map, class balance, growth and CON/MOV bases; prototype RNG. No named GoT cast assignment. This separate save never imports Company Trials or historical progress, and no progress carries between the two practice cases.", "pov-muted");
  if (promotionHost?.hasResume) {
    paragraph(practice, `Current case: ${promotionHost.name}.`);
    button(practice, "Continue promotion practice", () => openPromotion()).id = "pov-continue-promotion";
  }
  if (promotionHost?.loadError) {
    paragraph(practice, promotionHost.loadError, "pov-muted");
    button(practice, "Recover promotion save", () => { openPromotion(); promotionHost.load(); }).id = "pov-recover-promotion";
  }
  button(practice, "Start Wounded practice", () => newPromotion("wounded")).id = "pov-start-promotion-wounded";
  button(practice, "Start Full HP practice", () => newPromotion("full")).id = "pov-start-promotion-full";
  const progression = card(view, "Company Trials · progression edition"); progression.id = "pov-progression-menu";
  paragraph(progression, "Three connected neutral trials using the original battle controller. Earn levels, EXP and weapon experience; carry stats, equipment and remaining uses to the next map.");
  paragraph(progression, "Authored campaign growth/class balance and prototype RNG, not ROM character data or approved GoT cast. Promotions are not enabled. This edition has its own save; fixed-v1, legacy and tutorial saves stay untouched.", "pov-muted");
  if (progressionHost?.hasResume) {
    paragraph(progression, `${progressionHost.name} · Trial ${progressionHost.stage + 1} of 3.`);
    const next = button(progression, "Continue progression campaign", () => openProgression()); next.id = "pov-continue-progression";
  }
  if (progressionHost?.loadError) {
    paragraph(progression, progressionHost.loadError, "pov-muted");
    button(progression, "Recover progression save", () => { openProgression(); progressionHost.load(); });
  }
  const newProgressionButton = button(progression, "Start progression campaign", newProgression); newProgressionButton.id = "pov-start-progression";
  const panel = card(view, "Company Trials · fixed-v1 edition"); panel.id = "pov-home-screen";
  paragraph(panel, "Preserved original fixed-content edition. Command the original company through three tactical trials, separate from authored story and tutorial progress.");
  if (fixedOriginalHost?.hasResume || (canonicalMode && originalHost === fixedOriginalHost && resumeAvailable)) {
    paragraph(panel, `Original mechanics · ${fixedOriginalHost!.name} · Trial ${fixedOriginalHost!.stage + 1} of 3.`);
    const next = button(panel, "Continue", () => {
      originalHost?.leave(); originalHost = fixedOriginalHost; originalHost?.setReducedMotion(reducedMotion);
      canonicalMode = true; home = false; clearControl();
      originalHost!.announceStatus();
      opening = false;
    }); next.id = "pov-continue";
  }
  if (fixedOriginalHost?.loadError) {
    paragraph(panel, `The fixed-v1 save could not be read: ${fixedOriginalHost.loadError} Its bytes are preserved.`, "pov-muted");
    button(panel, "Recover original save", () => { originalHost?.leave(); originalHost = fixedOriginalHost; originalHost.setReducedMotion(reducedMotion); canonicalMode = true; home = false; opening = false; originalHost.load(); });
  }
  const start = button(panel, "Start new game", () => {
    if (fixedOriginalHost?.hasResume || fixedOriginalHost?.loadError || resumeAvailable) confirm("Start a new campaign?", "Replace the fixed-v1 Company Trials campaign? Story, tutorial and other edition saves remain unchanged.", prepareNewCampaign());
    else newCampaign();
  }); start.id = "pov-start-campaign";
  paragraph(panel, "Movement, equipment, forecasts, items, staff healing, Trade, Rescue, Drop, Canto, turns and enemy actions use the original controller. This preserved edition restores the company and supplies for each map and does not award progression.", "pov-muted");
  const legacy = loadSave(storage, POV_RELEASE_SAVE_KEY);
  const intermediate = loadSave(storage, POV_FE7_SAVE_KEY);
  for (const [result, key, label, id] of [
    [legacy, POV_RELEASE_SAVE_KEY, "Continue legacy campaign", "pov-continue-legacy"],
    [intermediate, POV_FE7_SAVE_KEY, "Continue earlier combat build", "pov-continue-combat-build"]
  ] as const) {
    if (result.status === "valid") {
      paragraph(panel, key === POV_RELEASE_SAVE_KEY ? "Older guaranteed-hit campaign preserved separately." : "Earlier combat-only edition preserved separately; it still uses the old movement and progression experiment.", "pov-muted");
      const resume = button(panel, label, () => {
        const saved = loadSave(storage, key);
        if (saved.status !== "valid") throw new Error("The older save could not be loaded; its data has not been changed.");
        originalHost?.leave(); canonicalMode = false;
        leaveStory(); clearAI(); cancelPlayback(); clearControl(); state = saved.state; saveKey = key; resumeAvailable = true;
        home = false; opening = false; recovery = false; autosaveBlocked = false; saveError = "";
        saveStatus = key === POV_RELEASE_SAVE_KEY ? "Legacy guaranteed-hit campaign loaded. New game uses original mechanics in a separate save." : "Earlier combat-only build loaded. New game uses the full original controller.";
      }); resume.id = id;
    } else if (result.status === "invalid") paragraph(panel, "An unreadable older-edition save is preserved; starting a new game will not replace it.", "pov-muted");
  }
  paragraph(panel, "Progress saves automatically in this browser. Preview the attack before committing; cancel spends nothing. Saves remain tied to this browser profile and address.", "pov-muted");
  const chapters = card(view, "Story chapters & character art"); chapters.id = "pov-story-menu-panel";
  paragraph(chapters, "Follow The Others Return → Wolves of Winterfell → Winterfell Secrets → Castle Black yard practice → Crossroads Inn → High Road briefing. Company Trials are separate. The authored cast and story outcomes stay separate from the neutral tactical training company.");
  const archivedGrid = checkpointPresent(ARCHIVED_TOWER_KEYS.canonical);
  const archivedClimb = checkpointPresent(ARCHIVED_TOWER_KEYS.legacy);
  const directedSave = checkpointPresent(SECRETS_DIRECTED_SAVE_KEY);
  const handoff = campaignHandoff.load(storage);
  if (handoff.status !== "missing") button(chapters, "Continue campaign", () => openStory(continuingCampaignStage(storage)));
  if (lastStoryChapter && (lastStoryChapter !== "secrets" || directedSave || towerArchiveEntry))
    button(chapters, "Continue story chapter", () => openStory(lastStoryChapter!));
  button(chapters, "The Others Return · cutscene", () => { leaveStory(); home = false; opening = true; archivedPrologue = false; prologueFrame = undefined; });
  if (checkpointPresent(RELEASE_TUTORIAL_SAVE_KEY) || entryUrl.searchParams.get("archive") === "prologue") button(chapters, "Resume archived White Walker tutorial", () => { leaveStory(); home = false; opening = true; archivedPrologue = true; prologueFrame = undefined; });
  button(chapters, "Wolves of Winterfell", () => openStory("wolves"));
  button(chapters, "Winterfell Secrets", () => openStory("secrets"));
  const castleSaved = checkpointPresent(CASTLE_BLACK_KEY);
  const winterfell = loadStorySave(storage, "secrets-directed");
  if (castleSaved || winterfell.status === "valid" && winterfell.checkpoint.passageIndex === STORY_PASSAGE_COUNTS["secrets-directed"])
    button(chapters, castleSaved ? "Resume Castle Black tutorial" : "Castle Black · tutorial", () => openStory("castle-black"));
  if (archivedGrid || archivedClimb) paragraph(chapters, "Winterfell Secrets is now a cutscene chapter. Earlier tower checkpoints stay with their original versions; nothing is copied or replaced.", "pov-muted");
  if (archivedGrid) button(chapters, "Resume archived tower grid", () => openStory("secrets", "canonical"));
  if (archivedClimb) button(chapters, "Resume archived tower climb", () => openStory("secrets", "legacy"));
  button(chapters, "Combat visual workshop", () => openStory("workshop"));
  paragraph(chapters, "Each story chapter resumes its own saved passage. New game resets only the tactical campaign; chapter replay/reset controls are inside each chapter. Saves stay in this browser and address.", "pov-muted");
}

function render() {
  closeCompactMenu();cancelWalk();
  const playing = combatPlayer.isPlaying();
  document.body.dataset.povPlayback = playing ? "playing" : "idle";
  document.body.dataset.povEdition = canonicalMode ? originalHost?.editionId ?? "fixed-v1" : "legacy";
  document.body.dataset.povCombatModel = canonicalMode ? "original" : state.battle.combatModel ?? "legacy";
  root.querySelector("#pov-status")!.textContent = saveStatus;
  root.querySelector("#pov-save-error")!.textContent = saveError;
  root.querySelector("#pov-error")!.textContent = errorText;
  const progress = root.querySelector<HTMLElement>("#pov-campaign-progress")!;
  progress.replaceChildren();
  const current = encounterIndex(state.battle.encounterId);
  encounters.forEach((encounter, index) => {
    const item = document.createElement("span"); item.textContent = `${index + 1}. ${encounter.name}`;
    if (index === current) item.setAttribute("aria-current", "step");
    if (index < current) item.classList.add("pov-stage-complete");
    progress.append(item);
  });
  progress.dataset.encounterId = state.battle.encounterId;
  progress.dataset.stage = String(current + 1);
  progress.hidden = home || opening || !!storyChapter || recovery || (isRelease && state.screen === "battle");
  if (isRelease) {
    (root.querySelector(".pov-toolbar") as HTMLElement).hidden = home;
    const practiceActive = canonicalMode && originalHost === promotionHost && !home && !opening && !storyChapter;
    root.querySelector<HTMLElement>(".pov-header > p:not(.pov-eyebrow)")!.textContent = practiceActive ? promotionHost!.name : "Company Trials · three encounters, one company";
    (root.querySelector(".pov-content-note") as HTMLElement).hidden = home || practiceActive;
    root.querySelector<HTMLElement>(".pov-save-status")!.hidden = home && !saveError;
    (root.querySelector("#pov-home") as HTMLButtonElement).disabled = recovery;
  }
  (root.querySelector("#pov-journal") as HTMLButtonElement).disabled = home || opening || !!storyChapter || recovery;
  (root.querySelector("#pov-save") as HTMLButtonElement).disabled = recovery || opening || !!storyChapter;
  (root.querySelector("#pov-prologue") as HTMLButtonElement).disabled = recovery;
  root.querySelector("#pov-prologue")!.textContent = opening ? (isRelease ? "Go to trials" : state.screen === "briefing" ? "Open mechanics encounter" : "Return to encounter") : "View prologue";
  if (canonicalMode && originalHost && !home && !opening && !storyChapter) {
    if (playing) { view.inert = true; document.body.dataset.povPlayback = "playing"; return; }
    clearAI(); cancelPlayback();
    progress.hidden = true;
    view.inert = false; view.classList.remove("pov-playback-locked");
    document.body.dataset.povScreen = originalHost.screen;
    document.body.dataset.povPlayback = "idle";
    document.body.dataset.povMode = originalHost.controller.mode;
    (root.querySelector("#pov-journal") as HTMLButtonElement).disabled = originalHost.screen === "recovery";
    (root.querySelector("#pov-save") as HTMLButtonElement).disabled = originalHost.screen === "recovery";
    root.querySelector("#pov-journal-content")!.replaceChildren(); originalHost.render(view); return;
  }
  originalHost?.destroyView();
  if (playing) {
    view.inert = true; view.classList.add("pov-playback-locked");
    if (storyChapter !== "castle-black" && storyChapter !== "high-road" && storyChapter !== "wolfswood-rescue") view.querySelectorAll<HTMLButtonElement>("button").forEach(control => { control.disabled = true; });
    document.body.dataset.povMode = "playback";
    return;
  }
  view.inert = false; view.classList.remove("pov-playback-locked");
  if (home || (!opening && !storyChapter) || recovery) { view.replaceChildren(); prologueFrame = undefined; storyFrame = undefined; }
  if (storyChapter && prologueFrame?.isConnected) { view.replaceChildren(); prologueFrame = undefined; }
  document.body.dataset.povMode = mode;
  document.body.dataset.povScreen = recovery ? "recovery" : home ? "home" : storyChapter ? storyChapter : opening ? "prologue" : state.screen;
  if (state.screen !== "battle" || home || opening || storyChapter || recovery) {
    phaseAnimation?.cancel(); root.querySelector<HTMLElement>("#pov-turn-banner")!.hidden = true; lastPhaseKey = "";
  }
  if (isRelease && !home && !opening && !storyChapter && !recovery) renderJournal();
  else root.querySelector("#pov-journal-content")!.replaceChildren();
  if (recovery) renderRecovery();
  else if (home) renderHome();
  else if (storyChapter) renderStory();
  else if (opening) renderPrologue();
  else if (state.screen === "briefing") renderBriefing();
  else if (state.screen === "battle") renderBattle();
  else renderResults();
  if (!recovery && !home && !opening && !storyChapter && state.screen === "battle" && state.battle.phase === "enemy" && !aiTimer) {
    aiTimer = setTimeout(() => { aiTimer = undefined; safely(() => commitTransition(runEnemyTurnWithEvents(state))); }, 500);
  }
}

if (isRelease && entryUrl.searchParams.get("story") === "wolves") openStory("wolves");
else if (isRelease && entryUrl.searchParams.get("story") === "castle-black") openStory("castle-black");
render();

window.addEventListener("pagehide", event => { originalHost?.leave(); clearAI(); cancelPlayback(); if (!event.persisted) combatPlayer.destroy(); });
window.addEventListener("pageshow", event => { if (event.persisted) render(); });


