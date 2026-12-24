import { createCheckpointGuard, STALE_CHECKPOINT, UNREADABLE_CHECKPOINT } from "../got-story/checkpointGuard";
import { mountEncounterVisualLab } from "./encounterVisualLab";
import { installStoryTap } from "../got-story/storyTap";
import { DIRECTED_PROLOGUE_CONTENT, DIRECTED_PROLOGUE_KEY, directedPrologueCheckpoint } from "./directed";
import { PrologueModel } from "./model";
import { createPrologueGame } from "./scene";
import { PrologueAudio } from "./audio";
import { ART, PIXELFX_LICENSE_URL, PIXELFX_NOTICE_URL } from "./assets";
import { loadTutorialSave, saveTutorialGame, RELEASE_TUTORIAL_SAVE_KEY, TUTORIAL_SAVE_KEY, type TutorialLoadResult, type TutorialSaveResult } from "./tutorialPersistence";
import { applyTutorialAction, createTutorialState, lessonForPassage, TUTORIAL_CONTENT_ID, type TutorialAction } from "./tutorial";
import { createTutorialUI } from "./tutorialUI";
import type { Stage } from "./story";
import "./styles.css";

const app = document.querySelector<HTMLDivElement>("#app")!;
const entry = new URLSearchParams(location.search);
const integrated = entry.get("integrated") === "1" && window.parent !== window;
const releaseCampaign = entry.get("campaign") === "release" || document.querySelector<HTMLMetaElement>('meta[name="got-campaign"]')?.content === "release";
// This entry is intentionally unreachable from built or embedded play.
const visualLab = import.meta.env.DEV && window.parent === window && !releaseCampaign && entry.get("visual-lab") === "1";
const directed = releaseCampaign && entry.get("archive") !== "1";
const contentId = directed ? DIRECTED_PROLOGUE_CONTENT : TUTORIAL_CONTENT_ID;
const tutorialSaveKey = releaseCampaign ? RELEASE_TUTORIAL_SAVE_KEY : TUTORIAL_SAVE_KEY;
const tacticalEntry = directed ? "./got-game.html?story=wolves" : releaseCampaign ? "./got-game.html?encounter=1" : "./got-pov.html?encounter=1";
app.innerHTML = `
  <a class="skip-link" href="#story-controls">Skip to story controls</a>
  <div class="prologue-shell">
    <header class="masthead">
      <a class="wordmark" href="#" aria-label="The Others Return, prologue" id="brand"><span class="mark" aria-hidden="true">✦</span><span>THE OTHERS RETURN<small>A GAME OF THRONES · PROLOGUE</small></span></a>
      <nav class="top-controls" aria-label="Story controls"><button type="button" id="sound-toggle" aria-pressed="false">Sound off</button><button type="button" id="journal-open">Journal</button><button type="button" id="pause-open" aria-label="Pause and open menu"><span aria-hidden="true">Ⅱ</span> <span>Menu</span></button></nav>
    </header>
    <section class="checkpoint-strip" aria-label="Prologue checkpoint"><p id="prologue-save-status" role="status">Progress is saved at passage boundaries.</p></section>
    <section class="checkpoint-recovery" id="checkpoint-recovery" aria-labelledby="checkpoint-heading" hidden><h2 id="checkpoint-heading">Your saved opening needs attention.</h2><p id="checkpoint-message"></p><div class="checkpoint-actions"><button type="button" class="primary" id="checkpoint-retry">Retry saved checkpoint</button><button type="button" class="quiet" id="checkpoint-unsaved">Continue without saving</button><button type="button" class="quiet" id="checkpoint-replace">Replace saved prologue</button></div></section>
    <main class="story-layout">
      <div class="scene-column">
        <div class="scene-heading"><span id="chapter-label">PROLOGUE</span><span class="location"><span aria-hidden="true">◇</span> BEYOND THE WALL</span></div>
        <section class="playfield" aria-label="The haunted forest">
          <div id="prologue-canvas" aria-label="The haunted forest. Characters move with the story; tap to continue dialogue${directed ? "" : " or select a highlighted character"}."></div>
          <div class="scene-vignette" aria-hidden="true"></div>
          <div class="scene-caption" id="scene-caption" aria-hidden="true">THE HAUNTED FOREST</div>
          <div id="tutorial-map-controls" aria-label="Tutorial map controls"></div>
          <section class="title-overlay" id="title-overlay" aria-labelledby="title-heading">
            <p class="eyebrow">THE NIGHT'S WATCH</p><div class="title-rule" aria-hidden="true"></div>
            <h1 id="title-heading">The Others<br><em>Return</em></h1>
            <p class="title-intro">Three brothers ride beyond the Wall.<br>In the dark, something waits.</p>
            <button class="primary begin" id="begin" type="button" disabled>Enter the forest <span aria-hidden="true">→</span></button>
            <p class="asset-state" id="asset-state" role="status">Preparing the forest…</p>
            <p class="title-footnote">${directed ? "Watch the ranging unfold" : "Learn movement, attacks, turns and escape by playing"}</p>
          </section>
          <section class="ending-overlay" id="ending-overlay" aria-labelledby="ending-heading" hidden>
            <p class="eyebrow">PROLOGUE COMPLETE</p><div class="title-rule" aria-hidden="true"></div>
            <h2 id="ending-heading">The cold<br><em>is coming.</em></h2>
            <p>Waymar and Will do not return.<br>Gared flees south, carrying a terror he cannot name.</p>
            <div class="fates"><span>WAYMAR<small>Fallen</small></span><span>WILL<small>Lost</small></span><span>GARED<small>Escaped</small></span></div>
            <div class="ending-actions"><button class="primary" id="replay" type="button">Play again <span aria-hidden="true">↻</span></button><button class="quiet" id="ending-journal" type="button">Read the journal</button>${integrated ? `<button type="button" class="quiet" id="continue-tactical">${directed ? "Continue to Wolves of Winterfell" : "Continue to tactical encounter"} <span aria-hidden="true">→</span></button>` : `<a class="quiet" id="continue-tactical" href="${tacticalEntry}">${directed ? "Continue to Wolves of Winterfell" : "Continue to tactical encounter"} <span aria-hidden="true">→</span></a>`}</div>
          </section>
          <div class="resource-error" id="resource-error" role="alert" hidden><p>The forest could not be opened.</p><span id="resource-message"></span><button type="button" class="primary" id="retry">Reload scene</button></div>
        </section>
        <p id="tutorial-phase" class="tutorial-phase" role="status" hidden></p>
        <section id="tutorial-panel" class="tutorial-panel" aria-label="Current tutorial lesson" hidden></section>
        <p id="tutorial-error" role="alert"></p>
        <section class="dialogue-ribbon" id="story-controls" aria-label="Current dialogue" tabindex="-1">
          <div class="speaker-block"><span class="dialogue-portrait" id="dialogue-portrait" role="img" hidden></span><span class="eyebrow" id="dialogue-kind">YOUR STORY</span><h2 id="speaker-name">Beyond the Wall</h2><span class="speaker-line" aria-hidden="true"></span></div>
          <div class="dialogue-copy"><p class="dialogue-text" id="dialogue-text" aria-live="polite" aria-atomic="true">A patrol of the Night's Watch ventures into the haunted forest.</p><p id="dialogue-narration" class="dialogue-narration" hidden></p></div>
          <div class="story-navigation" id="story-navigation" role="group" aria-label="Story navigation" hidden>
            <button type="button" class="advance-button" id="advance">Next <span aria-hidden="true">→</span><small>TAP ANYWHERE</small></button>
          </div>
        </section>
      </div>
      <aside class="story-rail" aria-label="Current chapter">
        <div class="rail-top"><p class="eyebrow">THE RANGING</p><p class="act-count" id="act-count">I <span>/ V</span></p></div>
        <div class="chapter-track" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="chapter-copy"><p class="eyebrow">IN THIS CHAPTER</p><h2 id="scene-title">Beyond the Wall</h2><p class="actor-label" id="actor-label">A story of the Night's Watch</p></div>
        <div class="rail-bottom"><p id="control-hint">Enter the forest to begin.</p><p class="passage-count" id="passage-count" aria-label="Story progress" hidden></p><button type="button" class="text-control" id="help-open">Story controls <span aria-hidden="true">↗</span></button></div>
      </aside>
    </main>
    <footer class="page-footer"><span>THE NIGHT IS DARK. THE WOODS ARE LISTENING.</span><button class="text-control" id="credits-open" type="button">About this adaptation</button></footer>
    <p class="sr-only" id="ui-announcement" role="status" aria-live="polite"></p>
  </div>
  <dialog id="menu-dialog" aria-labelledby="menu-title">
    <div class="menu-heading"><div><p class="eyebrow">THE OTHERS RETURN</p><h2 id="menu-title">The watch can wait.</h2></div><button type="button" class="close-menu" id="menu-close" aria-label="Close menu and resume">×</button></div>
    <nav class="menu-tabs" aria-label="Menu sections"><button type="button" data-panel="pause">Pause</button><button type="button" data-panel="help">Controls</button><button type="button" data-panel="journal">Journal</button><button type="button" data-panel="credits">About</button></nav>
    <div id="panel-pause" class="menu-panel"><p>Your place in the forest is kept.</p><button class="primary" type="button" id="resume">Return to the story <span aria-hidden="true">→</span></button><label class="motion-setting"><input type="checkbox" id="reduced-motion"> Reduce motion and flashes</label><button class="text-control restart-control" type="button" id="restart">Restart from the beginning</button></div>
    <div id="panel-help" class="menu-panel" hidden><h3>Learn through the ranging.</h3><p>Read the story and follow its four guided lessons. Select the highlighted character, tap a blue square to move or a red enemy to attack. Back returns an uncommitted move to the starting square. Next becomes available after the required action finishes.</p><dl class="control-list"><div><dt>Select / target</dt><dd>Click, tap or use the lesson buttons</dd></div><div><dt>Next passage</dt><dd>Right arrow, Enter or Space</dd></div><div><dt>Earlier dialogue</dt><dd>Read the Journal; dialogue only moves forward</dd></div><div><dt>Pause / resume</dt><dd>Escape</dd></div></dl><p>Wait commits movement and ends a unit's action. Confirm attack spends Waymar's action; End Turn lets the enemy respond. Escape commits Gared's move and the exit objective.</p><p class="small-note">The prologue's story outcomes are fixed. The opening clash teaches forecasting and commitment; ordinary combat numbers, care and progression continue in the tactical encounter. Sound is optional, with reduced motion in the menu.</p></div>
    <div id="panel-journal" class="menu-panel" hidden><h3>A record of the ranging.</h3><p id="journal-empty">Your account begins when you enter the forest.</p><ol id="journal-lines" class="journal-lines"></ol></div>
    <div id="panel-credits" class="menu-panel" hidden><h3>A story beyond the Wall.</h3><p>An original directed adaptation of the opening prologue of <em>A Game of Thrones</em> by George R. R. Martin. Dialogue is newly written for this scene.</p><p>The story follows the book's encounter and outcomes. Gared's on-screen flight south is an adaptation; the White Walker's appearance follows the selected television-inspired art direction.</p><p>Forest scenery is adapted from <a href="https://free-game-assets.itch.io/free-winter-nature-pixel-game-backgrounds" target="_blank" rel="noreferrer">CraftPix Free Winter Nature Pixel Game Backgrounds</a>, acquired from its official distribution page. Characters and scenery use the project's simplified pixel artwork.</p><p>Encounter effects are exported from <a href="https://github.com/patch-gg/pixelfx" target="_blank" rel="noreferrer">PixelFX by Patch / Hugo Duprez</a>. <a href="${PIXELFX_LICENSE_URL}" target="_blank" rel="noreferrer">MIT license</a> · <a href="${PIXELFX_NOTICE_URL}" target="_blank" rel="noreferrer">Notices</a>.</p><p class="small-note">Ambient wind and story tones are synthesized locally. No external audio recording is used.</p></div>
  </dialog>
  <dialog id="checkpoint-confirm" aria-labelledby="checkpoint-confirm-title"><h2 id="checkpoint-confirm-title">Replace the saved tutorial?</h2><p>This replaces the tutorial's checkpoint with your current committed place. Tactical progress and older story-only saves stay untouched. The existing tutorial checkpoint cannot be recovered afterward.</p><div class="checkpoint-actions"><button type="button" class="quiet" id="checkpoint-confirm-cancel">Cancel</button><button type="button" class="primary" id="checkpoint-confirm-replace">Replace checkpoint</button></div></dialog>
  <dialog id="tutorial-turn-dialog" aria-labelledby="tutorial-turn-title"><h2 id="tutorial-turn-title">End Turn?</h2><p>Waymar's attack is committed. Confirm to let the enemy respond; Cancel keeps the player phase open.</p><div class="checkpoint-actions"><button type="button" class="quiet" id="tutorial-turn-cancel">Cancel</button><button type="button" class="primary" id="tutorial-turn-confirm">End Turn</button></div></dialog>`;

