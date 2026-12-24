export type Character = "eddard" | "jaime";
export type Shot = "street" | "confrontation" | "clash" | "aftermath";
export type Passage =
  | { kind: "narration"; shot: Shot; caption: string; text: string }
  | { kind: "speech"; shot: Shot; caption: string; speaker: Character; text: string };

export const CAST = { eddard: "Eddard Stark", jaime: "Jaime Lannister" } as const;

// Original adaptation of the book's fixed dramatic outcome, not quoted text.
// No tactical encounter, combat roll, player choice, or campaign state.
export const PASSAGES = [
  {kind:"narration",shot:"street",caption:"A street in King's Landing",text:"Ned and his escort are returning through the capital. Jaime Lannister arrives to confront him over Tyrion's capture."},
  {kind:"speech",shot:"confrontation",caption:"Jaime confronts Ned",speaker:"jaime",text:"My brother has been taken. Tell me where he is."},
  {kind:"speech",shot:"confrontation",caption:"Ned answers",speaker:"eddard",text:"Hold me responsible. The arrest was made at my direction."},
  {kind:"narration",shot:"clash",caption:"The confrontation turns violent",text:"Jaime's men attack Ned's escort after the confrontation. Jory Cassel and other guards are killed."},
  {kind:"narration",shot:"aftermath",caption:"Ned is left injured",text:"During the fighting Ned's horse falls, injuring his leg. The encounter ends with losses that cannot be undone."},
] as const satisfies readonly Passage[];

export function nextPassage(index: number): number {
  return Math.min(PASSAGES.length, index + 1);
}
export function visibleHistory(index: number): readonly Passage[] {
  return PASSAGES.slice(0, Math.min(PASSAGES.length,index+1));
}
