/** Repository-owned chapter routes and content IDs, never selected by saved data. */
export type StoryChapter = "wolves" | "secrets";
export const STORY_CONTENT = {
  wolves: "wolves-of-winterfell-61166d2-v1",
  secrets: "winterfell-secrets-61166d2-v1"
} as const;
export const SECRETS_DIRECTED_SAVE_KEY = "got-story:secrets-directed:save:v1";
export const SECRETS_DIRECTED_CONTENT = "winterfell-secrets-directed-v1";
export const STORY_NEXT = { wolves: "secrets", secrets: "tactics" } as const;
export const STORY_BACK = { wolves: "prologue", secrets: "wolves" } as const;
export type StoryMessage =
  | { type: "complete"; target: "secrets" | "tactics" }
  | { type: "navigate"; target: "prologue" | "wolves" }
  | { type: "height"; height: number };

/** Call only for the currently mounted chapter iframe; stale/foreign senders are ignored. */
export function readStoryMessage(
  event: { origin: string; source: unknown; data: unknown },
  expectedSource: unknown,
  expectedOrigin: string,
  expectedChapter: StoryChapter
): StoryMessage | undefined {
  if (!expectedSource || expectedOrigin === "null" || event.source !== expectedSource || event.origin !== expectedOrigin) return;
  const value = event.data;
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) return;
  const message = value as Record<string, unknown>;
  const keys = Reflect.ownKeys(message);
  const required = ["type", "version", "chapter", "contentId"];
  if (!required.every(key => Object.hasOwn(message, key)) || message.version !== 1 ||
      message.chapter !== expectedChapter || message.contentId !== STORY_CONTENT[expectedChapter]) return;
  if (keys.length !== 5) return;
  if (message.type === "got-story-complete" && Object.hasOwn(message, "target") && message.target === STORY_NEXT[expectedChapter])
    return { type: "complete", target: STORY_NEXT[expectedChapter] };
  if (message.type === "got-story-navigate" && Object.hasOwn(message, "target") && message.target === STORY_BACK[expectedChapter])
    return { type: "navigate", target: STORY_BACK[expectedChapter] };
  if (message.type === "got-story-height" && Object.hasOwn(message, "height") &&
      typeof message.height === "number" && Number.isFinite(message.height) && message.height >= 320 && message.height <= 4000)
    return { type: "height", height: Math.ceil(message.height) };
}
