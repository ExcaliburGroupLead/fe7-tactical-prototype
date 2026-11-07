import { installStoryAdapter } from "../got-story/adapter";
import { WolvesModel } from "./model";
import { createWolvesGame } from "./scene";
import { PrologueAudio } from "../got-prologue/audio";
import type { Stage } from "./story";
import "../got-prologue/styles.css";
import "./styles.css";
import "../got-story/styles.css";

document.body.classList.add("wolves-chapter", "story-screen");

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <a class="skip-link" href="#story-controls">Skip to story controls</a>
  <div class="prologue-shell">
    <header class="masthead">
      <a class="wordmark" href="#" aria-label="The Wolves of Winterfell, chapter one" id="brand"><span class="mark" aria-hidden="true">✦</span><span>THE WOLVES OF<br class="mobile-title-break"> WINTERFELL<small>BRAN I / CHAPTER I</small></span></a>
      <nav class="top-controls" aria-label="Story controls"><button type="button" id="sound-toggle" aria-pressed="false">Sound off</button><button type="button" id="journal-open">Journal</button><button type="button" id="pause-open" aria-label="Pause and open menu"><span aria-hidden="true">Ⅱ</span> <span>Menu</span></button></nav>
    </header>
    <main class="story-layout">
      <div class="scene-column">
        <div class="scene-heading"><span id="chapter-label">CHAPTER I</span><span class="location"><span aria-hidden="true">◇</span> <span id="location-label">THE NORTH</span></span></div>
        <section class="playfield" aria-label="The North" id="scene-region">
          <div id="wolves-canvas" aria-label="The North. Characters move with the story. Click or tap the scene to continue; the journal keeps earlier passages."></div>
          <div class="scene-vignette" aria-hidden="true"></div>
          <div class="scene-caption" id="scene-caption" aria-hidden="true">THE NORTH</div>
          <section class="title-overlay" id="title-overlay" aria-labelledby="title-heading">
            <p class="eyebrow">HOUSE STARK</p><div class="title-rule" aria-hidden="true"></div>
            <h1 id="title-heading">The Wolves<br><em>of Winterfell</em></h1>
            <p class="title-intro">A boy witnesses his father's duty.<br>On the road home, six lives wait in the snow.</p>
            <button class="primary begin" id="begin" type="button" disabled>Follow Bran <span aria-hidden="true">→</span></button>
            <p class="asset-state" id="asset-state" role="status">Preparing the North…</p>
            <p class="title-footnote">Tap the scene to continue · Journal keeps your history</p>
          </section>
          <section class="ending-overlay" id="ending-overlay" aria-labelledby="ending-heading" hidden>
            <p class="eyebrow">CHAPTER I COMPLETE</p><div class="title-rule" aria-hidden="true"></div>
            <h2 id="ending-heading">The pack<br><em>comes home.</em></h2>
            <p>Six children. Six companions.<br>A promise to raise them together.</p>
            <dl class="pup-pairings" aria-label="The six Stark children and their direwolves"><div><dt>Robb</dt><dd>Grey Wind</dd></div><div><dt>Sansa</dt><dd>Lady</dd></div><div><dt>Arya</dt><dd>Nymeria</dd></div><div><dt>Bran</dt><dd>Unnamed <small>later Summer</small></dd></div><div><dt>Rickon</dt><dd>Shaggydog</dd></div><div><dt>Jon</dt><dd>Ghost</dd></div></dl><p class="pairing-note">Names are shown for reference. Bran's pup is not yet named.</p>
            <div class="ending-actions"><button class="primary" id="replay" type="button">Replay chapter <span aria-hidden="true">↻</span></button><button class="quiet" id="ending-journal" type="button">Read the journal</button><a class="quiet" href="./the-others-return.html">Back to the prologue</a><a class="quiet" href="./winterfell-secrets.html" aria-label="Continue to Winterfell Secrets">Chapter II <span aria-hidden="true">→</span></a></div>
          </section>
          <div class="resource-error" id="resource-error" role="alert" hidden><p>The chapter could not be opened.</p><span id="resource-message"></span><button type="button" class="primary" id="retry">Reload scene</button></div>
        </section>
        <section class="dialogue-ribbon" id="story-controls" aria-label="Current dialogue" tabindex="-1" data-kind="narration">
          <div class="dialogue-portrait" id="dialogue-portrait" hidden><img id="portrait-image" alt=""><span class="portrait-source" id="portrait-source">Character sheet</span></div>
          <div class="speaker-block"><span class="eyebrow" id="dialogue-kind">YOUR STORY</span><h2 id="speaker-name">The North</h2><span class="speaker-line" aria-hidden="true"></span></div>
          <p class="dialogue-text" id="dialogue-text" aria-live="polite" aria-atomic="true">Bran rides with his father to witness a sentence. The road home will bring a discovery.</p>
          <div class="story-navigation" id="story-navigation" role="group" aria-label="Story navigation" hidden>
            <button type="button" class="advance-button" id="advance">Next <span aria-hidden="true">→</span><small>TAP THE SCENE</small></button>
          </div>
        </section>
      </div>
      <aside class="story-rail" aria-label="Current chapter">
        <div class="rail-top"><p class="eyebrow">HOUSE STARK</p><p class="act-count" id="act-count">I <span>/ V</span></p></div>
        <div class="chapter-track" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="chapter-copy"><p class="eyebrow">IN THIS CHAPTER</p><h2 id="scene-title">The North</h2><p class="actor-label" id="actor-label">A story of House Stark</p></div>
        <div class="rail-bottom"><p id="control-hint">Follow Bran to begin.</p><p class="passage-count" id="passage-count" aria-label="Story progress" hidden></p><button type="button" class="text-control" id="help-open">Story controls <span aria-hidden="true">↗</span></button></div>
      </aside>
    </main>
    <footer class="page-footer"><span>WINTER IS COMING. A PACK BEGINS.</span><button class="text-control" id="credits-open" type="button">About this adaptation</button></footer>
    <p class="sr-only" id="ui-announcement" role="status" aria-live="polite"></p>
  </div>
  <dialog id="menu-dialog" aria-labelledby="menu-title">
    <div class="menu-heading"><div><p class="eyebrow">THE WOLVES OF WINTERFELL</p><h2 id="menu-title">Your place is kept.</h2></div><button type="button" class="close-menu" id="menu-close" aria-label="Close menu and resume">×</button></div>
    <nav class="menu-tabs" aria-label="Menu sections"><button type="button" data-panel="pause">Pause</button><button type="button" data-panel="help">Controls</button><button type="button" data-panel="journal">Journal</button><button type="button" data-panel="credits">About</button></nav>
    <div id="panel-pause" class="menu-panel"><p>The chapter will wait for you.</p><button class="primary" type="button" id="resume">Return to the story <span aria-hidden="true">→</span></button><label class="motion-setting"><input type="checkbox" id="reduced-motion"> Reduce motion and flashes</label><button class="text-control restart-control" type="button" id="restart">Restart from the beginning</button></div>
    <div id="panel-help" class="menu-panel" hidden><h3>The story moves with you.</h3><p>Read each passage and watch the characters respond. Click or tap anywhere on the scene or dialogue to continue, or select Next. Menus and other controls do not advance the story. Earlier passages stay in the journal; the story only moves forward.</p><dl class="control-list"><div><dt>Next passage</dt><dd>Right arrow, Enter or Space</dd></div><div><dt>Pause / resume</dt><dd>Escape</dd></div></dl><p>The dialogue and controls stay over the scene. Characters travel and act automatically with the text. Open Journal for previous conversations and actions, or restart explicitly from the menu.</p><p class="small-note">The journal records the story. Sound is optional, and reduced motion is available in the menu.</p></div>
    <div id="panel-journal" class="menu-panel" hidden><h3>A record of the journey.</h3><p id="journal-empty">Your account begins when you follow Bran.</p><ol id="journal-lines" class="journal-lines"></ol></div>
    <div id="panel-credits" class="menu-panel" hidden><h3>A wolf for each child.</h3><p>An original directed adaptation of Bran's first chapter in <em>A Game of Thrones</em> by George R. R. Martin. Narration and dialogue are newly written for this scene.</p><p>The chapter follows Ned's judgment, the dead direwolf and antler, Jon's appeal for five pups, and the discovery of the separate white sixth pup. The execution is conveyed without graphic detail.</p><p>The Winterfell homecoming brings the six pairings together in a compressed scene. Later names are shown for reference; Bran's pup remains unnamed here and is called Summer later.</p><p>Scenery, characters and animated poses use the project's simplified pixel style. The earlier story and its artwork credits are available in <a href="./the-others-return.html">The Others Return</a>.</p><p class="small-note">Ambient wind and story tones are synthesized locally. No external audio recording is used.</p></div>
  </dialog>`;

const model = new WolvesModel();
const audio = new PrologueAudio();
let game: ReturnType<typeof createWolvesGame> | null = null;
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
const storyAdapter = installStoryAdapter({ chapter: "wolves", model, restart: () => restart(false) });
playfield.append($(".story-checkpoint"));


// Faces are deterministic crops of the existing character sheets, mapped only to authored speech.
const portraits: Readonly<Record<string, string>> = {
  "Eddard Stark": new URL("../../assets/got-book-one/dialogue-portraits/eddard.png", import.meta.url).href,
  "Jon Snow": new URL("../../assets/got-book-one/dialogue-portraits/jon.png", import.meta.url).href,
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
  if (["title", "judgment", "sentence", "lesson"].includes(stage)) return 1;
  if (stage === "road") return 2;
  if (["discovery", "antler"].includes(stage)) return 3;
  if (["plea", "promise"].includes(stage)) return 4;
  return 5;
}

function audioStage(stage: Stage): "warning" | "approach" | "discovery" | "ending" {
  if (stage === "ending") return "ending";
  if (stage === "road") return "approach";
  if (["title", "judgment", "sentence", "lesson"].includes(stage)) return "warning";
  return "discovery";
}

function render(): void {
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
  $("#actor-label").textContent = title ? "A story of House Stark" : ending ? "The children and their wolves" : `Following ${actor}`;
  const chapter = chapterNumber(stage);
  $("#act-count").innerHTML = `${["I", "II", "III", "IV", "V"][chapter - 1]} <span>/ V</span>`;
  document.querySelectorAll(".chapter-track i").forEach((pip, index) => pip.classList.toggle("reached", index < chapter));
  const line = model.line;
  const lineKey = `${stage}|${line?.kind}|${line?.speaker}|${line?.text}`;
  if (lastDialogue !== lineKey) {
    lastDialogue = lineKey;
    const speaking = line?.kind === "speech";
    $("#story-controls").dataset.kind = speaking ? "speech" : "narration";
    renderPortrait(speaking ? line.speaker : null);
    $("#dialogue-kind").textContent = speaking ? "SPEAKING" : "NARRATION";
    $("#speaker-name").textContent = speaking ? line.speaker : "Narrator";
    $("#dialogue-text").textContent = line?.text ?? (title ? "Bran rides with his father to witness a sentence. The road home will bring a discovery." : ending ? "The children have given their word. The wolves have a home." : model.beat.title + ".");
  }
  $("#story-navigation").hidden = title || ending;
  $("#story-controls").hidden = title || ending;
  $<HTMLButtonElement>("#advance").disabled = !ready || paused || !game?.canAdvance();
  $("#control-hint").textContent = title ? "Follow Bran to begin." : ending ? "The chapter is complete. Read the journal, continue or replay." : game?.canAdvance() ? "Tap the scene to continue · Journal keeps your history." : "Watch the scene unfold…";
  $("#passage-count").hidden = title;
  $("#passage-count").textContent = `${Math.min(model.index + 1, model.total)} / ${model.total}`;
  audio.setPaused(paused);
  audio.setStage(audioStage(stage));
  if (menu.open) renderJournal();
  storyAdapter.update(ready);
}

function renderJournal(): void {
  const journalKey = JSON.stringify(model.state.journal);
  if (lastJournal === journalKey) return;
  lastJournal = journalKey;
  $("#journal-empty").hidden = model.state.journal.length > 0;
  $("#journal-lines").replaceChildren(...model.state.journal.map((line) => {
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
  if (!storyAdapter.reset()) return;
  if (menu.open) menu.close();
  model.restart();
  lastJournal = "";
  if (startImmediately && ready) model.start();
  game?.reset(); render();
  $(startImmediately ? "#story-controls" : "#begin").focus();
}
function advance(): void { if (ready && !menu.open && !model.state.paused && game?.canAdvance()) { audio.advance(); game.advance(); } }


// Native clicks/taps on scenery or dialogue advance exactly once. Interactive UI,
// text selection, menus, title/ending screens and unfinished actions never do.
playfield.addEventListener("click", (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (event.defaultPrevented || event.button !== 0 || !target || menu.open ||
    ["title", "ending"].includes(model.state.stage) ||
    target.closest("button, a, input, select, textarea, summary, dialog, [role=button], [contenteditable], .story-checkpoint, #tower-controls") ||
    window.getSelection()?.toString()) return;
  advance();
});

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
menu.addEventListener("cancel", (event) => { event.preventDefault(); closeMenu(); });
document.querySelectorAll<HTMLButtonElement>("[data-panel]").forEach((button) => button.addEventListener("click", () => setPanel(button.dataset.panel!)));
reducedMotion.addEventListener("change", () => {
  game?.setReducedMotion(reducedMotion.checked);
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
window.addEventListener("keydown", (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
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
document.addEventListener("visibilitychange", () => {
  if (document.hidden && ready && !["title", "ending"].includes(model.state.stage) && !menu.open) openMenu();
});
document.body.classList.toggle("reduce-motion", reducedMotion.checked);
render();
try {
  game = createWolvesGame("wolves-canvas", model, render, (loaded: boolean, error?: string) => {
    ready = loaded;
    $<HTMLButtonElement>("#begin").disabled = !loaded;
    $("#asset-state").textContent = error ? "The scene needs a reload." : loaded ? "The chapter is ready." : "Preparing the North…";
    $("#resource-error").hidden = !error;
    $("#resource-message").textContent = error ?? "";
    game?.setReducedMotion(reducedMotion.checked);
    render();
    if (!storyAdapter.integrated && loaded && model.state.stage === "title" && !menu.open && document.activeElement === document.body) $("#begin").focus();
  });
  game.setReducedMotion(reducedMotion.checked);
} catch (error) {
  $("#resource-error").hidden = false;
  $("#resource-message").textContent = error instanceof Error ? error.message : "Please reload to try again.";
  $("#asset-state").textContent = "The scene needs a reload.";
}
let disposed = false;
function cleanup(): void {
  if (disposed) return;
  disposed = true;
  storyAdapter.destroy(); audio.destroy(); game?.destroy();
}
window.addEventListener("beforeunload", cleanup, { once: true });
window.addEventListener("pagehide", cleanup, { once: true });
// A back/forward-cache restore can revive the DOM after pagehide destroyed Phaser.
// Reload reconstructs the validated passage checkpoint rather than retaining a dead scene.
window.addEventListener("pageshow", (event: PageTransitionEvent) => {
  if (event.persisted && disposed) location.reload();
});
