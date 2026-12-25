import { CAST, PASSAGES, nextPassage, visibleHistory } from "./story";
import "./style.css";
import nedSprite from "../../../assets/got-book-one/pixel-sprites/simplified-v02/native/eddard_stark.png";
import jaimeSprite from "../../../assets/got-book-one/pixel-sprites/simplified-v02/native/jaime_lannister.png";
import horseSprite from "../../../assets/got-book-one/prologue/art/horse_black.png";
import nedPortrait from "../../../assets/got-book-one/dialogue-portraits/eddard.png";
import jaimePortrait from "../../../assets/got-book-one/dialogue-portraits/jaime.png";

function node<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}
const review = node<HTMLElement>("review");
const shot = node<HTMLElement>("shot");
const exchange = node<HTMLElement>("exchange");
const portrait = node<HTMLImageElement>("portrait");
const next = node<HTMLButtonElement>("next");
const journalOpen = node<HTMLButtonElement>("journal-open");
const journal = node<HTMLDialogElement>("journal");
const caption = node<HTMLElement>("scene-caption");
const faces = {eddard:nedPortrait, jaime:jaimePortrait};
node<HTMLImageElement>("ned").src = nedSprite;
node<HTMLImageElement>("jaime").src = jaimeSprite;
node<HTMLImageElement>("horse").src = horseSprite;
let index = 0;

function render() {
  const passage = PASSAGES[index];
  review.dataset.passage = String(index);
  if (passage) {
    shot.dataset.shot = passage.shot;
    caption.textContent = passage.caption;
    exchange.dataset.kind = passage.kind;
    node("speaker").textContent = passage.kind === "speech" ? CAST[passage.speaker] + " · adapted dialogue" : "Narration";
    portrait.hidden = passage.kind !== "speech";
    if (passage.kind === "speech") {
      portrait.src = faces[passage.speaker]; portrait.alt = CAST[passage.speaker];
    } else {
      portrait.removeAttribute("src"); portrait.alt = "";
    }
    node("line").textContent = passage.text;
    node("progress").textContent = `${index+1} / ${PASSAGES.length}`;
    next.textContent = index === PASSAGES.length-1 ? "Finish scene" : "Next";
  } else {
    exchange.dataset.kind = "narration"; portrait.hidden = true;
    portrait.removeAttribute("src"); portrait.alt = "";
    node("speaker").textContent = "Scene complete";
    node("line").textContent = "Private preview finished. No campaign progression, combat result or save was changed.";
    node("progress").textContent = "Complete";
    next.hidden = true;
    journalOpen.focus();
  }
}

function advance() {
  if (journal.open || index >= PASSAGES.length) return;
  index = nextPassage(index); render();
}

function openJournal() {
  const history = node<HTMLOListElement>("history");
  history.replaceChildren();
  for (const passage of visibleHistory(index)) {
    const entry = document.createElement("li");
    const label = document.createElement("strong");
    label.textContent = passage.kind === "speech" ? CAST[passage.speaker] + " · adapted dialogue" : "Narration";
    const body = document.createElement("p"); body.textContent = passage.text;
    entry.append(label,body); history.append(entry);
  }
  if (!journal.open) journal.showModal();
}
next.addEventListener("click",advance);
journalOpen.addEventListener("click",openJournal);
node("journal-close").addEventListener("click",()=>journal.close());

// Non-controls anywhere on the review advance one passage. Journal is modal;
// clicking its contents, opening or closing it cannot advance the scene.
document.addEventListener("click", event => {
  if (journal.open || event.defaultPrevented ||
    (event.target as Element | null)?.closest("button,dialog,a,input,select,textarea,label")) return;
  advance();
});
document.addEventListener("keydown", event => {
  if (journal.open || event.defaultPrevented || event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
  if ((event.target as Element | null)?.closest("button,a,input,select,textarea")) return;
  event.preventDefault(); advance();
});
render();
