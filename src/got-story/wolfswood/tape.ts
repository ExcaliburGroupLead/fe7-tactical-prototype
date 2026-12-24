import { WolfswoodRescue, WOLFSWOOD_CONTENT } from "./scenario";
import type { StorySaveStorage, StorySaveResult } from "../persistence";
import { reachableTiles } from "../../rules/movement";
import { canControl, positionKey, unitAt } from "../../rules/stats";
import type { ActionResult } from "../../rules/actions";
import type { CombatClip } from "../../got-pov/combatPresentation";
import { buildOriginalCombatClips } from "../../got-pov/originalCombatPresentation";
import { createCheckpointGuard } from "../checkpointGuard";

export const WOLFSWOOD_RESCUE_SAVE_KEY="got-story:wolfswood-rescue:v1";
export const WOLFSWOOD_REVIEW_SAVE_KEY="got-review:wolfswood-rescue:v1";
export type WolfswoodInput={tile:[number,number]}|{command:"back"|"wait"|"attack"|"confirm"|"secure"|"end"};
const isCommit=(input:WolfswoodInput)=>"command" in input&&["wait","confirm","secure","end"].includes(input.command);
type Playback={clips:CombatClip[];failed:boolean};

export function applyWolfswoodInput(scenario:WolfswoodRescue,input:WolfswoodInput,playback?:Playback){
  const b=scenario.battle;
  if(scenario.outcome()!=="in-progress"||b.state.phase!=="player")throw Error("The encounter is not accepting actions.");
  function resolved(run:()=>ActionResult[],preview=false){
    let before:typeof b.state|undefined;
    if(playback&&!playback.failed){
      try{before=preview?b.previewState():structuredClone(b.state);}
      catch{playback.clips=[];playback.failed=true;}
    }
    const result=run();
    if(!before||!playback)return;
    try{playback.clips.push(...buildOriginalCombatClips(before,b.state,result,`wolfswood-${before.log.length}`,true));}
    catch{playback.clips=[];playback.failed=true;}
  }
  if("tile" in input){
    const [x,y]=input.tile,point={x,y};
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=b.state.map.width||y>=b.state.map.height)throw Error("Choose a map tile.");
    const u=unitAt(b.state,point);
    const allowed=b.mode==="idle"&&!!u&&u.faction==="player"&&canControl(u)||
      b.mode==="move"&&!!b.selectedId&&reachableTiles(b.state,b.selectedId).has(positionKey(point))||
      b.mode==="target"&&!!u&&b.targets().includes(u.id);
    if(!allowed)throw Error("Choose an eligible tile.");
    b.clickTile(point);
  }else switch(input.command){
    case "back":if(b.mode==="idle")throw Error("Nothing to cancel.");b.cancel();break;
    case "wait":if(b.mode!=="command"||!b.selectedId)throw Error("Choose a unit and move.");b.execute({type:"wait",unitId:b.selectedId});break;
    case "attack":if(b.mode!=="command"||!b.selectedId)throw Error("Choose a unit and move.");b.chooseWeapon(b.state.units[b.selectedId].equippedItemId!);break;
    case "confirm":resolved(()=>[b.confirmCombat()],true);break;
    case "secure":scenario.secure();break;
    case "end":if(b.mode!=="idle")throw Error("Finish or cancel the active unit.");b.endPhase();break;
    default:throw Error("Unknown command.");
  }
  for(let i=0;i<24&&b.state.phase!=="player"&&scenario.outcome()==="in-progress";i++)resolved(()=>b.enemyStep());
}
function isInput(value:unknown):value is WolfswoodInput {
  if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).length!==1)return false;
  const input=value as Record<string,unknown>;
  return Array.isArray(input.tile)&&input.tile.length===2&&input.tile.every(Number.isInteger)||
    typeof input.command==="string"&&["back","wait","attack","confirm","secure","end"].includes(input.command);
}
export function replayWolfswoodRescue(raw:string|null){
  const scenario=new WolfswoodRescue();
  if(raw===null)return {scenario,inputs:[] as WolfswoodInput[],latestFeedback:[] as string[]};
  if(raw.length>120000)throw Error("The Wolfswood checkpoint is too large.");
  const parsed:unknown=JSON.parse(raw);
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error("Invalid Wolfswood checkpoint.");
  const value=parsed as Record<string,unknown>;
  if(Object.keys(value).length!==3||value.version!==1||value.content!==WOLFSWOOD_CONTENT||
    !Array.isArray(value.inputs)||value.inputs.length>4096||!value.inputs.every(isInput)||
    (value.inputs.length>0&&!isCommit(value.inputs[value.inputs.length-1])))throw Error("Invalid Wolfswood checkpoint.");
  let latestFeedback:string[]=[];
  for(const input of value.inputs){
    const before=scenario.battle.state.log.length;
    applyWolfswoodInput(scenario,input);
    if(isCommit(input))latestFeedback=scenario.battle.state.log.slice(before);
  }
  return {scenario,inputs:value.inputs as WolfswoodInput[],latestFeedback};
}

/** Only this chapter's committed inputs are persisted. The story host must
 * independently validate its High Road victory and briefing before mounting.
 * The dev preview passes the separate review key explicitly. */
export function openWolfswoodRescue(storage:StorySaveStorage, key=WOLFSWOOD_RESCUE_SAVE_KEY){
  if(key!==WOLFSWOOD_RESCUE_SAVE_KEY&&key!==WOLFSWOOD_REVIEW_SAVE_KEY)throw Error("Unknown Wolfswood checkpoint namespace.");
  const guard=createCheckpointGuard(storage,key);
  const initial=guard.load(store=>replayWolfswoodRescue(store.getItem(key)));
  let inputs=initial.inputs.slice(),pending:WolfswoodInput[]=[],feedback=initial.latestFeedback;
  const scenario=initial.scenario;
  let playback:Playback={clips:[],failed:false};
  function persist(next:WolfswoodInput[]):StorySaveResult{
    return guard.write(store=>{
      const raw=JSON.stringify({version:1,content:WOLFSWOOD_CONTENT,inputs:next});
      try{store.setItem(key,raw);return store.getItem(key)===raw?{ok:true}:{ok:false,message:"The Wolfswood checkpoint could not be verified."};}
      catch{return {ok:false,message:"The Wolfswood checkpoint could not be verified."};}
    });
  }
  return {scenario,feedback:()=>feedback.slice(),isCurrentCheckpoint:()=>guard.compare()==="match",takePlayback(){const result=playback;playback={clips:[],failed:false};return result;},input(input:WolfswoodInput){
    if(inputs.length+pending.length>=4096)throw Error("This checkpoint reached its safe action limit.");
    const before=scenario.battle.state.log.length;
    playback={clips:[],failed:false};applyWolfswoodInput(scenario,input,playback);pending.push(input);
    if(!isCommit(input))return;
    feedback=scenario.battle.state.log.slice(before);inputs=inputs.concat(pending);pending=[];
    return persist(inputs);
  },retry(){
    if(scenario.outcome()!=="defeat")throw Error("Only a defeated chapter can be retried.");
    const result=persist([]);
    if(result.ok){scenario.reset();inputs=[];pending=[];feedback=[];playback={clips:[],failed:false};}
    return result;
  }};
}