// The scene is the viewport. HUDs are children of it, never document rows.
const field = document.querySelector(".playfield")!;
for (const selector of [".masthead", ".scene-heading", "#tutorial-phase", "#tutorial-panel", "#tutorial-error", "#story-controls", ".checkpoint-recovery"])
  field.append(document.querySelector(selector)!);
const transition = document.createElement("div");
transition.id = "turn-transition"; transition.className = "turn-transition"; transition.setAttribute("role", "status"); transition.hidden = true; field.append(transition);
const legend = document.createElement("div"); legend.className = "unit-legend"; legend.setAttribute("aria-label", "Unit categories");
legend.innerHTML = '<span data-faction="player">Blue · Player</span><span data-faction="enemy">Red · Enemy</span><span data-faction="ally">Green · Ally</span><span data-faction="support">Yellow · Support</span>';
if (!directed) field.append(legend);
if (directed) {
  document.querySelector("#panel-help")!.innerHTML = "<h3>Watch the ranging.</h3><p>This is a cutscene. Tap the scene or choose Next to continue. Use the Journal for earlier dialogue and Escape for the menu.</p>";
  document.querySelector("#checkpoint-confirm-title")!.textContent = "Replace the saved cutscene?";
  document.querySelector("#checkpoint-confirm p")!.textContent = "Only the directed prologue checkpoint will change. Archived tutorials and tactical saves stay untouched.";
}

