import { createCheckpointGuard } from "../got-story/checkpointGuard";
import { CANONICAL_SECRETS_SAVE_KEY, canonicalSecretsStoryCheckpoint, createCanonicalSecrets, createCanonicalSecretsWriter, loadCanonicalSecrets, updateCanonicalSecretsPassage, updateCanonicalTower, type CanonicalSecretsLoad } from "./tacticalTowerPersistence";
import { mountTacticalTower, type TacticalTowerView } from "./tacticalTowerView";
import { tacticalTowerMode, tacticalTowerHistory } from "./tacticalTower";
import { installStoryTap } from "../got-story/storyTap";
import { installStoryAdapter } from "../got-story/adapter";
import { SecretsModel } from "./model";
import { createSecretsGame } from "./scene";
import { PrologueAudio } from "../got-prologue/audio";
import { EXCHANGES, type Line, type Stage } from "./story";
import type { Control } from "./scene";
import "../got-prologue/styles.css";
import "./styles.css";
import "../got-story/styles.css";

document.body.classList.add("secrets-chapter", "story-screen");
const requestedTower = new URLSearchParams(location.search).get("tower");
const edition = requestedTower === "canonical" || requestedTower === "legacy" ? requestedTower : "directed";
const canonicalTower = edition === "canonical";
const directed = edition === "directed";
document.body.dataset.towerEdition = edition;
const canonicalStorage = { getItem: (key: string) => localStorage.getItem(key), setItem: (key: string, value: string) => localStorage.setItem(key, value), removeItem: (key: string) => localStorage.removeItem(key) };
const canonicalGuard = createCheckpointGuard(canonicalStorage, CANONICAL_SECRETS_SAVE_KEY);
const firstCanonicalLoad = canonicalTower ? canonicalGuard.load(loadCanonicalSecrets) : {status: "missing" as const};
let initialAdapterLoad: CanonicalSecretsLoad | undefined = firstCanonicalLoad;
const canonicalWriter = createCanonicalSecretsWriter(canonicalStorage, firstCanonicalLoad);
let canonicalState = firstCanonicalLoad.status === "valid" ? firstCanonicalLoad.state : createCanonicalSecrets();
let towerView: TacticalTowerView | null = null;
let sceneStarting = false, disposed = false;


