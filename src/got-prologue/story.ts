export type Stage = "title" | "warning" | "approach" | "discovery" | "search" | "climb" | "watch" | "challenge" | "duel" | "shatter" | "fallen" | "descent" | "risen" | "killed" | "escape" | "ending";
export interface Line { speaker: string; text: string; kind?: "speech" | "narration"; narration?: string }
export interface StoryBeat { chapter: string; title: string; objective: string; lines: Line[]; next?: Stage }
const line = (speaker: string, text: string, kind: "speech" | "narration" = speaker.startsWith("The ") ? "narration" : "speech", narration?: string): Line => ({ speaker, text, kind, ...(narration ? { narration } : {}) });

export const STORY: Record<Stage, StoryBeat> = {
  title: { chapter: "PROLOGUE", title: "The Others Return", objective: "Beyond the Wall", lines: [] },
  warning: { chapter: "I · THE RANGING", title: "Nine days from the Wall", objective: "Listen to the patrol", next: "approach", lines: [
    line("Gared", "Night is closing in. We found the raiders. Let us turn south while there is still a trail to follow."),
    line("Will", "Eight people. I watched the camp for a long time. Not one of them stirred."),
    line("Waymar Royce", "And you saw no wounds? Then we have questions left to answer. You will take me there."),
    line("Gared", "Something has changed in these woods. I have spent forty years out here. I know when to be afraid."),
    line("Waymar Royce", "Stay with the horses, Gared. Will, show me the ridge."),
  ] },
  approach: { chapter: "I · THE RANGING", title: "The last light", objective: "The trail to the camp", lines: [line("The forest", "Will leads Waymar up the ridge. Gared stays behind with the horses as the two men disappear into the trees.")] },
  discovery: { chapter: "II · THE EMPTY CAMP", title: "No one remains", objective: "Look over the clearing", next: "search", lines: [
    line("Will", "They were here. By that rock, beside the fire… even the woman in the branches. All gone."),
    line("Waymar Royce", "Then search. A whole camp cannot simply vanish."),
  ] },
  search: { chapter: "II · THE EMPTY CAMP", title: "An impossible silence", objective: "The abandoned camp", lines: [
    line("Will", "Cold ash. No smoke, no embers.", "speech", "Will bends over the firepit. The people beside this fire were still as stones. Now there is nothing."),
    line("The clearing", "He crosses to the snow-covered lean-to. Their belongings remain beneath it, but the bodies are gone. No ordinary departure explains the silence."),
  ] },
  climb: { chapter: "II · THE EMPTY CAMP", title: "Above the clearing", objective: "The sentinel tree", lines: [
    line("Waymar Royce", "Get above the trees, Will. Look for their fires.", "speech", "Will crosses the clearing to the sentinel."),
    line("The forest", "Will pulls himself into the branches. Below him, Waymar stands alone in the snow."),
  ] },
  watch: { chapter: "III · THE OTHERS", title: "The cold arrives", objective: "Watch from the branches", next: "challenge", lines: [
    line("Will", "From his perch, Will searches for distant fires. The branches are still. The cold deepens.", "narration"),
    line("Will", "From the branches, the clearing looks empty. Then a pale shape steps between the trunks.", "narration"),
  ] },
  challenge: { chapter: "III · THE OTHERS", title: "An ancient enemy", objective: "Witness Waymar's stand", next: "duel", lines: [
    line("Waymar Royce", "You will come no closer."),
    line("Will", "More figures wait in the dark. Their eyes shine blue. Waymar raises his sword.", "narration"),
  ] },
  duel: { chapter: "III · THE OTHERS", title: "Steel against ice", objective: "Witness the encounter", next: "shatter", lines: [
    line("The clearing", "The knight meets the pale blade. Once. Again. Frost runs along his steel."),
    line("Waymar Royce", "I am a sworn brother of the Watch. Face me."),
  ] },
  shatter: { chapter: "III · THE OTHERS", title: "The broken blade", objective: "Witness the encounter", next: "fallen", lines: [
    line("The clearing", "Steel breaks with a piercing crack. A splinter strikes Waymar's left eye. He drops to his knees."),
  ] },
  fallen: { chapter: "III · THE OTHERS", title: "The watchers close in", objective: "Remain hidden", next: "descent", lines: [
    line("Will", "The pale figures surround him. Will presses himself against the tree and shuts his eyes.", "narration"),
    line("The clearing", "When he looks again, the Others have gone. Waymar lies still in the snow."),
  ] },
  descent: { chapter: "IV · WHAT THE DEAD LEAVE", title: "Proof for the Watch", objective: "The broken sword", lines: [
    line("The forest", "At last, Will climbs down. No pale figures remain among the trees."),
    line("Will", "He approaches Waymar and stoops to gather the broken sword. He needs proof of what happened here.", "narration"),
  ] },
  risen: { chapter: "IV · WHAT THE DEAD LEAVE", title: "The dead do not rest", objective: "Witness the truth", next: "killed", lines: [
    line("Will", "The broken sword will be proof. He can take it back. Gared must still be with the horses.", "narration"),
    line("The clearing", "Behind him, Waymar rises. One ruined eye is dark. The other burns blue."),
  ] },
  killed: { chapter: "IV · WHAT THE DEAD LEAVE", title: "An icy touch", objective: "The cold takes Will", next: "escape", lines: [
    line("The clearing", "Dead hands close around Will's throat. His knife slips into the snow. The forest falls silent."),
  ] },
  escape: { chapter: "V · SOUTH", title: "One man remains", objective: "The road south", lines: [
    line("The forest", "Beyond the clearing, Gared turns south. He takes a horse and leaves the place where his companions vanished."),
    line("Gared", "South. Keep going south.", "speech", "Gared hurries along the dark trail, away from the cold and toward the distant Wall."),
  ] },
  ending: { chapter: "PROLOGUE COMPLETE", title: "The Others have returned", objective: "Gared escapes south", lines: [] },
};

export const CLUES: Record<string, Line> = {
  fire: line("Will", "Cold ash. No smoke, no embers. The people beside this fire were still as stones. Now there is nothing.", "narration"),
  shelter: line("Will", "Snow covers the lean-to. Their belongings remain beneath it. They left no ordinary trail out of the camp."),
};