const model = new PrologueModel();
let tutorial = createTutorialState();
let tutorialError = "";
let tutorialPassage = model.index;
const audio = new PrologueAudio();
let game: ReturnType<typeof createPrologueGame> | null = null;
let ready = false;
let disposed = false;
let audioEnabled = false;
let lastDialogue = "";
let lastJournal = "";
let restoreFocus: (() => void) | null = null;
let audioBusy = false;
let checkpointMode: "enabled" | "unsaved" | "blocked" = visualLab ? "unsaved" : "enabled";
let recoveryKind: "invalid" | "unavailable" | "legacy" | null = null;
let checkpointMessage = "Progress is saved at passage boundaries.";
let recoveryMessage = "";
let checkpointSaveFailed = false;
let observedCheckpoint = checkpointSignature();
let completionSent = false;
let lastPhase = "";
let phaseTimer = 0;
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const menu = $<HTMLDialogElement>("#menu-dialog");
const replacement = $<HTMLDialogElement>("#checkpoint-confirm");
const turnDialog = $<HTMLDialogElement>("#tutorial-turn-dialog");
const reducedMotion = $<HTMLInputElement>("#reduced-motion");
if (visualLab) reducedMotion.checked = true;
else try { reducedMotion.checked = localStorage.getItem("others-return-reduced-motion") === "true" || (localStorage.getItem("others-return-reduced-motion") === null && matchMedia("(prefers-reduced-motion: reduce)").matches); }
catch { reducedMotion.checked = matchMedia("(prefers-reduced-motion: reduce)").matches; }

