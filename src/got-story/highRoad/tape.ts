import { HighRoadEscape } from "./scenario";
import type { StorySaveStorage } from "../persistence";
import { createCheckpointGuard } from "../checkpointGuard";
import { canControl, positionKey, unitAt } from "../../rules/stats";
import { reachableTiles } from "../../rules/movement";
import type { ActionResult } from "../../rules/actions";
import type { CombatClip } from "../../got-pov/combatPresentation";
import { buildOriginalCombatClips } from "../../got-pov/originalCombatPresentation";

export const HIGH_ROAD_SAVE_KEY="got-story:high-road-escape:v1";
export type Input={tile:[number,number]}|{command:"back"|"wait"|"attack"|"escape"|"confirm"|"end"};
const committing=(input:Input)=>"command" in input&&["wait","escape","confirm","end"].includes(input.command);
type Playback = { clips: CombatClip[]; failed: boolean };
export function applyInput(scenario:HighRoadEscape,input:Input, playback?: Playback) {
  const b=scenario.battle;
  if(scenario.outcome()!=="in-progress"||b.state.phase!=="player")throw Error("The encounter is not accepting actions.");
  // Snapshot each controller operation separately: an enemy step can change the
  // position and HP that the next step sees. Replay needs no visual receipts.
  const resolve = (run:()=>ActionResult[], preview=false) => {
    let before:typeof b.state|undefined;
    if (playback && !playback.failed) {
      try { before = preview ? b.previewState() : structuredClone(b.state); }
      catch { playback.clips=[];playback.failed=true; }
    }
    const results = run();
    if (!before || !playback) return;
    try {
      const clips=buildOriginalCombatClips(before,b.state,results,`high-road-${before.log.length}`,true);
      playback.clips.push(...clips);
    } catch {
      // The action already resolved. Never retry it because presentation failed.
      playback.clips=[];playback.failed=true;
    }
  };
  if("tile" in input){
    const [x,y]=input.tile,point={x,y};
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=b.state.map.width||y>=b.state.map.height)throw Error("Choose a map tile.");
    const u=unitAt(b.state,point);
    const allowed=b.mode==="idle"&&!!u&&u.faction==="player"&&canControl(u) ||
      b.mode==="move"&&!!b.selectedId&&reachableTiles(b.state,b.selectedId).has(positionKey(point)) ||
      b.mode==="target"&&!!u&&b.targets().includes(u.id);
    if(!allowed)throw Error("Choose an eligible tile.");
    b.clickTile(point);
  }else switch(input.command){
    case "back":if(b.mode==="idle")throw Error("Nothing to cancel.");b.cancel();break;
    case "wait":if(b.mode!=="command"||!b.selectedId)throw Error("Choose a unit and move first.");b.execute({type:"wait",unitId:b.selectedId});break;
    case "attack":if(b.mode!=="command"||!b.selectedId)throw Error("Choose a unit and move first.");b.chooseWeapon(b.state.units[b.selectedId].equippedItemId!);break;
    case "escape":scenario.escape();break;
    case "confirm":resolve(()=>[b.confirmCombat()],true);break;
    case "end":if(b.mode!=="idle")throw Error("Finish or cancel the current action.");b.endPhase();break;
    default:throw Error("Unknown command.");
  }
  for(let i=0;i<16&&b.state.phase!=="player"&&scenario.outcome()==="in-progress";i++)resolve(()=>b.enemyStep());
}
function validInput(value:unknown):value is Input{
  if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).length!==1)return false;
  const input=value as Record<string,unknown>;
  return Array.isArray(input.tile)&&input.tile.length===2&&input.tile.every(Number.isInteger)||
    typeof input.command==="string"&&["back","wait","attack","escape","confirm","end"].includes(input.command);
}
export function replayHighRoad(raw:string|null){
  const scenario=new HighRoadEscape();
  if(raw===null)return {scenario,inputs:[] as Input[],latestFeedback:[] as string[]};
  if(raw.length>120000)throw Error("The High Road save is too large.");
  const parsed:unknown=JSON.parse(raw);
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error("Invalid High Road save.");
  const value=parsed as Record<string,unknown>;
  if(Object.keys(value).length!==3||value.version!==1||value.content!=="high-road-escape-v1"||
    !Array.isArray(value.inputs)||value.inputs.length>4096||!value.inputs.every(validInput)||
    (value.inputs.length>0&&!committing(value.inputs[value.inputs.length-1])))throw Error("Invalid High Road save.");
  // Feedback is derived from the same committed input replay, never saved as a second log.
  let latestFeedback:string[]=[];
  for(const input of value.inputs){
    const before=scenario.battle.state.log.length;
    applyInput(scenario,input);
    if(committing(input))latestFeedback=scenario.battle.state.log.slice(before);
  }
  return {scenario,inputs:value.inputs,latestFeedback};
}
export function openHighRoad(storage:StorySaveStorage){
  const guard=createCheckpointGuard(storage,HIGH_ROAD_SAVE_KEY);
  const initial=guard.load(store=>replayHighRoad(store.getItem(HIGH_ROAD_SAVE_KEY)));
  let inputs=initial.inputs.slice(),pending:Input[]=[];
  const scenario=initial.scenario;
  let latestFeedback=initial.latestFeedback;
  let playback:Playback={clips:[],failed:false};
  function persist(next:Input[]){
    return guard.write(store=>{
      const raw=JSON.stringify({version:1,content:"high-road-escape-v1",inputs:next});
      try{store.setItem(HIGH_ROAD_SAVE_KEY,raw);return store.getItem(HIGH_ROAD_SAVE_KEY)===raw?{ok:true}:{ok:false,message:"The High Road save could not be verified."};}
      catch{return {ok:false,message:"The High Road save could not be verified."};}
    });
  }
  return {scenario,feedback:()=>latestFeedback.slice(),takePlayback(){const result=playback;playback={clips:[],failed:false};return result;},input(input:Input){
    if(inputs.length+pending.length>=4096)throw Error("This review checkpoint has reached its safe action limit.");
    const before=scenario.battle.state.log.length;
    playback={clips:[],failed:false};
    applyInput(scenario,input,playback);pending.push(input);
    if(!committing(input))return undefined;
    latestFeedback=scenario.battle.state.log.slice(before);
    inputs=inputs.concat(pending);pending=[];return persist(inputs);
  },retry(){
    if(scenario.outcome()!=="defeat")throw Error("Only a defeated chapter can be retried.");
    const result=persist([]);
    if(result.ok){scenario.reset();inputs=[];pending=[];latestFeedback=[];playback={clips:[],failed:false};}return result;
  }};
}
