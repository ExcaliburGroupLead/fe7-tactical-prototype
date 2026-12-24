export type Scene = "wolfswood" | "winterfell" | "hall" | "godswood" | "gate";
export const POST_WOLFSWOOD_CAST = { osha:"Osha", tyrion:"Tyrion Lannister", catelyn:"Catelyn Stark" } as const;
type Speaker = keyof typeof POST_WOLFSWOOD_CAST;
export type Passage = {scene:Scene; heading:string; location:string; caption:string; text:string} &
  ({kind:"narration"} | {kind:"speech";speaker:Speaker});

// Original adaptation only. Both permitted rescue paths see exactly this
// sequence; it neither attributes the rescue to one unit nor rewrites events.
const WOOD={scene:"wolfswood",heading:"Wolfswood",location:"The North · Bran V"} as const;
const HOME={scene:"winterfell",heading:"Winterfell",location:"The North · after the rescue"} as const;
const HALL={scene:"hall",heading:"The Eyrie · High Hall",location:"The Vale · Tyrion V"} as const;
const DUEL={scene:"godswood",heading:"The Eyrie · Godswood",location:"The Vale · Catelyn VII · later, after Eddard X"} as const;
const GATE={scene:"gate",heading:"The Bloody Gate",location:"The Vale · after the trial"} as const;
export const POST_WOLFSWOOD_PASSAGES: readonly Passage[] = [
  {...WOOD,kind:"narration",caption:"Bran is safe",text:"Bran is safe. Osha yields and is taken into custody."},
  {...WOOD,kind:"speech",speaker:"osha",caption:"Osha surrenders",text:"I yield. I will answer your questions."},
  {...HOME,kind:"narration",caption:"Return to Winterfell",text:"Osha is brought to Winterfell for questioning. Her fate has not yet been decided."},
  {...HALL,kind:"narration",caption:"A different place and time",text:"Far away in the Eyrie, Tyrion is brought before Lysa Arryn and Catelyn in the High Hall to answer the charges against him."},
  {...HALL,kind:"speech",speaker:"tyrion",caption:"Tyrion demands a trial",text:"I deny the accusation. Let my innocence be judged by combat."},
  {...HALL,kind:"speech",speaker:"catelyn",caption:"The accusation remains",text:"There is still much we do not know about the attack on Bran."},
  {...DUEL,kind:"narration",caption:"Later, in the godswood",text:"Bronn has agreed to stand as Tyrion's champion. In the godswood, he faces Ser Vardis Egen."},
  {...DUEL,kind:"narration",caption:"The court's verdict",text:"Bronn defeats Ser Vardis. Tyrion is released under the court's verdict, but the trial does not establish who sent the attacker after Bran."},
  {...GATE,kind:"narration",caption:"Leaving the Vale",text:"Tyrion and Bronn leave the Eyrie and pass through the Bloody Gate."}
];
export const POST_WOLFSWOOD_END_INDEX = POST_WOLFSWOOD_PASSAGES.length;