const tutorialUI = createTutorialUI({
  panel: $("#tutorial-panel"), map: $("#tutorial-map-controls"), getState: () => tutorial,
  getIndex: () => model.index, getGame: () => game,
  isPaused: () => !ready || model.state.paused || checkpointMode === "blocked",
  onAction: tutorialAction, onEndTurn: () => showDialog(turnDialog)
});

function checkpointSignature(): string { return JSON.stringify([model.index, tutorial.progress]); }
const checkpointGuard = createCheckpointGuard({
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: key => window.localStorage.removeItem(key)
}, directed ? DIRECTED_PROLOGUE_KEY : tutorialSaveKey);
let staleCheckpoint = false;
function reportCheckpointConflict(): void {
  staleCheckpoint = true;
  model.setPaused(true);
  checkpointSaveFailed = false;
  checkpointMessage = STALE_CHECKPOINT;
}
function readCheckpoint(): TutorialLoadResult | ReturnType<typeof directedPrologueCheckpoint.load> {
  if (directed) return checkpointGuard.load(directedPrologueCheckpoint.load);
  try { return checkpointGuard.load(observed => loadTutorialSave(observed, tutorialSaveKey)); }
  catch { return { status: "unavailable", message: "Browser storage is unavailable; the prologue checkpoint could not be read." }; }
}

function writeCheckpoint(replaceInvalid = false): TutorialSaveResult {
  try { return checkpointGuard.write(observed => directed ? directedPrologueCheckpoint.save(observed, model.index, replaceInvalid) : saveTutorialGame(observed, model.index, tutorial.progress, { replaceInvalid, key: tutorialSaveKey })); }
  catch { return { ok: false, message: "Browser storage is unavailable; this passage was not saved." }; }
}

function requireRecovery(result: Extract<TutorialLoadResult, { status: "invalid" | "unavailable" | "legacy" }>): void {
  checkpointMode = "blocked";
  recoveryKind = result.status;
  recoveryMessage = result.message;
  checkpointMessage = result.status === "legacy" ? "Your older story save is preserved. Start the new tutorial to learn its actions." : result.status === "invalid" ? "The existing tutorial checkpoint was kept. Choose how to continue." : "Checkpoints are unavailable. Choose how to continue.";
  checkpointSaveFailed = false;
  model.setPaused(true);
}

function saveCheckpoint(replaceInvalid = false): void {
  if (visualLab || staleCheckpoint) return;
  if (checkpointMode !== "enabled" && !replaceInvalid) return;
  const result = writeCheckpoint(replaceInvalid);
  if (result.ok) {
    const wasBlocked = checkpointMode === "blocked";
    checkpointMode = "enabled";
    recoveryKind = null;
    checkpointSaveFailed = false;
    checkpointMessage = directed ? "Cutscene passage saved." : model.state.stage === "ending" ? "Completed tutorial checkpoint saved." : model.index < 0 ? "Opening title checkpoint saved." : `Passage ${model.index + 1} and committed tutorial progress saved.`;
    if (wasBlocked) model.setPaused(menu.open);
  } else {
    if (result.message === STALE_CHECKPOINT) { reportCheckpointConflict(); return; }
    checkpointSaveFailed = !replaceInvalid && checkpointMode === "enabled";
    checkpointMessage = `Checkpoint not saved. ${result.message}`;
    if (replaceInvalid) recoveryMessage = `${result.message} Confirm replacement again before saving over the existing checkpoint.`;
  }
}

function recoverCheckpoint(): void {
  if (visualLab) return;
  const result = readCheckpoint();
  if (result.status === "invalid" || result.status === "unavailable" || result.status === "legacy") requireRecovery(result);
  else {
    checkpointMode = "enabled";
    recoveryKind = null;
    checkpointSaveFailed = false;
    if (result.status === "valid") {
      model.restore(result.checkpoint.passageIndex);
      if ("tutorialProgress" in result.checkpoint) tutorial = createTutorialState(result.checkpoint.tutorialProgress);
      observedCheckpoint = checkpointSignature();
      model.setPaused(menu.open);
      checkpointMessage = directed ? "Cutscene passage restored." : model.state.stage === "ending" ? "Completed tutorial checkpoint restored." : "Checkpoint restored. Committed actions are retained; previews are discarded and the current action replays.";
      lastJournal = "";
      game?.reset();
    } else checkpointMessage = directed ? "Cutscene passages save automatically." : "No tutorial checkpoint is stored yet. Passages and committed actions save automatically.";
    model.setPaused(menu.open);
  }
  observedCheckpoint = checkpointSignature();
}

function syncCheckpoint(): void {
  if (observedCheckpoint === checkpointSignature()) return;
  observedCheckpoint = checkpointSignature();
  if (checkpointMode === "enabled") saveCheckpoint();
}

