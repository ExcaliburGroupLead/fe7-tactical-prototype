import { CLIMB_INDEX, EXCHANGES, PASSAGES, STORY, type Line, type Stage } from "./story";
export interface SecretsState {beatIndex:number;stage:Stage;lineIndex:number;paused:boolean;actor:string;heard:number;climbComplete:boolean;bran:"safe"|"falling"|"unconscious"|"survived";journal:Line[]}
function stateAt(index:number,paused=false):SecretsState {
  const entry=PASSAGES[index],stage:Stage=index<0?"title":entry?.stage??"ending";
  const journal:Line[]=[];
  for(let n=0;n<=Math.min(index,PASSAGES.length-1);n++){
    if(n===CLIMB_INDEX+1)journal.push(...EXCHANGES.map(l=>({...l})));
    const p=PASSAGES[n];journal.push({...STORY[p.stage].lines[p.lineIndex]});
  }
  return {beatIndex:index,stage,lineIndex:entry?.lineIndex??0,paused,
    actor:["arrival","crypt","proposal"].includes(stage)?"Eddard":stage==="letter"||stage==="aftermath"?"Catelyn":"Bran",
    heard:index>CLIMB_INDEX?3:0,climbComplete:index>CLIMB_INDEX,
    bran:stage==="ending"||stage==="aftermath"&&entry?.lineIndex===2?"survived":stage==="aftermath"?"unconscious":stage==="push"&&entry?.lineIndex===1?"falling":"safe",journal};
}
export class SecretsModel {
  state=stateAt(-1);
  /** Restore only a validated passage boundary; transient animation/gameplay is reconstructed. */
  restore(index:number):void {
    if(!Number.isInteger(index)||index < -1||index > PASSAGES.length)throw new Error("Unsupported chapter passage.");
    this.state=stateAt(index);
  }
  get index(){return this.state.beatIndex;}
  get total(){return PASSAGES.length;}
  get beat(){return STORY[this.state.stage];}
  get beatId(){return `${this.state.stage}:${this.state.lineIndex}`;}
  get line():Line|null{return this.beat.lines[this.state.lineIndex]??null;}
  get canPrevious(){return !this.state.paused&&this.index>=0;}
  start():void {if(this.state.stage==="title"&&!this.state.paused)this.state=stateAt(0);}
  restart():void {this.state=stateAt(-1);}
  setPaused(paused:boolean):void {this.state.paused=paused;}
  setHeard(count:number):void {if(this.state.stage==="climb")this.state.heard=Math.max(0,Math.min(3,Math.floor(count)));}
  completeClimb():void {if(this.state.stage==="climb"&&!this.state.paused){this.state.climbComplete=true;this.state.heard=3;}}
  advance():boolean {
    if(this.state.paused||!this.line||this.state.stage==="climb"&&!this.state.climbComplete)return false;
    this.state=stateAt(this.index+1);return true;
  }
  previous():boolean {if(!this.canPrevious)return false;this.state=stateAt(this.index-1);return true;}
}