const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <a class="skip-link" href="#story-controls">Skip to story controls</a>
  <div class="prologue-shell">
    <header class="masthead">
      <a class="wordmark" href="#" aria-label="Winterfell Secrets, chapter two" id="brand"><span class="mark" aria-hidden="true">✦</span><span>WINTERFELL SECRETS<small>CHAPTER II</small></span></a>
      <nav class="top-controls" aria-label="Story controls"><button type="button" id="sound-toggle" aria-pressed="false">Sound off</button><button type="button" id="journal-open">Journal</button><button type="button" id="pause-open" aria-label="Pause and open menu"><span aria-hidden="true">Ⅱ</span> <span>Menu</span></button></nav>
    </header>
    <main class="story-layout">
      <div class="scene-column">
        <div class="scene-heading"><span id="chapter-label">CHAPTER II</span><span class="location"><span aria-hidden="true">◇</span> <span id="location-label">WINTERFELL</span></span></div>
        <section class="playfield" aria-label="The North" id="scene-region">
          <div id="secrets-canvas" aria-label="Winterfell. Click or tap the scene to continue; control Bran during the tower climb. The journal keeps earlier passages."></div>
          <div class="scene-vignette" aria-hidden="true"></div>
          <div class="scene-caption" id="scene-caption" aria-hidden="true">WINTERFELL</div>
          <section class="title-overlay" id="title-overlay" aria-labelledby="title-heading">
            <p class="eyebrow">THE KING COMES NORTH</p><div class="title-rule" aria-hidden="true"></div>
            <h1 id="title-heading">Winterfell<br><em>Secrets</em></h1>
            <p class="title-intro">The king brings promises.<br>The castle keeps a secret.</p>
            <button class="primary begin" id="begin" type="button" disabled>Enter Winterfell <span aria-hidden="true">→</span></button>
            <p class="asset-state" id="asset-state" role="status">Preparing Winterfell…</p>
            <p class="title-footnote">A story with a playable climb · Keyboard and touch</p>
          </section>
          <section class="ending-overlay" id="ending-overlay" aria-labelledby="ending-heading" hidden>
            <p class="eyebrow">CHAPTER II COMPLETE</p><div class="title-rule" aria-hidden="true"></div>
            <h2 id="ending-heading">Bran<br><em>survives.</em></h2>
            <p>He lies in a coma, with Catelyn at his bedside.<br>The fall will leave him unable to use his legs.</p>
            <div class="fates"><span>BRAN<small>Alive</small></span><span>WINTERFELL<small>Waiting</small></span><span>THE SECRET<small>Unspoken</small></span></div>
            <div class="ending-actions"><button class="primary" id="replay" type="button">Replay chapter <span aria-hidden="true">↻</span></button><button class="quiet" id="ending-journal" type="button">Read the journal</button><a class="quiet" href="./wolves-of-winterfell.html">Back to Chapter I</a></div>
          </section>
          <div class="resource-error" id="resource-error" role="alert" hidden><p>The chapter could not be opened.</p><span id="resource-message"></span><button type="button" class="primary" id="retry">Reload scene</button></div>
        </section>
        <section class="tower-controls" id="tower-controls" aria-label="Playable tower controls" hidden>
          <div class="tower-status"><div><p class="eyebrow">BRAN'S CLIMB</p><h2 id="tower-objective">Reach the upper window</h2></div><p id="checkpoint-note">Ground · first grip above Bran</p></div>
          <p class="listen-cue" id="listen-cue" role="status" aria-live="polite"></p>
          <div class="listening-meters" id="listening-meters" hidden><label><span id="fragment-count">Exchange 1 / 3</span><progress id="listen-progress" max="2.6" value="0"></progress></label><label>Attention<meter id="attention" min="0" max="1" low=".45" high=".8" optimum="0" value="0"></meter></label></div>
          <div class="touch-controls" role="group" aria-label="Hold a button to move, climb or listen"><button type="button" data-control="left" aria-label="Move left" aria-pressed="false">← <span>Left</span><small>A / ←</small></button><button type="button" data-control="right" aria-label="Move right" aria-pressed="false"><span>Right</span> →<small>D / →</small></button><button type="button" data-control="jump" aria-pressed="false">Jump<small>SPACE</small></button><button type="button" data-control="climb" aria-pressed="false">Climb ↑<small>HOLD W / ↑</small></button><button type="button" data-control="listen" aria-describedby="listen-cue" aria-pressed="false">Listen<small>HOLD E</small></button></div>
          <p class="tower-notice" id="tower-notice"></p><ol class="heard-lines" id="heard-lines" aria-label="Overheard exchanges"></ol>
        </section>
        <section class="dialogue-ribbon" id="story-controls" aria-label="Current dialogue" tabindex="-1" data-kind="narration">
          <div class="dialogue-portrait" id="dialogue-portrait" hidden><img id="portrait-image" alt=""><span class="portrait-source" id="portrait-source">Character sheet</span></div>
          <div class="speaker-block"><span class="eyebrow" id="dialogue-kind">YOUR STORY</span><h2 id="speaker-name">The North</h2><span class="speaker-line" aria-hidden="true"></span></div>
          <p class="dialogue-text" id="dialogue-text" aria-live="polite" aria-atomic="true">The royal visit brings promises, warnings and secrets to Winterfell.</p>
          <div class="story-navigation" id="story-navigation" role="group" aria-label="Story navigation" hidden>
            <button type="button" class="advance-button" id="advance">Next <span aria-hidden="true">→</span><small>TAP THE SCENE</small></button>
          </div>
        </section>
      </div>
      <aside class="story-rail" aria-label="Current chapter">
        <div class="rail-top"><p class="eyebrow">THE KING COMES NORTH</p><p class="act-count" id="act-count">I <span>/ V</span></p></div>
        <div class="chapter-track" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="chapter-copy"><p class="eyebrow">IN THIS CHAPTER</p><h2 id="scene-title">The North</h2><p class="actor-label" id="actor-label">A story within Winterfell</p></div>
        <div class="rail-bottom"><p id="control-hint">Enter Winterfell to begin.</p><p class="passage-count" id="passage-count" aria-label="Story progress" hidden></p><button type="button" class="text-control" id="help-open">Story controls <span aria-hidden="true">↗</span></button></div>
      </aside>
    </main>
    <footer class="page-footer"><span>STONE WALLS. HIDDEN WORDS.</span><button class="text-control" id="credits-open" type="button">About this adaptation</button></footer>
    <p class="sr-only" id="ui-announcement" role="status" aria-live="polite"></p>
  </div>
  <dialog id="menu-dialog" aria-labelledby="menu-title">
    <div class="menu-heading"><div><p class="eyebrow">WINTERFELL SECRETS</p><h2 id="menu-title">Your place is kept.</h2></div><button type="button" class="close-menu" id="menu-close" aria-label="Close menu and resume">×</button></div>
    <nav class="menu-tabs" aria-label="Menu sections"><button type="button" data-panel="pause">Pause</button><button type="button" data-panel="help">Controls</button><button type="button" data-panel="journal">Journal</button><button type="button" data-panel="credits">About</button></nav>
    <div id="panel-pause" class="menu-panel"><p>The chapter will wait for you.</p><button class="primary" type="button" id="resume">Return to the story <span aria-hidden="true">→</span></button><label class="motion-setting"><input type="checkbox" id="reduced-motion"> Reduce motion and flashes</label><button class="text-control restart-control" type="button" id="restart">Restart from the beginning</button></div>
    <div id="panel-help" class="menu-panel" hidden><h3>Read. Climb. Listen.</h3><p>Click or tap the scene or dialogue to continue, or select Next. The story moves forward; the journal holds earlier conversations and actions. At the tower, take control of Bran and reach the upper window. Safe balconies keep your place during this visit; a slip returns you to the last one. Reloading restarts the climb and listening from the ground.</p><dl class="control-list"><div><dt>Story passages</dt><dd>Right arrow · Enter / Space</dd></div><div><dt>Move on the tower</dt><dd>A / D or left / right arrow</dd></div><div><dt>Jump</dt><dd>Space</dd></div><div><dt>Climb a nearby grip</dt><dd>Hold W or up arrow</dd></div><div><dt>Listen at the window</dt><dd>Hold E during the wind</dd></div><div><dt>Pause</dt><dd>Escape</dd></div></dl><p>Touch controls stay inside the tower playfield. Hold Listen while the wind hides you, and release when footsteps approach. A mistake retries the current exchange; earlier exchanges stay heard.</p><p class="small-note">After all three exchanges, Next continues the fixed story. Reduced motion keeps the controls responsive while limiting decorative movement. Sound is optional.</p></div>
    <div id="panel-journal" class="menu-panel" hidden><h3>A record of the journey.</h3><p id="journal-empty">Your account begins when the king arrives.</p><ol id="journal-lines" class="journal-lines"></ol></div>
    <div id="panel-credits" class="menu-panel" hidden><h3>Secrets behind stone.</h3><p>An original adaptation of the early Winterfell story in <em>A Game of Thrones</em> by George R. R. Martin. Dialogue and narration are newly written.</p><p>The royal request, proposed marriage and letter are compressed into a short sequence. Lysa's accusation is presented as a claim, not established proof. The climbing route and listening intervals are original gameplay.</p><p>The twins remain fully clothed in private conversation. The camera stays outside the window; no sexual acts or nudity are shown. The push is non-graphic, and Bran's survival, coma and later paralysis are stated in the story.</p><p>Artwork uses the project's simplified pixel style. <a href="./wolves-of-winterfell.html">Return to The Wolves of Winterfell</a>.</p><p class="small-note">Wind and story tones are synthesized locally. No external audio recording is used.</p></div>
  </dialog>`;

const model = new SecretsModel(directed);
const audio = new PrologueAudio();
let game: ReturnType<typeof createSecretsGame> | null = null;
let ready = false;
let audioEnabled = false;
let lastDialogue = "";
let lastJournal = "";
let restoreFocus: HTMLElement | null = null;
let audioBusy = false;
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const menu = $<HTMLDialogElement>("#menu-dialog");
const reducedMotion = $<HTMLInputElement>("#reduced-motion");
try { reducedMotion.checked = localStorage.getItem("others-return-reduced-motion") === "true" || (localStorage.getItem("others-return-reduced-motion") === null && matchMedia("(prefers-reduced-motion: reduce)").matches); }
catch { reducedMotion.checked = matchMedia("(prefers-reduced-motion: reduce)").matches; }

// Every active control lives over the same viewport-sized playfield, not below it.
const playfield = $("#scene-region");
playfield.prepend($(".masthead"), $(".scene-heading"));
playfield.append($("#story-controls"), menu);
$("#story-navigation").prepend($("#passage-count"));
$("#story-controls").append($("#control-hint"));
$("#panel-pause").append($("#help-open"), $("#credits-open"));
playfield.append($("#tower-controls"));
const storyAdapter = installStoryAdapter({ chapter: "secrets", slot: directed ? "secrets-directed" : "secrets", model, restart: () => restart(false),
  persistence: canonicalTower ? {
    load() {
      const loaded = initialAdapterLoad ?? loadCanonicalSecrets(canonicalStorage);
      initialAdapterLoad = undefined;
      return canonicalSecretsStoryCheckpoint(loaded);
    },
    compare: canonicalGuard.compare, observeUnread: canonicalGuard.observeUnread,
    save(index, options) {
      try { canonicalState = updateCanonicalSecretsPassage(canonicalState, index); return canonicalGuard.write(observed => canonicalWriter.save(canonicalState, options, observed)); }
      catch { return {ok: false, message: "The canonical chapter could not be saved safely. Existing saves are untouched."}; }
    },
    reset() { towerView?.destroy(); towerView = null; canonicalWriter.authorizeRestart(); canonicalState = createCanonicalSecrets(); },
    climbResumeMessage: "Resumed the committed tower route and heard exchanges. Any uncommitted movement returns to its starting square.",
    climbSaveMessage: "Canonical tower saved. Committed movement and heard exchanges resume after reload; the legacy prototype is untouched."
  } : undefined
});
const towerHost = document.createElement("section"); towerHost.id = "canonical-tower"; towerHost.hidden = true; playfield.append(towerHost);
if (directed) {
  $(".title-footnote").textContent = "A directed story chapter · Keyboard and touch";
  $("#secrets-canvas").setAttribute("aria-label", "Winterfell. Click or tap the scene to continue; the Journal keeps earlier passages.");
  $("#panel-help").innerHTML = '<h3>Follow the chapter.</h3><p>Tap the scene or dialogue, or choose Next. The scenes play in order, including what Bran sees at the window and what happens afterward. Use the Journal to revisit earlier passages. There are no movement commands in this chapter.</p><dl class="control-list"><div><dt>Next passage</dt><dd>Right arrow · Enter / Space</dd></div><div><dt>Pause</dt><dd>Escape</dd></div></dl>';
  $("#tower-controls").remove(); // Archived controls are absent from the directed story DOM.
}
if (canonicalTower) {
  $(".title-footnote").textContent = "Original grid movement and turns · Keyboard and touch";
  $("#panel-help").innerHTML = '<h3>Move. Wait. Listen.</h3><p>The tower uses the original grid controller. Select Bran, select a blue square, then Wait to commit. Back restores an uncommitted move. Reach G1 and choose Listen at window to commit the existing Seize objective. Read the three exchanges forward, then continue the unchanged story.</p><p>Bran uses a provisional borrowed foot-unit profile, not an approved class or final stats. There is no combat or reflex platforming in this version. Committed movement and acknowledged exchanges resume after reload. The Journal keeps earlier dialogue and actions.</p><p>Use arrow keys to focus grid tiles and Enter or Space to select. Menu pauses input. No previous-dialogue action is needed: use Journal.</p>';
  const legacy = document.createElement("a"); const url = new URL(location.href); url.searchParams.set("tower", "legacy");
  legacy.id = "legacy-tower-link"; legacy.href = url.pathname + url.search; legacy.textContent = "Open preserved platforming prototype"; $("#panel-help").append(legacy);
}

playfield.append($(".story-checkpoint"));


// Faces are deterministic crops of the existing character sheets, mapped only to authored speech.
const portraits: Readonly<Record<string, string>> = {
  "Robert": new URL("../../assets/got-book-one/dialogue-portraits/robert.png", import.meta.url).href,
  "Eddard": new URL("../../assets/got-book-one/dialogue-portraits/eddard.png", import.meta.url).href,
  "Catelyn": new URL("../../assets/got-book-one/dialogue-portraits/catelyn.png", import.meta.url).href,
  "Cersei": new URL("../../assets/got-book-one/dialogue-portraits/cersei.png", import.meta.url).href,
  "Jaime": new URL("../../assets/got-book-one/dialogue-portraits/jaime.png", import.meta.url).href,
};
const portraitImage = $<HTMLImageElement>("#portrait-image");
function unavailablePortrait(): void {
  portraitImage.hidden = true;
  $("#dialogue-portrait").dataset.missing = "true";
  $("#portrait-source").textContent = "Portrait unavailable";
}
portraitImage.addEventListener("error", () => {
  if (portraitImage.getAttribute("src") && portraitImage.complete && portraitImage.naturalWidth === 0) unavailablePortrait();
});
function renderPortrait(speaker: string | null): void {
  const holder = $("#dialogue-portrait");
  holder.hidden = !speaker;
  if (!speaker) { portraitImage.removeAttribute("src"); portraitImage.alt = ""; return; }
  const url = portraits[speaker];
  if (!url) { portraitImage.removeAttribute("src"); unavailablePortrait(); return; }
  holder.dataset.missing = "false";
  $("#portrait-source").textContent = "Character sheet";
  portraitImage.hidden = false;
  portraitImage.alt = `${speaker}, portrait from the existing character sheet`;
  portraitImage.src = url;
}

function chapterNumber(stage: Stage): number {
  if (["title", "arrival"].includes(stage)) return 1;
  if (["crypt", "proposal"].includes(stage)) return 2;
  if (stage === "letter") return 3;
  if (["tower", "climb"].includes(stage)) return 4;
  return 5;
}
function audioStage(stage: Stage): "warning" | "approach" | "discovery" | "ending" {
  if (stage === "ending") return "ending";
  if (["tower", "climb"].includes(stage)) return "approach";
  if (["letter", "secret", "push"].includes(stage)) return "warning";
  return "discovery";
}
let lastFragments = -1;
function setText(selector:string,text:string):void {const element=$(selector);if(element.textContent!==text)element.textContent=text;}
function renderTower():void {
  if (directed) return;
  const active=model.state.stage==="climb" && !canonicalTower;
  $("#tower-controls").hidden=!active;
  if(!active||!game)return;
  const view=game.tower(),state=view.state;
  setText("#tower-objective",state.completed?"Conversation heard":view.atWindow?"Listen in the wind":"Reach the upper window");
  setText("#checkpoint-note",state.checkpoint?`Safe balcony ${state.checkpoint} / 5 · slips return here`:"Ground · first grip above Bran");
  const cue=state.completed?"All three exchanges are heard. Next continues the story.":!view.atWindow?"Climb the iron grips. Jump across gaps, then hold Climb to catch the next set.":state.recovery>0?"Stay back. The current exchange will be available again.":view.cue==="quiet"?"Wind covers the tower — hold Listen.":view.cue==="warning"?"The wind is fading. Footsteps approach — release Listen.":"Footsteps close to the window — stay still and wait.";
  setText("#listen-cue",cue);$("#listen-cue").dataset.cue=view.atWindow?view.cue:"climb";
  $("#listening-meters").hidden=!view.atWindow||state.completed;
  setText("#fragment-count",`Exchange ${Math.min(3,state.fragments+1)} / 3`);
  $<HTMLProgressElement>("#listen-progress").value=state.listenProgress;
  $<HTMLMeterElement>("#attention").value=state.alert;
  setText("#tower-notice",state.notice);
  document.querySelectorAll<HTMLButtonElement>("[data-control]").forEach(button=>{button.disabled=!ready||model.state.paused||state.completed;});
  if(lastFragments!==state.fragments){lastFragments=state.fragments;$("#heard-lines").replaceChildren(...EXCHANGES.slice(0,state.fragments).map(line=>{const item=document.createElement("li");const speaker=document.createElement("strong");speaker.textContent=line.speaker+": ";item.append(speaker,document.createTextNode(line.text));return item;}));}
}

function render(): void {
  if (disposed) return;
  // Session progression must not depend on storage availability. The adapter
  // deliberately skips writes while an invalid/unreadable save is protected.
  // Keep the live atomic envelope aligned before mounting the tower anyway.
  if (canonicalTower && canonicalState.passageIndex !== model.index)
    canonicalState = updateCanonicalSecretsPassage(canonicalState, model.index);
  ensurePresentation();
  const { stage, actor, paused } = model.state;
  const title = stage === "title";
  const ending = stage === "ending";
  document.body.dataset.stage = stage;
  $("#title-overlay").hidden = !title;
  $("#ending-overlay").hidden = !ending;
  $("#scene-caption").hidden = title || ending;
  $("#scene-caption").textContent = model.beat.title;
  $("#chapter-label").textContent = model.beat.chapter;
  $("#location-label").textContent = model.beat.location;
  $("#scene-region").setAttribute("aria-label", model.beat.location);
  $("#scene-title").textContent = model.beat.title;
  $("#actor-label").textContent = title ? "A story within Winterfell" : ending ? "The family keeps watch" : `Following ${actor}`;
  const chapter = chapterNumber(stage);
  $("#act-count").innerHTML = `${["I", "II", "III", "IV", "V"][chapter - 1]} <span>/ V</span>`;
  document.querySelectorAll(".chapter-track i").forEach((pip, index) => pip.classList.toggle("reached", index < chapter));
  const line = stage === "climb" && model.state.heard > 0 ? EXCHANGES[model.state.heard - 1] : model.line;
  const lineKey = `${stage}|${line?.kind}|${line?.speaker}|${line?.text}`;
  if (lastDialogue !== lineKey) {
    lastDialogue = lineKey;
    const speaking = line?.kind === "speech";
    $("#story-controls").dataset.kind = speaking ? "speech" : "narration";
    renderPortrait(speaking ? line.speaker : null);
    $("#dialogue-kind").textContent = speaking ? stage === "climb" || model.overheard ? "OVERHEARD" : "SPEAKING" : "NARRATION";
    $("#speaker-name").textContent = speaking ? line.speaker : "Narrator";
    $("#dialogue-text").textContent = line?.text ?? (title ? "The royal visit brings promises, warnings and secrets to Winterfell." : ending ? "Bran lives. The secret at the window remains hidden, and the family waits for him to wake." : model.beat.title + ".");
  }
  $("#story-navigation").hidden = title || ending;
  $("#story-controls").hidden = title || ending || (canonicalTower && stage === "climb");
  $<HTMLButtonElement>("#advance").disabled = !ready || paused || !canAdvanceStory();
  $("#control-hint").textContent = stage === "climb" && !model.state.climbComplete ? "Reach the window and hear three exchanges. Journal keeps your history." : title ? "Enter Winterfell to begin." : ending ? "The chapter is complete. Read the journal, continue or replay." : canAdvanceStory() ? "Tap the scene to continue · Journal keeps your history." : "Watch the scene unfold…";
  $("#passage-count").hidden = title;
  $("#passage-count").textContent = `${Math.min(model.index + 1, model.total)} / ${model.total}`;
  audio.setPaused(paused);
  audio.setStage(audioStage(stage));
  renderTower();
  if (menu.open) renderJournal();
  storyAdapter.update(ready);
}

function renderJournal(): void {
  const actions: Line[] = [];
  if (model.state.stage === "climb" && game && !canonicalTower) {
    const tower = game.tower().state;
    for (let balcony = 1; balcony <= tower.checkpoint; balcony++) actions.push({kind:"action", speaker:"Bran", text:`Reached safe balcony ${balcony} of 5.`});
    if (tower.retries) actions.push({kind:"action", speaker:"Bran", text:`Retried the current exchange ${tower.retries} time${tower.retries === 1 ? "" : "s"}; earlier heard exchanges were kept.`});
  }
  const lines=[...model.state.journal,...actions,...(model.state.stage==="climb"?(canonicalTower ? tacticalTowerHistory(canonicalState.events) : EXCHANGES.slice(0,model.state.heard)):[])];
  const journalKey = JSON.stringify(lines);
  if (lastJournal === journalKey) return;
  lastJournal = journalKey;
  $("#journal-empty").hidden = lines.length > 0;
  $("#journal-lines").replaceChildren(...lines.map((line) => {
    const item = document.createElement("li");
    item.dataset.kind = line.kind;
    const speaker = document.createElement("strong"); speaker.textContent = line.kind === "speech" ? `${line.speaker} · speaking` : line.kind === "action" ? "Action" : "Narrator";
    const text = document.createElement("p"); text.textContent = line.text;
    item.append(speaker, text); return item;
  }));
}

function setPanel(panel: string): void {
  for (const name of ["pause", "help", "journal", "credits"]) $("#panel-" + name).hidden = name !== panel;
  document.querySelectorAll<HTMLButtonElement>("[data-panel]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.panel === panel)));
  $("#menu-title").textContent = ({ pause: "Your place is kept.", help: "Follow the story.", journal: "The journey, recorded.", credits: "Behind the story." } as Record<string, string>)[panel];
  renderJournal();
}

function openMenu(panel = "pause"): void {
  setPanel(panel);
  if (!menu.open) {
    restoreFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    clearControls();
    model.setPaused(true);
    storyAdapter.showDialog(menu);
  }
  render();
}
function closeMenu(): void {
  menu.close();
  model.setPaused(false);
  render();
  restoreFocus?.focus();
}
function begin(): void {
  if (!ready) return;
  model.start(); game?.reset(); render();
  $("#story-controls").focus();
}
function restart(startImmediately: boolean): void {
  if (!storyAdapter.reset(() => restart(startImmediately))) return;
  if (menu.open) menu.close();
  clearControls();
  model.restart();
  lastFragments = -1;
  lastJournal = "";
  if (startImmediately && ready) model.start();
  game?.reset(); render();
  $(startImmediately ? "#story-controls" : "#begin").focus();
}
function canAdvanceStory(): boolean {
  return canonicalTower && model.state.stage === "climb" ? tacticalTowerMode(canonicalState.battle, canonicalState.events) === "complete" : !!game?.canAdvance();
}
function advance(): void {
  if (!ready || menu.open || model.state.paused || !canAdvanceStory()) return;
  audio.advance();
  if (canonicalTower && model.state.stage === "climb") { model.completeClimb(); model.advance(); render(); }
  else game?.advance();
}


// Canvas touch input can suppress a compatibility click. The shared handler
// advances once on a deliberate release and keeps controls and gates separate.
installStoryTap(playfield, {
  canAdvance: () => ready && !menu.open && !model.state.paused && !["title", "ending"].includes(model.state.stage) && canAdvanceStory(),
  revision: () => `${model.state.stage}:${model.state.lineIndex}`,
  advance
});

$("#begin").addEventListener("click", begin);
$("#advance").addEventListener("click", advance);
$("#replay").addEventListener("click", () => restart(true));
$("#restart").addEventListener("click", () => restart(false));
$("#resume").addEventListener("click", closeMenu);
$("#menu-close").addEventListener("click", closeMenu);
$("#pause-open").addEventListener("click", () => openMenu());
$("#help-open").addEventListener("click", () => openMenu("help"));
$("#journal-open").addEventListener("click", () => towerView ? towerView.openJournal() : openMenu("journal"));
$("#ending-journal").addEventListener("click", () => openMenu("journal"));
$("#credits-open").addEventListener("click", () => openMenu("credits"));
$("#brand").addEventListener("click", (event) => { event.preventDefault(); openMenu(); });
$("#retry").addEventListener("click", () => location.reload());
menu.addEventListener("cancel", (event) => { event.preventDefault(); closeMenu(); });
document.querySelectorAll<HTMLButtonElement>("[data-panel]").forEach((button) => button.addEventListener("click", () => setPanel(button.dataset.panel!)));
reducedMotion.addEventListener("change", () => {
  game?.setReducedMotion(reducedMotion.checked); towerView?.refresh();
  document.body.classList.toggle("reduce-motion", reducedMotion.checked);
  try { localStorage.setItem("others-return-reduced-motion", String(reducedMotion.checked)); } catch { /* Preference is still applied for this play. */ }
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
const controlKeys:Record<string,Control>={a:"left",arrowleft:"left",d:"right",arrowright:"right"," ":"jump",w:"climb",arrowup:"climb",e:"listen"};
function setControl(control:Control,pressed:boolean):void {
  if(pressed&&(!ready||model.state.paused||model.state.stage!=="climb"))return;
  game?.setControl(control,pressed);
  const button=document.querySelector<HTMLButtonElement>(`[data-control="${control}"]`);
  button?.classList.toggle("holding",pressed);button?.setAttribute("aria-pressed",String(pressed));
}
function clearControls():void {game?.clearControls();document.querySelectorAll<HTMLButtonElement>("[data-control]").forEach(button=>{button.classList.remove("holding");button.setAttribute("aria-pressed","false");});}
document.querySelectorAll<HTMLButtonElement>("[data-control]").forEach(button=>{
  const control=button.dataset.control as Control;
  button.addEventListener("pointerdown",event=>{event.preventDefault();button.setPointerCapture(event.pointerId);setControl(control,true);});
  for(const name of ["pointerup","pointercancel","lostpointercapture","blur"])button.addEventListener(name,()=>setControl(control,false));
  button.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.stopPropagation();setControl(control,true);}});
  button.addEventListener("keyup",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.stopPropagation();setControl(control,false);}});
});
window.addEventListener("keydown",event=>{
  if (document.querySelector("#story-recovery-confirm[open]")) return;
  if(event.altKey||event.ctrlKey||event.metaKey)return;
  // Let an already-open native tower Journal/confirmation consume Escape.
  if(event.key==="Escape" && !menu.open && document.querySelector("dialog[open]")) return;
  if(event.key==="Escape"){if(!menu.open){event.preventDefault();openMenu();}return;}
  if(menu.open)return;
  if(canonicalTower && model.state.stage === "climb") return;
  const target=event.target instanceof Element?event.target:null;
  if(target?.closest("input,select,textarea,[contenteditable=true]"))return;
  if(model.state.stage==="climb"){
    const control=controlKeys[event.key.toLowerCase()];
    if(control){event.preventDefault();setControl(control,true);return;}
  }
  if(event.repeat)return;
  if(["Enter"," "].includes(event.key)&&target?.closest("button,a"))return;
  if(!["Enter"," ","ArrowRight"].includes(event.key))return;
  event.preventDefault();if(model.state.stage==="title")begin();else advance();
});
window.addEventListener("keyup",event=>{const control=controlKeys[event.key.toLowerCase()];if(control)setControl(control,false);});
window.addEventListener("blur",clearControls);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && ready && !["title", "ending"].includes(model.state.stage) && !menu.open) openMenu();
});
document.body.classList.toggle("reduce-motion", reducedMotion.checked);
function saveTowerCheckpoint() {
  // canonicalState is the last committed envelope; never persist movement previews from the live controller on Retry.
  const result = canonicalGuard.write(observed => canonicalWriter.save(canonicalState, {}, observed));
  storyAdapter.reportExternalSave(result, () => towerView?.showSaveResult(saveTowerCheckpoint()));
  return result;
}
function ensurePresentation(): void {
  const active = canonicalTower && model.state.stage === "climb";
  document.body.dataset.canonicalTowerActive = String(active);
  towerHost.hidden = !active;
  // Recovery remains available in Menu without covering playable grid cells.
  const checkpoint = $(".story-checkpoint");
  const checkpointHost = active ? $("#panel-pause") : playfield;
  if (checkpoint.parentElement !== checkpointHost) checkpointHost.append(checkpoint);
  if (active) {
    document.body.dataset.povRelease = "true";
    if (!towerView) {
      game?.destroy(); game = null; ready = true;
      model.setHeard(canonicalState.events.heard);
      if (canonicalState.events.heard === 3) model.completeClimb();
      towerView = mountTacticalTower(towerHost, {
        battle: canonicalState.battle, events: canonicalState.events, initialSaveWarning: canonicalWriter.warning,
        reducedMotion: () => reducedMotion.checked, paused: () => model.state.paused,
        commit(battle, events) {
          try {
            canonicalState = updateCanonicalTower(canonicalState, battle, events);
            return saveTowerCheckpoint();
          }
          catch { return {ok: false, message: "The tower state could not be saved safely. Existing saves are untouched."}; }
        },
        progress(events) { model.setHeard(events.heard); if (events.heard === 3) model.completeClimb(); render(); },
        continueStory: advance
      });
    }
    towerView.refresh(); return;
  }
  if (towerView) { towerView.destroy(); towerView = null; }
  if (game || sceneStarting || disposed) return;
  sceneStarting = true; ready = false;
  try {
    game = createSecretsGame("secrets-canvas", model, render, (loaded: boolean, error?: string) => {
      ready = loaded;
      $<HTMLButtonElement>("#begin").disabled = !loaded;
      $("#asset-state").textContent = error ? "The scene needs a reload." : loaded ? "The chapter is ready." : "Preparing Winterfell…";
      $("#resource-error").hidden = !error; $("#resource-message").textContent = error ?? "";
      game?.setReducedMotion(reducedMotion.checked); render();
      if (!storyAdapter.integrated && loaded && model.state.stage === "title" && !menu.open && document.activeElement === document.body) $("#begin").focus();
    });
    game.setReducedMotion(reducedMotion.checked);
  } catch (error) {
    $("#resource-error").hidden = false;
    $("#resource-message").textContent = error instanceof Error ? error.message : "Please reload to try again.";
    $("#asset-state").textContent = "The scene needs a reload.";
  } finally { sceneStarting = false; }
}
render();
function cleanup(): void {
  if (disposed) return;
  disposed = true;
  storyAdapter.destroy(); audio.destroy(); towerView?.destroy(); game?.destroy();
}
window.addEventListener("beforeunload", cleanup, { once: true });
window.addEventListener("pagehide", cleanup, { once: true });
// A back/forward-cache restore can revive the DOM after pagehide destroyed Phaser.
// Reload reconstructs the validated passage checkpoint rather than retaining a dead scene.
window.addEventListener("pageshow", (event: PageTransitionEvent) => {
  if (event.persisted && disposed) location.reload();
});