function renderCheckpoint(): void {
  $("#prologue-save-status").textContent = checkpointMessage;
  $("#checkpoint-recovery").hidden = recoveryKind === null && !staleCheckpoint && !checkpointSaveFailed;
  $("#checkpoint-heading").textContent = staleCheckpoint ? "A different checkpoint is stored." : checkpointSaveFailed ? "Current progress has not been saved." : "Your saved opening needs attention.";
  $("#checkpoint-message").textContent = staleCheckpoint ? STALE_CHECKPOINT : checkpointSaveFailed ? checkpointMessage : recoveryMessage;
  $("#checkpoint-retry").textContent = staleCheckpoint ? "Reload saved progress" : checkpointSaveFailed ? "Retry saving" : "Retry saved checkpoint";
  $("#checkpoint-unsaved").hidden = staleCheckpoint || checkpointSaveFailed;
  $("#checkpoint-replace").hidden = staleCheckpoint || (recoveryKind !== "invalid" && recoveryKind !== "legacy");
  $("#checkpoint-replace").textContent = recoveryKind === "legacy" ? "Start tutorial" : "Replace saved prologue";
}

function chapterNumber(stage: Stage): number {
  if (["title", "warning", "approach"].includes(stage)) return 1;
  if (["discovery", "search", "climb"].includes(stage)) return 2;
  if (["watch", "challenge", "duel", "shatter", "fallen"].includes(stage)) return 3;
  if (["descent", "risen", "killed"].includes(stage)) return 4;
  return 5;
}

function render(): void {
  if (disposed) return;
  if (tutorialPassage !== model.index) { tutorial = createTutorialState(tutorial.progress); tutorialPassage = model.index; tutorialError = ""; }
  syncCheckpoint();
  const { stage, actor, paused } = model.state;
  const title = stage === "title";
  const ending = stage === "ending";
  document.body.dataset.stage = stage;
  $("#title-overlay").hidden = !title;
  $("#ending-overlay").hidden = !ending;
  $("#scene-caption").hidden = title || ending;
  $("#scene-caption").textContent = model.beat.title;
  $("#chapter-label").textContent = model.beat.chapter;
  $("#scene-title").textContent = model.beat.title;
  $("#actor-label").textContent = title ? "A story of the Night's Watch" : ending ? "The ranging is over" : `Following ${actor === "will" ? "Will" : "Gared"}`;
  const chapter = chapterNumber(stage);
  $("#act-count").innerHTML = `${["I", "II", "III", "IV", "V"][chapter - 1]} <span>/ V</span>`;
  document.querySelectorAll(".chapter-track i").forEach((pip, index) => pip.classList.toggle("reached", index < chapter));
  const line = model.line;
  const lineKey = `${stage}|${line?.speaker}|${line?.text}`;
  if (lastDialogue !== lineKey) {
    lastDialogue = lineKey;
    const narration = !line || line.kind === "narration";
    $("#story-controls").dataset.dialogueKind = narration ? "narration" : "speech";
    $("#dialogue-kind").textContent = narration ? "NARRATION" : "SPEAKING";
    const portraits: Record<string, string> = { Will: ART.will, "Waymar Royce": ART.waymar, Gared: ART.gared };
    const portrait = $("#dialogue-portrait"), source = line && portraits[line.speaker];
    portrait.hidden = narration || !source;
    portrait.style.backgroundImage = source && !narration ? `url("${source}")` : "none";
    portrait.setAttribute("aria-label", source && line ? `${line.speaker}, sprite portrait` : "Portrait unavailable");
    $("#speaker-name").textContent = line?.kind === "narration" ? "Narrator" : line?.speaker ?? (title ? "Beyond the Wall" : ending ? "One man returns" : actor === "will" ? "Will" : "Gared");
    $("#dialogue-narration").hidden = !line?.narration;
    $("#dialogue-narration").textContent = line?.narration ? `Narration: ${line.narration}` : "";
    $("#dialogue-text").textContent = line?.text ?? (title ? "A patrol of the Night's Watch ventures into the haunted forest." : ending ? "The truth has a long road south. This account ends here." : model.beat.title + ".");
  }
  $("#story-navigation").hidden = title;
  if (!directed) tutorialUI.render();
  const enemyResponse = model.index === 18 && tutorial.progress.endTurn === 1;
  $("#tutorial-phase").hidden = directed || !lessonForPassage(model.index) && !enemyResponse;
  $("#tutorial-phase").textContent = enemyResponse ? "Enemy Turn · The Other responds" : "Player Turn";
  const phaseKey = directed || title || ending ? "" : enemyResponse ? "enemy" : lessonForPassage(model.index) ? `player-${model.index === 17 ? 16 : model.index}` : "";
  if (phaseKey && phaseKey !== lastPhase) {
    lastPhase = phaseKey; clearTimeout(phaseTimer);
    transition.textContent = enemyResponse ? "Enemy Turn" : "Player Turn"; transition.dataset.phase = enemyResponse ? "enemy" : "player"; transition.hidden = false;
    phaseTimer = window.setTimeout(() => { transition.hidden = true; }, 650);
  }
  document.body.dataset.tutorialPhase = enemyResponse ? "enemy" : "player";
  $("#tutorial-error").textContent = tutorialError;
  $<HTMLButtonElement>("#begin").disabled = !ready || checkpointMode === "blocked";
  $<HTMLButtonElement>("#advance").disabled = !ready || paused || !game?.canAdvance();
  if (integrated) $<HTMLButtonElement>("#continue-tactical").disabled = !ending || paused || checkpointMode === "blocked" || completionSent;
  $("#control-hint").textContent = directed ? (title ? "Enter the forest to watch the prologue." : ending ? "Continue to Wolves of Winterfell." : "Tap anywhere to continue. Earlier dialogue is in the Journal.") : title ? "Enter the forest to learn the controls." : ending ? "Tutorial complete. Continue to tactics or replay the lessons." : lessonForPassage(model.index) && document.body.dataset.tutorialComplete === "false" ? "Complete the highlighted tutorial action before continuing." : game?.canAdvance() ? "Tap anywhere to continue. Earlier dialogue is in the Journal." : "Watch the committed action finish. Next will be ready in a moment.";
  $("#passage-count").hidden = title;
  $("#passage-count").textContent = `${Math.min(model.index + 1, model.total)} / ${model.total}`;
  audio.setPaused(paused);
  audio.setStage(stage);
  renderCheckpoint();
  if (menu.open) renderJournal();
}

