import { orderedCheckpoint } from "../got-story/orderedCheckpoint";
import { TIMELINE } from "./model";

export const DIRECTED_PROLOGUE_CONTENT = "others-return-directed-v1";
export const DIRECTED_PROLOGUE_KEY = "got-story:others-directed:save:v1";
export const directedPrologueCheckpoint = orderedCheckpoint(DIRECTED_PROLOGUE_KEY, DIRECTED_PROLOGUE_CONTENT, -1, TIMELINE.length);
