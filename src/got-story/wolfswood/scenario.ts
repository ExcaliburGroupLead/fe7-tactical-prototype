import { BattleController } from "../../battleController";
import { createReferenceScenario } from "../../content/referenceScenario";
import { distance, isAlive, isOnMap } from "../../rules/stats";
import type { GameState, Unit } from "../../rules/types";

export const WOLFSWOOD_CONTENT = "wolfswood-rescue-v1";
export const WOLFSWOOD_PROTECTED = ["bran", "osha"] as const;
export const WOLFSWOOD_SUPPORT = ["grey-wind", "summer"] as const;
export const WOLFSWOOD_RESCUERS = ["robb", "theon"] as const;
const layout = [
  "##....##",
  "#..f...#",
  ".......#",
  "...f...#",
  "#..f...#",
  "########",
];
const terrain: Record<string,string> = {"#":"wall",".":"plains",f:"forest"};

/** Branch-local review fixture, not adopted costume/class/weapon balance.
 * The wolves use existing melee proxies; Bran uses an unarmed stationary NPC.
 * Osha is shown as a protected neutral wildling (surrender staging abstracted).
 * No core mechanics or permanent campaign roster change. */
export function createWolfswoodRescue(): GameState {
  const state=createReferenceScenario();
  const units:Record<string,Unit>={};
  const items:GameState["itemInstances"]={};
  function place(template:string,id:string,name:string,x:number,y:number,faction:Unit["faction"],armed=true){
    const source=state.units[template];
    const u:Unit={...structuredClone(source),id,name,faction,position:{x,y},inventory:[]};
    delete u.equippedItemId;delete u.ai;
    if(armed&&source.equippedItemId){
      const itemId=`wolfswood-${id}-fixture`;
      items[itemId]={...structuredClone(state.itemInstances[source.equippedItemId]),id:itemId};
      u.inventory=[itemId];u.equippedItemId=itemId;
    }
    units[id]=u;
  }
  place("knight","robb","Robb",1,2,"player");
  place("archer","theon","Theon",1,3,"player");
  place("lord","grey-wind","Grey Wind",0,2,"player");
  place("lord","summer","Summer",0,3,"player");
  place("lord","bran","Bran",5,2,"npc",false);
  units.bran.ai={profile:"stationary"};
  place("cleric","osha","Osha",6,1,"neutral",false);
  place("bandit","wildling-near","Wildling by Bran",4,2,"enemy");
  units["wildling-near"].ai={profile:"attack-in-range"};
  place("armor","wildling-far","Wildling in woods",6,4,"enemy");
  units["wildling-far"].ai={profile:"attack-in-range"};
  state.units=units;state.itemInstances=items;
  state.map={width:layout[0].length,height:layout.length,tiles:layout.map(row=>Array.from(row,ch=>({terrainId:terrain[ch]})))};
  // An unused seize condition keeps stock required-unit defeat without
  // incorrectly winning by rout or timer. Secure is an explicit level action.
  state.objective={type:"seize",tile:{...units.bran.position}};
  state.seizeUnitId="";
  state.requiredUnitIds=[...WOLFSWOOD_PROTECTED];state.log=[];
  // Fixed review seed exercises ordinary hits/counters rather than the base fixture’s opening critical.
  state.rngState=1;
  return state;
}

export class WolfswoodRescue {
  readonly battle=new BattleController(createWolfswoodRescue);
  private rescuer:string|undefined;
  outcome():"in-progress"|"rescued"|"defeat" {
    if(WOLFSWOOD_PROTECTED.some(id=>!isAlive(this.battle.state.units[id])))return "defeat";
    return this.rescuer?"rescued":"in-progress";
  }
  securedBy(){return this.rescuer;}
  dangerIds():string[]{
    const {state}=this.battle,bran=state.units.bran;
    return Object.values(state.units).filter(u=>u.faction==="enemy"&&isOnMap(u)&&distance(u.position,bran.position)===1).map(u=>u.id);
  }
  canSecure():boolean{
    const {state,mode,selectedId}=this.battle;
    return this.outcome()==="in-progress"&&state.phase==="player"&&mode==="command"&&
      WOLFSWOOD_RESCUERS.some(id=>id===selectedId)&&state.activation?.unitId===selectedId&&
      isOnMap(state.units[selectedId!])&&distance(state.units[selectedId!].position,state.units.bran.position)===1&&this.dangerIds().length===0;
  }
  secure(){
    if(!this.canSecure())throw Error("Move Robb or Theon next to Bran and clear any immediately adjacent hostile before choosing Secure Bran.");
    const id=this.battle.selectedId!;
    // Commit an existing Wait once, then latch the scenario-only outcome.
    this.battle.execute({type:"wait",unitId:id});
    if(this.outcome()==="defeat")return;
    this.rescuer=id;
    this.battle.state.log.push(`${this.battle.state.units[id].name} secured Bran. Osha survived.`);
  }
  reset(){this.battle.restart();this.rescuer=undefined;}
}
