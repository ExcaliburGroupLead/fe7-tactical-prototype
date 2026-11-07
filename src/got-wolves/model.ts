import {STORY,PAIRINGS,type Stage,type Line} from './story';
export const WORLD={pixelWidth:768,pixelHeight:512};
export const TIMELINE=Object.entries(STORY).flatMap(([stage,beat])=>beat.lines.map((line,lineIndex)=>({stage:stage as Stage,lineIndex,line})));
const at=(stage:Stage,lineIndex=0)=>TIMELINE.findIndex(b=>b.stage===stage&&b.lineIndex===lineIndex);
export interface WolvesState{beatIndex:number;stage:Stage;lineIndex:number;paused:boolean;actor:string;journal:Line[];gared:'alive'|'dead';pupsFound:0|5|6;owners:Record<string,string>}
function stateAt(index:number):WolvesState{
 const selected=TIMELINE[index];const stage:Stage=index<0?'title':selected?.stage??'ending';
 return{beatIndex:index,stage,lineIndex:selected?.lineIndex??0,paused:false,actor:stage==='ghost'?'Jon Snow':'Bran Stark',journal:TIMELINE.slice(0,Math.max(0,index+1)).map(b=>({...b.line})),gared:index>=at('sentence',1)?'dead':'alive',pupsFound:index>=at('ghost')?6:index>=at('discovery',1)?5:0,owners:Object.fromEntries(PAIRINGS.filter((_,i)=>index>=at('home',i+1)).map(p=>[p.child,p.wolf]))};
}
export class WolvesModel{
 state=stateAt(-1);
  /** Restore only a validated passage boundary; transient animation/gameplay is reconstructed. */
  restore(index:number):void {
    if(!Number.isInteger(index)||index < -1||index > TIMELINE.length)throw new Error("Unsupported chapter passage.");
    this.state=stateAt(index);
  }
 get beat(){return STORY[this.state.stage]}get beatId(){return `${this.state.stage}:${this.state.lineIndex}`}get index(){return this.state.beatIndex}get total(){return TIMELINE.length}get line():Line|null{return TIMELINE[this.index]?.line??null}get canPrevious(){return !this.state.paused&&this.index>=0}
 start(){if(this.state.stage==='title'&&!this.state.paused)this.state=stateAt(0)}restart(){this.state=stateAt(-1)}setPaused(value:boolean){this.state.paused=value}
 advance():boolean{if(this.state.paused||this.index<0||this.index>=this.total)return false;this.state=stateAt(this.index+1);return true}
 previous():boolean{if(!this.canPrevious)return false;this.state=stateAt(this.index-1);return true}
}