function renderJournal(): void {
  const journalKey = JSON.stringify([model.state.journal, tutorial.progress]);
  if (lastJournal === journalKey) return;
  lastJournal = journalKey;
  $("#journal-empty").hidden = model.state.journal.length > 0;
  $("#journal-lines").replaceChildren(...model.state.journal.map((line) => {
    const item = document.createElement("li");
    const speaker = document.createElement("strong"); speaker.textContent = line.kind === "narration" ? "Narration" : line.speaker;
    const text = document.createElement("p"); text.textContent = line.narration ? `${line.text} [Narration] ${line.narration}` : line.text;
    item.append(speaker, text); return item;
  }));
  const actions = [tutorial.progress.approach === 2 && "Will moved to the ridge and waited.", tutorial.progress.clash === 1 && "Waymar attacked. The Other parried.", tutorial.progress.endTurn === 1 && "Player Turn ended. The Other responded.", tutorial.progress.escape === 1 && "Gared escaped south."];
  for (const action of actions) if (action) { const item=document.createElement("li"); const label=document.createElement("strong");label.textContent="Action history";const text=document.createElement("p");text.textContent=action;item.append(label,text);$("#journal-lines").append(item); }
}

function setPanel(panel: string): void {
  for (const name of ["pause", "help", "journal", "credits"]) $("#panel-" + name).hidden = name !== panel;
  document.querySelectorAll<HTMLButtonElement>("[data-panel]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.panel === panel)));
  $("#menu-title").textContent = ({ pause: "The watch can wait.", help: "Follow the story.", journal: "The ranging, recorded.", credits: "Behind the story." } as Record<string, string>)[panel];
  renderJournal();
}

function showDialog(dialog: HTMLDialogElement): void {
  if (integrated) {
    // Native modal centering uses the whole iframe, which can extend below
    // the host viewport. Bring this scene into view and fit its modal there.
    try {
      window.frameElement?.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" });
      const viewportHeight = Math.max(200, Math.min(window.innerHeight, window.parent.innerHeight));
      dialog.style.setProperty("--prologue-host-height", `${viewportHeight}px`);
      dialog.classList.add("integrated-dialog");
    } catch { /* A standalone or foreign-origin host keeps the ordinary modal. */ }
  }
  dialog.showModal();
}

function openMenu(panel = "pause"): void {
  if (disposed) return;
  setPanel(panel);
  if (!menu.open) {
    const active = document.activeElement;
    const tutorialKey = tutorialUI.focusKey();
    restoreFocus = tutorialKey ? () => tutorialUI.restoreFocus(tutorialKey) :
      active instanceof HTMLElement ? () => active.focus({ preventScroll: true }) : null;
    model.setPaused(true);
    showDialog(menu);
  }
  render();
}
function closeMenu(): void {
  menu.close();
  model.setPaused(checkpointMode === "blocked");
  render();
  restoreFocus?.();
  restoreFocus = null;
}
function begin(): void {
  if (!ready || checkpointMode === "blocked") return;
  model.start(); game?.reset(); render();
  $("#story-controls").focus();
}
function tutorialAction(action: TutorialAction): void {
  if (directed) return;
  if (!ready || model.state.paused || checkpointMode === "blocked" || menu.open || replacement.open || turnDialog.open) return;
  if (game?.isMoving() && action.type !== "back") return;
  try {
    tutorial = applyTutorialAction(tutorial, model.index, action);
    tutorialError = "";
    if (action.type === "confirm-end-turn" && model.index === 17) { model.advance(); game?.reset(); }
  } catch (error) { tutorialError = error instanceof Error ? error.message : "Choose the highlighted tutorial action."; }
  render();
}
function tutorialTarget(id: string): void {
  const lesson = lessonForPassage(model.index);
  if (!lesson || lesson.id === "endTurn") return;
  if (id === "will" || id === "waymar" || id === "gared") tutorialAction({ type: "select", actor: id });
  else if (id === "destination") tutorialAction({ type: "preview-move", target: lesson.target });
  else if (id === "other") tutorialAction({ type: "target", target: "other" });
}
function resetVisualLab(): void {
  if (!visualLab) return;
  menu.close();
  turnDialog.close();
  checkpointMessage = "Visual lab · Campaign saves are not read or written.";
  // Restore the authored clash with the preceding movement lesson completed.
  model.restore(16);
  tutorial = createTutorialState({ approach: 2, clash: 0, endTurn: 0, escape: 0 });
  tutorialError = "";
  lastJournal = "";
  game?.reset();
  render();
}
function checkpointReplacementReadable(): boolean {
  const comparison = checkpointGuard.compare();
  if (comparison === "match") return true;
  if (comparison === "changed") reportCheckpointConflict();
  else {
    const message = `${UNREADABLE_CHECKPOINT} Restart or replacement was not applied.`;
    if (checkpointMode === "blocked") recoveryMessage = message;
    checkpointMessage = message;
  }
  return false;
}
function restart(startImmediately: boolean): void {
  if (visualLab) { resetVisualLab(); return; }
  if (checkpointMode === "enabled" && (staleCheckpoint || !checkpointReplacementReadable())) {
    if (menu.open) { menu.close(); model.setPaused(staleCheckpoint); } render(); return;
  }
  if (menu.open) menu.close();
  turnDialog.close();
  model.restart();
  tutorial = createTutorialState();
  tutorialError = "";
  completionSent = false;
  lastJournal = "";
  if (startImmediately && ready) model.start();
  game?.reset(); render();
  $(startImmediately ? "#story-controls" : "#begin").focus();
}
function advance(): void { if (ready && checkpointMode !== "blocked" && game?.canAdvance()) { audio.advance(); game.advance(); } }

$("#begin").addEventListener("click", begin);
$("#advance").addEventListener("click", advance);
$("#replay").addEventListener("click", () => restart(true));
$("#restart").addEventListener("click", () => restart(false));
$("#resume").addEventListener("click", closeMenu);
$("#menu-close").addEventListener("click", closeMenu);
$("#pause-open").addEventListener("click", () => openMenu());
$("#help-open").addEventListener("click", () => openMenu("help"));
$("#journal-open").addEventListener("click", () => openMenu("journal"));
$("#ending-journal").addEventListener("click", () => openMenu("journal"));
$("#credits-open").addEventListener("click", () => openMenu("credits"));
$("#brand").addEventListener("click", (event) => { event.preventDefault(); openMenu(); });
$("#retry").addEventListener("click", () => location.reload());
$("#checkpoint-retry").addEventListener("click", () => { if (staleCheckpoint) location.reload(); else { if (checkpointSaveFailed) saveCheckpoint(); else recoverCheckpoint(); render(); } });
$("#checkpoint-unsaved").addEventListener("click", () => {
  checkpointMode = "unsaved";
  recoveryKind = null;
  checkpointSaveFailed = false;
  checkpointMessage = "Playing without checkpoint saves. Existing saved data has been kept.";
  model.setPaused(menu.open);
  observedCheckpoint = checkpointSignature();
  render();
});
$("#checkpoint-replace").addEventListener("click", () => {
  if (!checkpointReplacementReadable()) { render(); return; }
  if (recoveryKind === "legacy") {
    model.restart(); tutorial = createTutorialState(); completionSent = false;
    checkpointMode = "enabled"; recoveryKind = null; observedCheckpoint = checkpointSignature();
    saveCheckpoint(); game?.reset(); render();
  } else showDialog(replacement);
});
$("#checkpoint-confirm-cancel").addEventListener("click", () => { replacement.close(); });
$("#checkpoint-confirm-replace").addEventListener("click", () => { replacement.close(); saveCheckpoint(true); observedCheckpoint = checkpointSignature(); render(); });
$("#tutorial-turn-cancel").addEventListener("click", () => { turnDialog.close(); });
$("#tutorial-turn-confirm").addEventListener("click", () => { turnDialog.close(); tutorialAction({ type: "confirm-end-turn" }); });
turnDialog.addEventListener("cancel", event => { event.preventDefault(); turnDialog.close(); });
if (integrated) $("#continue-tactical").addEventListener("click", () => {
  if (model.state.stage !== "ending" || model.state.paused || checkpointMode === "blocked" || completionSent) return;
  if (location.origin === "null") { $("#ui-announcement").textContent = "Open this game through a local server to continue to the tactical encounter."; return; }
  completionSent = true;
  window.parent.postMessage({ type: "got-prologue-complete", version: 1, contentId }, location.origin);
  render();
});
menu.addEventListener("cancel", (event) => { event.preventDefault(); closeMenu(); });
document.querySelectorAll<HTMLButtonElement>("[data-panel]").forEach((button) => button.addEventListener("click", () => setPanel(button.dataset.panel!)));
reducedMotion.addEventListener("change", () => {
  game?.setReducedMotion(reducedMotion.checked);
  document.body.classList.toggle("reduce-motion", reducedMotion.checked);
  if (!visualLab) try { localStorage.setItem("others-return-reduced-motion", String(reducedMotion.checked)); } catch { /* Preference is still applied for this play. */ }
});
$("#sound-toggle").addEventListener("click", async () => {
  if (audioBusy) return;
  audioBusy = true;
  const requested = !audioEnabled;
  const success = await audio.setEnabled(requested);
  audioEnabled = success && requested;
  $("#sound-toggle").textContent = audioEnabled ? "Sound on" : success ? "Sound off" : "Sound unavailable";
  $("#sound-toggle").setAttribute("aria-pressed", String(audioEnabled));
  if (!success) $("#ui-announcement").textContent = "Sound is unavailable in this browser. The story can still be played.";
  audioBusy = false;
});
window.addEventListener("keydown", (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (replacement.open || turnDialog.open || checkpointMode === "blocked") return;
  if (event.key === "Escape") {
    if (!menu.open) { event.preventDefault(); openMenu(); }
    return;
  }
  if (menu.open) return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("input, select, textarea, [contenteditable=true]")) return;
  if (["Enter", " "].includes(event.key) && target?.closest("button, a")) return;
  if (!["Enter", " ", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  if (model.state.stage === "title") begin();
  else advance();
});
// A touch release works even when Phaser suppresses its synthetic click.
// Eligibility is captured before lesson input, so a commit never skips a line.
installStoryTap(field, {
  canAdvance: () => ready && checkpointMode !== "blocked" && !menu.open && !replacement.open && !turnDialog.open &&
    !model.state.paused && !["title", "ending"].includes(model.state.stage) && !!game?.canAdvance(),
  revision: () => `${model.state.stage}:${model.state.lineIndex}`,
  advance
});
function pauseWhenHidden(): void {
  if (!disposed && document.hidden && ready && !["title", "ending"].includes(model.state.stage) && !menu.open && !replacement.open && !turnDialog.open) openMenu();
}
document.addEventListener("visibilitychange", pauseWhenHidden);
document.body.classList.toggle("reduce-motion", reducedMotion.checked);
if (visualLab) {
  resetVisualLab();
  $("#continue-tactical").hidden = true;
  // Finalize the dock before Phaser measures its FIT container.
  mountEncounterVisualLab(resetVisualLab, (x, y) => game?.projectWorld(x, y));
} else recoverCheckpoint();
render();
try {
  game = createPrologueGame("prologue-canvas", model, render, (loaded: boolean, error?: string) => {
    if (disposed) return;
    ready = loaded;
    $<HTMLButtonElement>("#begin").disabled = !loaded;
    $("#asset-state").textContent = error ? "The scene needs a reload." : loaded ? "The patrol is ready." : "Preparing the forest…";
    $("#resource-error").hidden = !error;
    $("#resource-message").textContent = error ?? "";
    game?.setReducedMotion(reducedMotion.checked);
    render();
    // An embedded scene must not steal focus/scroll from the host toolbar as
    // its assets finish loading. Standalone keyboard entry remains available.
    if (!integrated && loaded && model.state.stage === "title" && !menu.open && document.activeElement === document.body) $("#begin").focus({ preventScroll: true });
  }, directed ? undefined : tutorialTarget);
  game.setReducedMotion(reducedMotion.checked);
  if (!directed) tutorialUI.render();
} catch (error) {
  $("#resource-error").hidden = false;
  $("#resource-message").textContent = error instanceof Error ? error.message : "Please reload to try again.";
  $("#asset-state").textContent = "The scene needs a reload.";
}
let heightFrame = 0;
let lastHeight = 0;
function scheduleHeight(): void {
  if (disposed || !integrated || location.origin === "null" || heightFrame) return;
  heightFrame = requestAnimationFrame(() => {
    heightFrame = 0;
    if (disposed) return;
    const height = Math.max(480, Math.min(4000, Math.ceil(Math.max(document.documentElement.scrollHeight, document.body.scrollHeight))));
    if (height === lastHeight) return;
    lastHeight = height;
    window.parent.postMessage({ type: "got-prologue-height", version: 1, contentId, height }, location.origin);
  });
}
const heightObserver = integrated && typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleHeight) : null;
heightObserver?.observe(document.documentElement);
heightObserver?.observe(document.body);
window.addEventListener("resize", scheduleHeight);
scheduleHeight();
function cleanup(): void {
  if (disposed) return;
  disposed = true;
  ready = false;
  // Firefox can emit visibilitychange after pagehide/beforeunload starts.
  // Invalidate the handle and pause callback before destroying Phaser so
  // a late UI paint cannot touch already-disposed scene images.
  const closingGame = game;
  game = null;
  document.removeEventListener("visibilitychange", pauseWhenHidden);
  heightObserver?.disconnect();
  cancelAnimationFrame(heightFrame);
  window.removeEventListener("resize", scheduleHeight);
  clearTimeout(phaseTimer);
  tutorialUI.destroy();
  audio.destroy(); closingGame?.destroy();
}
window.addEventListener("beforeunload", cleanup, { once: true });
window.addEventListener("pagehide", cleanup, { once: true });
// A cached Back/Forward document that has already been torn down must rebuild
// from its committed story checkpoint, not revive the dead scene.
window.addEventListener("pageshow", event => {
  if (event.persisted && disposed) location.reload();
});
