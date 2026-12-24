import { PASSAGES as CAPITAL, CAST as CAPITAL_CAST } from "../kingsLanding/story";

export type Scene = "eyrie" | "capital" | "wolfswood";
export const POST_HIGH_ROAD_CAST = { catelyn:"Catelyn Stark", lysa:"Lysa Arryn", bran:"Bran Stark", ...CAPITAL_CAST } as const;
export type Speaker = keyof typeof POST_HIGH_ROAD_CAST;
export type Passage = { scene:Scene; heading:string; location:string; caption:string; shot:string; text:string } &
  ({kind:"narration"} | {kind:"speech";speaker:Speaker});

// All dialogue is newly written adaptation, not quoted book text. These are
// selected POV beats; the time/location captions avoid implying simultaneity.
const VALE = {scene:"eyrie",heading:"The Eyrie",location:"Vale · Catelyn VI",shot:"eyrie"} as const;
const WOOD = {scene:"wolfswood",heading:"Wolfswood",location:"The North · Bran V",shot:"wood"} as const;
export const POST_HIGH_ROAD_PASSAGES: readonly Passage[] = [
  {...VALE,kind:"narration",caption:"Arrival in the Vale",text:"After surviving the mountain road, Catelyn reaches the Eyrie. Her sister Lysa rules from its high halls."},
  {...VALE,kind:"speech",speaker:"catelyn",caption:"Catelyn meets Lysa",text:"I have brought Tyrion here. We need answers about the attack on Bran."},
  {...VALE,kind:"narration",caption:"Tyrion is detained",text:"Lysa has Tyrion held in the Eyrie. Catelyn's suspicions remain accusations, not a verdict."},
  ...CAPITAL.map(p=>({...p,scene:"capital" as const,heading:"King's Landing",location:"The capital · Eddard IX"})),
  {...WOOD,kind:"narration",caption:"A ride beyond Winterfell",text:"Far to the north, Bran ventures into the Wolfswood on horseback with Robb. In the woods, Bran becomes separated from his protectors."},
  {...WOOD,kind:"narration",caption:"Bran is threatened",text:"Strangers surround Bran. Robb must reach him before the danger closes in."}
];
export const POST_HIGH_ROAD_BRIEFING_INDEX = POST_HIGH_ROAD_PASSAGES.length;
export const WOLFSWOOD_BRIEFING = { heading:"Wolfswood · Rescue Bran", location:"The North · Bran V",
  objective:"Rescue Bran; Osha must survive." } as const;
