import { TUTORIAL_CONTENT_ID } from "../got-prologue/tutorial";
export const PROLOGUE_BRIDGE_CONTENT = TUTORIAL_CONTENT_ID;
export type PrologueMessage = { type: "complete" } | { type: "height"; height: number };

/** Only the current same-origin scene can request its own handoff or resize. */
export function readPrologueMessage(
  event: { origin: string; source: unknown; data: unknown },
  expectedSource: unknown,
  expectedOrigin: string,
  expectedContent: string = PROLOGUE_BRIDGE_CONTENT
): PrologueMessage | undefined {
  if (!expectedSource || event.source !== expectedSource || event.origin !== expectedOrigin) return;
  const data = event.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return;
  const message = data as Record<string, unknown>;
  if (message.version !== 1 || message.contentId !== expectedContent) return;
  if (message.type === "got-prologue-complete" && Object.keys(message).length === 3) return { type: "complete" };
  if (message.type === "got-prologue-height" && Object.keys(message).length === 4 &&
      typeof message.height === "number" && Number.isFinite(message.height) && message.height >= 320 && message.height <= 4000) {
    return { type: "height", height: Math.ceil(message.height) };
  }
}
