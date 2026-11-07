import { STORY_BACK, STORY_CONTENT, STORY_NEXT, type StoryChapter } from "./bridge";
import { loadStorySave, saveStoryGame, type StorySaveStorage, type StoryLoadResult, type StorySaveResult } from "./persistence";
import { CLIMB_INDEX } from "../got-secrets/story";
import "./adapter.css";

interface ChapterModel {
  readonly index: number;
  readonly total: number;
  readonly state: { paused: boolean };
  restore(index: number): void;
}
export interface StoryAdapterPersistence {
  load(): StoryLoadResult;
  save(passageIndex: number, options: { replaceInvalid?: boolean }): StorySaveResult;
  reset?(): void;
  climbResumeMessage?: string;
  climbSaveMessage?: string;
}
interface AdapterOptions { chapter: StoryChapter; model: ChapterModel; restart(): void; persistence?: StoryAdapterPersistence }
export interface StoryAdapter {
  readonly integrated: boolean;
  update(ready: boolean): void;
  /** Explicit replay/restart may replace an invalid save only after confirmation. */
  reset(): boolean;
  showDialog(dialog: HTMLDialogElement): void;
  destroy(): void;
}

export function installStoryAdapter({ chapter, model, restart, persistence }: AdapterOptions): StoryAdapter {
  let integrated = false;
  try { integrated = new URLSearchParams(location.search).get("integrated") === "1" &&
    window.parent !== window && location.origin !== "null" && window.parent.location.origin === location.origin; }
  catch { /* A foreign-origin frame is never trusted as the game host. */ }
  document.body.classList.toggle("story-embedded", integrated);
  const storage: StorySaveStorage = {
    getItem: key => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
    removeItem: key => window.localStorage.removeItem(key)
  };
  const banner = document.createElement("section");
  banner.className = "story-checkpoint";
  banner.setAttribute("aria-label", "Chapter checkpoint");
  const status = document.createElement("p");
  status.id = "story-save-status"; status.setAttribute("role", "status");
  const retry = document.createElement("button");
  retry.type = "button"; retry.textContent = "Retry saving"; retry.hidden = true;
  const replace = document.createElement("button");
  replace.type = "button"; replace.textContent = "Replace saved chapter and restart"; replace.hidden = true;
  banner.append(status, retry, replace);
  document.querySelector(".masthead")!.after(banner);
  const load = () => persistence ? persistence.load() : loadStorySave(storage, chapter);
  const loaded = load();
  let unread = loaded.status === "unavailable";
  let blocked = loaded.status === "invalid" || unread;
  let replaceInvalid = false;
  let disposed = false;
  let completionSent = false;
  let ready = false;
  let frame = 0;
  let lastHeight = 0;
  if (loaded.status === "valid") {
    model.restore(loaded.checkpoint.passageIndex);
    status.textContent = model.index === -1 ? "Chapter ready. Progress saves in this browser." :
      chapter === "secrets" && model.index === CLIMB_INDEX ?
        (persistence?.climbResumeMessage ?? "Resumed at the tower. Climbing and listening restart from the ground after reload; no partial exchanges are saved.") :
        "Resumed your saved chapter passage. Progress saves in this browser.";
  } else if (loaded.status === "missing") status.textContent = "Chapter progress saves in this browser. Other campaign saves are kept separate.";
  else status.textContent = loaded.message;
  replace.hidden = !blocked;
  retry.hidden = !unread;
  if (unread) retry.textContent = "Retry loading saved place";
  let lastIndex = model.index;
  const ending = document.querySelector<HTMLElement>("#ending-overlay")!;
  const nextHref = chapter === "wolves" ? "./winterfell-secrets.html" : "./got-game.html?encounter=1";
  let next = ending.querySelector<HTMLAnchorElement>(`a[href="${nextHref}"]`);
  if (!next) {
    next = document.createElement("a"); next.className = "quiet"; next.href = nextHref;
    next.textContent = "Continue to tactical encounters →";
    ending.querySelector(".ending-actions")!.append(next);
  }
  next.id = "story-continue";

  function post(type: "got-story-height" | "got-story-complete" | "got-story-navigate", extra: object): void {
    if (!integrated || disposed) return;
    window.parent.postMessage({ type, version: 1, chapter, contentId: STORY_CONTENT[chapter], ...extra }, location.origin);
  }
  function scheduleHeight(): void {
    if (!integrated || disposed || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (disposed) return;
      // Measure content rather than viewport height so an iframe can shrink after closing panels.
      const shell = document.querySelector<HTMLElement>(".prologue-shell")!;
      const rect = shell.getBoundingClientRect();
      const height = Math.max(480, Math.min(4000, Math.ceil(rect.top + window.scrollY + shell.scrollHeight + 24)));
      if (height !== lastHeight) { lastHeight = height; post("got-story-height", { height }); }
    });
  }
  function persist(): void {
    if (blocked) return;
    const result = persistence ? persistence.save(model.index, { replaceInvalid }) : saveStoryGame(storage, chapter, model.index, { replaceInvalid });
    if (result.ok) {
      replaceInvalid = false;
      status.textContent = chapter === "secrets" && model.index === CLIMB_INDEX ?
        (persistence?.climbSaveMessage ?? "Tower passage saved. Balconies and heard exchanges last for this visit; reload restarts this climb and conversation.") :
        "Chapter passage saved in this browser. Tactical progress is unchanged.";
      retry.hidden = true; replace.hidden = true;
    } else {
      status.textContent = result.message;
      blocked = load().status === "invalid" && !replaceInvalid;
      retry.hidden = blocked; replace.hidden = !blocked;
    }
    scheduleHeight();
  }
  function onRetry(): void {
    if (unread) { location.reload(); return; }
    persist();
  }
  function onReplace(): void { restart(); }
  retry.addEventListener("click", onRetry);
  replace.addEventListener("click", onReplace);
  function onNext(event: MouseEvent): void {
    if (!ready || model.index !== model.total || model.state.paused || completionSent) { event.preventDefault(); return; }
    if (!integrated) return;
    event.preventDefault();
    completionSent = true;
    next!.setAttribute("aria-disabled", "true");
    post("got-story-complete", { target: STORY_NEXT[chapter] });
  }
  next.addEventListener("click", onNext);
  const backHref = chapter === "wolves" ? "./the-others-return.html" : "./wolves-of-winterfell.html";
  const backLinks = [...document.querySelectorAll<HTMLAnchorElement>(`a[href="${backHref}"]`)];
  function onBack(event: MouseEvent): void {
    if (!integrated) return;
    event.preventDefault(); post("got-story-navigate", { target: STORY_BACK[chapter] });
  }
  backLinks.forEach(link => link.addEventListener("click", onBack));
  const observer = integrated && typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleHeight) : null;
  observer?.observe(document.querySelector(".prologue-shell")!);
  window.addEventListener("resize", scheduleHeight);
  scheduleHeight();
  return {
    integrated,
    update(isReady) {
      if (disposed) return;
      ready = isReady;
      if (model.index !== model.total) completionSent = false;
      next!.setAttribute("aria-disabled", String(!ready || model.index !== model.total || model.state.paused || completionSent));
      if (ready && model.index !== lastIndex) { lastIndex = model.index; persist(); }
      scheduleHeight();
    },
    reset() {
      if (blocked && !window.confirm("Replace this chapter's saved place and restart? Other chapter and tactical saves will not change.")) return false;
      if (blocked) { blocked = false; unread = false; replaceInvalid = true; retry.textContent = "Retry saving"; }
      persistence?.reset?.();
      completionSent = false;
      lastIndex = Number.NaN; // Explicit replay/reset also records title when already there.
      return true;
    },
    showDialog(dialog) {
      if (integrated) {
        try {
          window.frameElement?.scrollIntoView({ block: "start", inline: "nearest", behavior: "instant" });
          dialog.style.setProperty("--prologue-host-height", `${Math.max(200, Math.min(window.innerHeight, window.parent.innerHeight))}px`);
          dialog.classList.add("integrated-dialog");
        } catch { /* Retain normal native dialog positioning if the host disappears. */ }
      }
      dialog.showModal();
    },
    destroy() {
      if (disposed) return;
      disposed = true; observer?.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener("resize", scheduleHeight);
      retry.removeEventListener("click", onRetry); replace.removeEventListener("click", onReplace);
      next!.removeEventListener("click", onNext);
      backLinks.forEach(link => link.removeEventListener("click", onBack));
    }
  };
}
