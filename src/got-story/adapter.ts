import { createCheckpointGuard, STALE_CHECKPOINT } from "./checkpointGuard";
import { STORY_BACK, STORY_CONTENT, STORY_NEXT, type StoryChapter } from "./bridge";
import { STORY_SAVE_KEYS, loadStorySave, saveStoryGame, type StorySaveStorage, type StoryLoadResult, type StorySaveResult } from "./persistence";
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
  matches(): boolean;
  observeUnread(): boolean;
  climbResumeMessage?: string;
  climbSaveMessage?: string;
}
interface AdapterOptions { chapter: StoryChapter; model: ChapterModel; restart(): void; persistence?: StoryAdapterPersistence }
export interface StoryAdapter {
  readonly integrated: boolean;
  update(ready: boolean): void;
  /** Explicit replay/restart may replace an invalid save only after confirmation. */
  reset(resume: () => void): boolean;
  noteSaveConflict(): void;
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
  const confirmation = document.createElement("dialog");
  confirmation.id = "story-recovery-confirm";
  confirmation.setAttribute("aria-labelledby", "story-recovery-title");
  confirmation.setAttribute("aria-describedby", "story-recovery-description");
  confirmation.innerHTML = `<h2 id="story-recovery-title">Replace this chapter's saved place and restart?</h2>
    <p id="story-recovery-description">Other chapter and tactical saves will not change.</p>
    <div class="checkpoint-actions"><button type="button" autofocus id="story-recovery-cancel">Cancel</button>
    <button type="button" id="story-recovery-replace">Replace checkpoint</button></div>`;
  document.body.append(confirmation);
  let pendingRestart: (() => void) | undefined;
  const guard = createCheckpointGuard(storage, STORY_SAVE_KEYS[chapter]);
  const loaded = persistence ? persistence.load() : guard.load(observed => loadStorySave(observed, chapter));
  const matches = () => persistence ? persistence.matches() : guard.matches();
  let stale = false;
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
  function noteSaveConflict(): void {
    stale = true; status.textContent = STALE_CHECKPOINT;
    const menu = document.querySelector<HTMLDialogElement>("#menu-dialog");
    const menuPanel = menu?.querySelector<HTMLElement>("#panel-pause");
    if (menuPanel && !menuPanel.contains(banner)) {
      let fallback = menuPanel.querySelector<HTMLButtonElement>("[data-checkpoint-fallback]");
      if (!fallback) {
        fallback = document.createElement("button"); fallback.type = "button";
        fallback.dataset.checkpointFallback = "true"; fallback.textContent = "Reload saved progress";
        fallback.addEventListener("click", onRetry); menuPanel.append(fallback);
      }
    }
    retry.textContent = "Reload saved progress"; retry.hidden = false; replace.hidden = true;
    scheduleHeight();
  }
  function persist(): void {
    if (blocked || stale) return;
    const result = persistence ? persistence.save(model.index, { replaceInvalid }) :
      guard.write(observed => saveStoryGame(observed, chapter, model.index, { replaceInvalid }));
    if (result.ok) {
      replaceInvalid = false;
      status.textContent = chapter === "secrets" && model.index === CLIMB_INDEX ?
        (persistence?.climbSaveMessage ?? "Tower passage saved. Balconies and heard exchanges last for this visit; reload restarts this climb and conversation.") :
        "Chapter passage saved in this browser. Tactical progress is unchanged.";
      retry.hidden = true; replace.hidden = true;
    } else {
      status.textContent = result.message;
      if (result.message === STALE_CHECKPOINT) { noteSaveConflict(); return; }
      retry.hidden = false; replace.hidden = true;
    }
    scheduleHeight();
  }
  function onRetry(): void {
    if (unread || stale) { location.reload(); return; }
    persist();
  }
  function onReplace(): void { restart(); }
  // Keep the page event loop alive so cross-document storage updates are
  // visible at confirmation time; native window.confirm can pause delivery.
  confirmation.querySelector("#story-recovery-cancel")!.addEventListener("click", () => { pendingRestart = undefined; confirmation.close(); });
  confirmation.addEventListener("cancel", () => { pendingRestart = undefined; });
  confirmation.querySelector("#story-recovery-replace")!.addEventListener("click", () => {
    const resume = pendingRestart; pendingRestart = undefined; confirmation.close();
    if (!resume) return;
    if (!matches()) { noteSaveConflict(); return; }
    blocked = false; unread = false; replaceInvalid = true; retry.textContent = "Retry saving";
    resume();
  });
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
      if (stale && document.querySelector("#panel-pause")?.contains(banner)) document.querySelector("[data-checkpoint-fallback]")?.remove();
      if (ready && model.index !== lastIndex) { lastIndex = model.index; persist(); }
      scheduleHeight();
    },
    noteSaveConflict,
    reset(resume) {
      if (stale || (!unread && !matches())) { noteSaveConflict(); return false; }
      if (unread && !(persistence ? persistence.observeUnread() : guard.observeUnread())) { noteSaveConflict(); return false; }
      if (!matches()) { noteSaveConflict(); return false; }
      if (blocked) {
        pendingRestart = resume;
        if (!confirmation.open) this.showDialog(confirmation);
        return false;
      }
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
      document.querySelector("[data-checkpoint-fallback]")?.remove();
      pendingRestart = undefined; confirmation.remove();
      next!.removeEventListener("click", onNext);
      backLinks.forEach(link => link.removeEventListener("click", onBack));
    }
  };
}
