import { STORY, type Line, type Stage } from "./story";

export const WORLD = {width:24,height:16,pixelWidth:768,pixelHeight:512};
export interface PrologueState {
  beatIndex:number;stage:Stage;lineIndex:number;paused:boolean;actor:"will"|"gared";
  clues:string[];fates:{waymar:"alive"|"dead"|"wight";will:"alive"|"dead";gared:"alive"|"escaped"};journal:Line[];
}
export const TIMELINE = Object.entries(STORY).flatMap(([stage,beat])=>beat.lines.map((line,lineIndex)=>({stage:stage as Stage,lineIndex,line})));
const at=(stage:Stage,lineIndex=0)=>TIMELINE.findIndex(beat=>beat.stage===stage&&beat.lineIndex===lineIndex);

export function assertPassageIndex(index:unknown):asserts index is number {
  if(typeof index!=="number"||!Number.isSafeInteger(index)||index < -1||index > TIMELINE.length)
    throw new Error("The saved passage index is outside this prologue.");
}

/** Rebuild all narrative state from one passage index; revisiting a passage cannot retain a future fate or clue. */
function stateAt(index:number,paused=false):PrologueState {
  const selected=TIMELINE[index];
  const stage:Stage=index<0?"title":selected?.stage??"ending";
  return {beatIndex:index,stage,lineIndex:selected?.lineIndex??0,paused,actor:["escape","ending"].includes(stage)?"gared":"will",
    clues:[...(index>=at("search",0)?["fire"]:[]),...(index>=at("search",1)?["shelter"]:[])],
    fates:{waymar:index>=at("risen",1)?"wight":index>=at("fallen")?"dead":"alive",will:index>=at("killed")?"dead":"alive",gared:stage==="ending"?"escaped":"alive"},
    journal:TIMELINE.slice(0,Math.max(0,index+1)).map(beat=>({...beat.line}))};
}
export class PrologueModel {
  state=stateAt(-1);
  get beat(){return STORY[this.state.stage];}
  get beatId(){return `${this.state.stage}:${this.state.lineIndex}`;}
  get index(){return this.state.beatIndex;}
  get total(){return TIMELINE.length;}
  get line():Line|null{return TIMELINE[this.index]?.line??null;}
  get canPrevious(){return !this.state.paused&&this.index>=0;}
  start():void {if(this.state.stage==="title"&&!this.state.paused)this.state=stateAt(0);}
  restart():void {this.state=stateAt(-1);}
  /** Resume at the passage boundary; animation, pause state and future outcomes are never restored. */
  restore(index:number):void {assertPassageIndex(index);this.state=stateAt(index);}
  setPaused(paused:boolean):void {this.state.paused=paused;}
  advance():boolean {
    if(this.state.paused||this.index<0||this.index>=this.total)return false;
    this.state=stateAt(this.index+1);return true;
  }
  previous():boolean {
    if(!this.canPrevious)return false;
    this.state=stateAt(this.index-1);return true;
  }
}
