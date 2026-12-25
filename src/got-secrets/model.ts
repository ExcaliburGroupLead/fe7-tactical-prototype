import { CLIMB_INDEX, DIRECTED_PASSAGES, EXCHANGES, PASSAGES, STORY, type Line, type Stage } from "./story";
export interface SecretsState {beatIndex:number;stage:Stage;lineIndex:number;paused:boolean;actor:string;heard:number;climbComplete:boolean;bran:"safe"|"falling"|"unconscious"|"survived";journal:Line[]}
function stateAt(index:number,directed=false,paused=false):SecretsState {
  const timeline=directed?DIRECTED_PASSAGES:PASSAGES;
  const entry=timeline[index],stage:Stage=index<0?"title":entry?.stage??"ending";
  const journal:Line[]=[];
  for(let n=0;n<=Math.min(index,timeline.length-1);n++){
    if(!directed && n===CLIMB_INDEX+1)journal.push({kind:"action",speaker:"Bran",text:"Reached the upper window and heard all three exchanges."},...EXCHANGES.map(l=>({...l})));
    const p=timeline[n];journal.push({...((directed?DIRECTED_PASSAGES[n].line:STORY[p.stage].lines[p.lineIndex]))});
  }
  return {beatIndex:index,stage,lineIndex:entry?.lineIndex??0,paused,
    actor:["arrival","crypt","proposal"].includes(stage)?"Eddard":stage==="letter"||stage==="aftermath"?"Catelyn":"Bran",
    heard:!directed&&index>CLIMB_INDEX?3:0,climbComplete:!directed&&index>CLIMB_INDEX,
    bran:stage==="ending"||stage==="aftermath"&&entry?.lineIndex===2?"survived":stage==="aftermath"?"unconscious":stage==="push"&&entry?.lineIndex===1?"falling":"safe",journal};
}
export class SecretsModel {
  state: SecretsState;
  constructor(readonly directed=false) { this.state=stateAt(-1,directed); }
  /** Restore only a validated passage boundary; transient animation/gameplay is reconstructed. */
  restore(index:number):void {
    if(!Number.isInteger(index)||index < -1||index > this.total)throw new Error("Unsupported chapter passage.");
    this.state=stateAt(index,this.directed);
  }
  get index(){return this.state.beatIndex;}
  get total(){return this.directed?DIRECTED_PASSAGES.length:PASSAGES.length;}
  get beat(){return STORY[this.state.stage];}
  get beatId(){return `${this.state.stage}:${this.state.lineIndex}`;}
  get line():Line|null{return (this.directed?DIRECTED_PASSAGES[this.index]?.line:this.beat.lines[this.state.lineIndex])??null;}
  get overheard(){return this.directed && this.state.stage==="secret" && this.state.lineIndex>=STORY.secret.lines.length;}
  start():void {if(this.state.stage==="title"&&!this.state.paused)this.state=stateAt(0,this.directed);}
  restart():void {this.state=stateAt(-1,this.directed);}
  setPaused(paused:boolean):void {this.state.paused=paused;}
  setHeard(count:number):void {if(this.state.stage==="climb")this.state.heard=Math.max(0,Math.min(3,Math.floor(count)));}
  completeClimb():void {if(this.state.stage==="climb"&&!this.state.paused){this.state.climbComplete=true;this.state.heard=3;}}
  advance():boolean {
    if(this.state.paused||!this.line||this.state.stage==="climb"&&!this.state.climbComplete)return false;
    this.state=stateAt(this.index+1,this.directed);return true;
  }
}
