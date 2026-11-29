export type Stage="title"|"arrival"|"crypt"|"proposal"|"letter"|"tower"|"climb"|"secret"|"push"|"aftermath"|"ending";
export interface Line {speaker:string;text:string;kind:"narration"|"speech"|"action"}
export interface Beat {chapter:string;title:string;location:string;lines:Line[]}
const line=(speaker:string,text:string):Line=>({speaker,text,kind:"narration"});
const speech=(speaker:string,text:string):Line=>({speaker,text,kind:"speech"});
export const EXCHANGES:Line[]=[
  speech("Cersei", "If Stark becomes Hand, he will start asking questions. What has Lysa already told his wife?"),
  speech("Jaime", "Then we must learn what they know. Whatever Robert asks of Stark, I will not let him take you from me."),
  speech("Cersei", "Lower your voice. Robert must never know what we are to each other."),
];
export const STORY:Record<Stage,Beat>={
 title:{chapter:"CHAPTER II",title:"Winterfell Secrets",location:"WINTERFELL",lines:[]},
 arrival:{chapter:"I · THE KING IN THE NORTH",title:"The royal party",location:"WINTERFELL COURTYARD",lines:[
  line("The courtyard","Jon Arryn, the king's Hand, is dead. Now Robert Baratheon brings his court north, and Winterfell opens its gates."),
  speech("Robert","Ned! Years have put walls and crowns between us. For a moment, let us be old friends again."),
  line("Sansa","The prince has come with them. Everything about the royal party seems brighter than the grey stones of home."),
 ]},
 crypt:{chapter:"II · OLD FRIENDS, OLD DUTIES",title:"Beneath the castle",location:"THE CRYPTS",lines:[
  line("The crypts","Robert asks to see Lyanna's resting place. Below Winterfell, memory waits among the stone kings."),
  speech("Robert","Jon held the realm together for me. I need someone beside me whom I can trust. Come south. Be my Hand."),
  speech("Eddard","Winterfell is my home, and my children are still young. You ask me to leave more than a castle."),
 ]},
 proposal:{chapter:"II · OLD FRIENDS, OLD DUTIES",title:"A bond between houses",location:"THE CRYPTS",lines:[
  speech("Robert","Then let our families share a future. My son Joffrey and your daughter Sansa could join our houses."),
  line("The crypts","An office in the capital. A royal marriage. The king speaks of friendship; Ned hears duties reaching far beyond the North."),
 ]},
 letter:{chapter:"III · WORDS IN SECRET",title:"A letter from the Vale",location:"CATELYN'S CHAMBER",lines:[
  line("The Great Keep","Maester Luwin brings a message to Catelyn's bedchamber. He found it beneath the false bottom of a lens box left in his observatory."),
  speech("Catelyn","My sister wrote in a private code we shared as girls. Lysa says Jon Arryn was murdered. She accuses the Lannisters."),
  speech("Eddard","An accusation is not proof. But if she believes this, the king may be walking through danger he cannot see."),
  line("The chamber","Catelyn burns the letter after reading it. In their private discussion, Robert's request becomes a question of whom the king can trust."),
  speech("Eddard","Then I will go south. If my old friend needs a man who will tell him the truth, I cannot leave him alone with this warning."),
 ]},
 tower:{chapter:"IV · ABOVE THE COURTYARD",title:"The old rooftops",location:"THE FIRST KEEP",lines:[
  line("Bran","The king's party has gone hunting. From the high stones, Bran can see paths and roofs that no one notices below."),
  line("The First Keep","His mother has forbidden the climb. On his way toward the Broken Tower, familiar handholds carry him along the First Keep, where a voice drifts from an upper window."),
 ]},
 climb:{chapter:"IV · ABOVE THE COURTYARD",title:"A voice above",location:"THE FIRST KEEP WALL",lines:[
  line("Bran","Bran finds his first grip in the cold stone. Above the balconies, the wind carries a private conversation."),
 ]},
 secret:{chapter:"V · THE WINDOW",title:"An impossible closeness",location:"OUTSIDE THE UPPER WINDOW",lines:[
  line("The window","Bran stays outside the opening. The queen and her brother stand close together, fully dressed. Jaime's hand rests over hers; their words give the closeness another meaning."),
  line("Bran","He knows their faces. When the queen sees him, he tries to retreat. His foot slips, and his fingers catch the ledge below the window."),
 ]},
 push:{chapter:"V · THE WINDOW",title:"A hand at the sill",location:"OUTSIDE THE UPPER WINDOW",lines:[
  line("The window","Jaime reaches down and pulls Bran back onto the sill. He asks the boy's age. Seven, Bran answers, trying to steady his breath."),
  line("The tower","For a heartbeat Bran thinks the knight will help him. Then Jaime pushes. Stone and sky slip away, and the world goes dark."),
 ]},
 aftermath:{chapter:"V · LATER: THE AFTERMATH",title:"The boy who lives",location:"BRAN'S CHAMBER",lines:[
  speech("Catelyn","He is breathing. I will stay beside him. Whatever the others say, my son is still here."),
  line("Winterfell","Bran lies unconscious while Catelyn keeps watch. The fall has not killed him; he remains in a coma."),
  line("What follows","When Bran wakes later, he survives with the loss of the use of his legs. This chapter ends before that waking, with his family waiting at his bedside."),
 ]},
 ending:{chapter:"CHAPTER II COMPLETE",title:"A secret, and a fall",location:"WINTERFELL",lines:[]},
};
export const ORDER:Stage[]=["arrival","crypt","proposal","letter","tower","climb","secret","push","aftermath"];
export const PASSAGES=ORDER.flatMap(stage=>STORY[stage].lines.map((_,lineIndex)=>({stage,lineIndex})));
export const CLIMB_INDEX=PASSAGES.findIndex(p=>p.stage==="climb");

// The historical playable routes keep their original passage indexes. The
// directed chapter presents the same authored lines on a separate timeline.
export const DIRECTED_PASSAGES = [
  ...PASSAGES.slice(0, CLIMB_INDEX).map(passage => ({ ...passage, line: STORY[passage.stage].lines[passage.lineIndex] })),
  {stage: "tower" as const, lineIndex: STORY.tower.lines.length, line: STORY.climb.lines[0]},
  ...EXCHANGES.map((entry, i) => ({stage: "secret" as const, lineIndex: STORY.secret.lines.length + i, line: entry})),
  ...PASSAGES.slice(CLIMB_INDEX + 1).map(passage => ({ ...passage, line: STORY[passage.stage].lines[passage.lineIndex] }))
];
