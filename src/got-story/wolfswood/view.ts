import { createTacticalBoardAccess } from "../tacticalBoardAccessibility";
import { reachableTiles } from "../../rules/movement";
import { canControl, distance, getEquippedWeapon, isAlive, positionKey, unitAt } from "../../rules/stats";
import { WOLFSWOOD_PROTECTED, WOLFSWOOD_RESCUERS, WOLFSWOOD_SUPPORT } from "./scenario";
import { openWolfswoodRescue, WOLFSWOOD_REVIEW_SAVE_KEY, WOLFSWOOD_RESCUE_SAVE_KEY, type WolfswoodInput } from "./tape";
import type { StorySaveStorage } from "../persistence";
import type { CombatClip } from "../../got-pov/combatPresentation";
import "./view.css";

type Play=(clips:readonly CombatClip[],done:()=>void)=>void;
/** The combined host must validate High Road victory and guarded story briefing. */
export function mountWolfswoodRescue(container:HTMLElement, storage:StorySaveStorage, onReturn:()=>void, play:Play, onContinue?:()=>void, canContinue?:()=>boolean):void {
  mount(container,storage,onReturn,play,WOLFSWOOD_RESCUE_SAVE_KEY,onContinue,canContinue);
}
export function mountWolfswoodReview(container:HTMLElement, storage:StorySaveStorage, onReturn:()=>void, play:Play):void {
  mount(container,storage,onReturn,play,WOLFSWOOD_REVIEW_SAVE_KEY);
}
function mount(container:HTMLElement, storage:StorySaveStorage, onReturn:()=>void, play:Play, key:string, onContinue?:()=>void, canContinue?:()=>boolean){
  const panel=document.createElement("section");panel.className="pov-card wolfswood-rescue";panel.dataset.testid="wolfswood-rescue";container.append(panel);
  panel.innerHTML=`<h2 tabindex="-1">Wolfswood · Rescue Bran</h2><p class="objective">Protect Bran and Osha. Clear hostile pressure directly beside Bran, then move Robb or Theon beside him and choose <strong>Secure Bran</strong>. Defeating every wildling is not required.</p><p id="ww-status" role="status" aria-live="polite"></p><section id="ww-play"><div class="battle-layout"><div id="ww-board" role="group" aria-label="Wolfswood tactical map"></div><div class="battle-controls"><div id="ww-forecast" role="status" aria-live="polite" aria-atomic="true" hidden></div><div id="ww-commands" role="group" aria-label="Battle commands"><button id="ww-back" type="button">Back</button><button id="ww-wait" type="button">Wait</button><button id="ww-attack" type="button">Attack</button><button id="ww-secure" type="button">Secure Bran</button><button id="ww-confirm" type="button">Confirm attack</button><button id="ww-end" type="button">End turn</button><button id="ww-retry" type="button">Retry chapter</button></div></div></div><p class="legend">Blue Robb, Theon · Yellow Grey Wind, Summer (review-only support) · Green Bran, Osha · Red wildlings. ◆ Protected · ! Direct threat · + reachable · × attack target. Osha is a protected neutral wildling in the preview, not a starting ally or combat target. Stats, art and wolf melee proxies are provisional.</p><p id="ww-save" role="status">Only committed actions save; tentative movement does not.</p></section><div class="ww-footer"><button id="ww-journal" type="button">Journal</button><button id="ww-continue" type="button" hidden>Continue story</button><button id="ww-return" type="button">Return to story menu</button></div><dialog id="ww-journal-dialog" aria-labelledby="ww-journal-title"><h2 id="ww-journal-title">Wolfswood Journal</h2><ol id="ww-journal-lines"></ol><p id="ww-journal-empty">No battle events yet.</p><button id="ww-journal-close" type="button">Close journal</button></dialog>`;
  const get=<T extends HTMLElement=HTMLElement>(id:string)=>panel.querySelector("#ww-"+id) as T;
  get("return").addEventListener("click",onReturn);
  let session:ReturnType<typeof openWolfswoodRescue>;
  try{session=openWolfswoodRescue(storage,key);}
  catch{get("play").hidden=true;get<HTMLButtonElement>("journal").disabled=true;get("status").textContent="The Wolfswood checkpoint could not be read; existing data is preserved. Return and try again.";return;}
  const {scenario}=session,battle=scenario.battle,grid=get("board"),status=get("status"),forecast=get("forecast");
  const continueButton=get<HTMLButtonElement>("continue");
  const canProceed=()=>scenario.outcome()==="rescued"&&session.isCurrentCheckpoint()&&!!onContinue&&!!canContinue?.();
  continueButton.addEventListener("click",()=>{if(canProceed())onContinue?.();else{get("save").textContent="A verified rescue with Bran and Osha alive is required. Reopen the saved chapter before continuing.";render();}});
  const buttons=new Map<string,HTMLButtonElement>();
  const boardAccess = createTacticalBoardAccess(grid, get("commands"));
  const commands=["back","wait","attack","secure","confirm","end","retry"] as const;
  type Command=typeof commands[number];
  const token:Record<string,string>={robb:"R",theon:"T","grey-wind":"G",summer:"S",bran:"B",osha:"O"};
  let note="",animationError="";
  const journal=get<HTMLDialogElement>("journal-dialog");
  get("journal").addEventListener("click",()=>{
    get("journal-lines").replaceChildren(...battle.state.log.map(line=>{const item=document.createElement("li");item.textContent=line;return item;}));
    get("journal-empty").hidden=battle.state.log.length>0;journal.showModal();
  });
  get("journal-close").addEventListener("click",()=>journal.close());
  grid.style.gridTemplateColumns=`repeat(${battle.state.map.width}, minmax(0, 1fr))`;
  battle.state.map.tiles.forEach((row,y)=>row.forEach((_tile,x)=>{
    const el=document.createElement("button");el.type="button";el.dataset.tile=`${String.fromCharCode(65+x)}${y+1}`;
    el.addEventListener("click",()=>{
      if(container.inert||el.disabled||el.getAttribute("aria-disabled")!=="false")return;
      run(()=>perform({tile:[x,y]}));
      if(battle.mode==="command")get(scenario.canSecure()?"secure":"wait").focus();
      else if(battle.mode==="forecast")get("confirm").focus();
    });
    grid.append(el);buttons.set(positionKey({x,y}),el);
  }));
  function perform(input:WolfswoodInput){
    const result=session.input(input);
    if(result)get("save").textContent=result.ok?"Wolfswood checkpoint saved.":result.message+" Changes are only in this session.";
  }
  for(const command of commands)get<HTMLButtonElement>(command).addEventListener("click",()=>{
    if(container.inert||(scenario.outcome()!=="in-progress"&&command!=="retry"))return;
    if(command==="retry"&&scenario.outcome()!=="defeat")return;
    run(()=>{
      if(command==="retry"){const result=session.retry();get("save").textContent=result.ok?"Chapter restarted.":result.message;}
      else perform({command});
    });
    const playback=session.takePlayback();
    if(playback.failed){animationError="The action resolved, but the animation could not play.";render();}
    if(playback.clips.length){
      try{play(playback.clips,()=>{if(panel.isConnected)focusAfterCommand();});return;}
      catch{animationError="The action resolved, but the animation could not play.";render();}
    }
    focusAfterCommand();
  });
  function focusAfterCommand(){
    if(scenario.outcome()==="defeat")get("retry").focus();
    else if(scenario.outcome()==="rescued")(canProceed()?continueButton:get("return")).focus();
    else{grid.querySelector<HTMLElement>('button[aria-disabled="false"]')?.focus();if(!grid.querySelector('button[aria-disabled="false"]'))get("back").focus();}
  }
  function run(action:()=>void){
    note="";animationError="";
    try{action();}catch(err){note=err instanceof Error?err.message:"Command unavailable.";}
    render();
  }
  function render(){
    const {state,selectedId,mode}=battle,active=scenario.outcome()==="in-progress"&&state.phase==="player";
    const moves=active&&mode==="move"&&selectedId?reachableTiles(state,selectedId):new Map();
    const targets=active&&mode==="target"?battle.targets():[];
    const selected=selectedId?state.units[selectedId]:undefined,danger=scenario.dangerIds();
    state.map.tiles.forEach((row,y)=>row.forEach((tile,x)=>{
      const point={x,y},u=unitAt(state,point),el=buttons.get(positionKey(point))!;
      const support=!!u&&WOLFSWOOD_SUPPORT.some(id=>id===u.id);
      const protectedUnit=!!u&&WOLFSWOOD_PROTECTED.some(id=>id===u.id);
      const reachable=moves.has(positionKey(point)),target=!!u&&targets.includes(u.id);
      const forecastTarget=mode==="forecast"&&u?.id===battle.targetId;
      const allowed=active&&((mode==="idle"&&!!u&&u.faction==="player"&&canControl(u))||reachable||target);
      el.textContent=u?(token[u.id]??"W"):tile.terrainId==="forest"?"♣":tile.terrainId==="wall"?"#":"·";
      el.className=[tile.terrainId,u?`unit-${u.faction}`:"",support?"unit-support":"",protectedUnit?"protected":"",u?.faction==="player"&&u.hasActed?"spent":"",reachable?"reachable":"",target?"target":"",forecastTarget?"forecast-target":"",u&&danger.includes(u.id)?"danger":""].filter(Boolean).join(" ");
      el.setAttribute("aria-label",[el.dataset.tile,tile.terrainId,u?`${u.name}, HP ${u.stats.hp}`:"",support?"Review-only controllable support":"",protectedUnit?"Protected, nonplayable":"",u&&danger.includes(u.id)?"Direct threat to Bran":"",u?.id==="osha"?"Neutral wildling; not an attack target":"",target?"attack target":"",reachable?"reachable":"",forecastTarget?"forecast defender":""].filter(Boolean).join(", "));
      el.disabled=!allowed;el.setAttribute("aria-disabled",String(!allowed));
    }));
    boardAccess.sync();
    const enable=(id:Command,value:boolean)=>{get<HTMLButtonElement>(id).disabled=!value;};
    enable("back",active&&mode!=="idle");
    enable("wait",active&&mode==="command");
    enable("attack",active&&mode==="command"&&!!selected&&!!getEquippedWeapon(state,selected.id));
    enable("secure",scenario.canSecure());
    enable("confirm",active&&mode==="forecast");
    enable("end",active&&mode==="idle");enable("retry",scenario.outcome()==="defeat");
    const f=battle.forecast();forecast.hidden=!f;get("play").classList.toggle("forecast-open",!!f);forecast.replaceChildren();
    if(f){
      const line=(text:string)=>{const p=document.createElement("p");p.textContent=text;forecast.append(p);};
      line(`Combat forecast · Range ${f.range}`);
      const detail=(side:typeof f.attacker,canStrike:boolean)=>canStrike?`${side.damage} damage · ${side.hit}% hit · ${side.crit}% crit · ${side.attackCount} strike(s)`:"No counter";
      line(`${selected!.name}: ${detail(f.attacker,true)}`);
      line(`${state.units[battle.targetId!].name}: ${detail(f.defender,f.defender.canCounter)}`);
    }
    const outcome=scenario.outcome(),bran=state.units.bran,osha=state.units.osha;
    continueButton.hidden=outcome!=="rescued"||!onContinue;continueButton.disabled=!canProceed();
    status.dataset.outcome=outcome;status.dataset.bransHp=String(bran.stats.hp);status.dataset.oshaAlive=String(isAlive(osha));
    const securedBy=scenario.securedBy();if(securedBy)status.dataset.securedBy=securedBy;else delete status.dataset.securedBy;
    const fallen=WOLFSWOOD_PROTECTED.find(id=>!isAlive(state.units[id]));
    const commandCue=scenario.canSecure()?`${selected!.name} is beside Bran. Choose Secure Bran; Back cancels the move.`:
      selected&&WOLFSWOOD_RESCUERS.some(id=>id===selected.id)&&distance(selected.position,bran.position)===1&&danger.length?"Bran is still threatened by an adjacent wildling. Clear the danger before securing him.":"Choose a command. Back cancels this move.";
    const cue=mode==="move"?"Choose a reachable tile.":mode==="command"?commandCue:mode==="target"?(targets.length?"Choose a highlighted target.":"No targets in range. Choose Back."):mode==="forecast"?"Review both sides; confirm or go Back.":"Select a blue or yellow unit.";
    const feedback=session.feedback().join(" ");
    status.textContent=outcome==="rescued"?`${state.units[securedBy!].name} secured Bran. Osha survived. Rescue complete.`:
      outcome==="defeat"?[feedback,`Rescue failed. ${fallen?state.units[fallen].name:"A protected unit"} fell. Choose Retry chapter.`].filter(Boolean).join(" "):
      [`Turn ${state.turn} · Bran ${bran.stats.hp}/${bran.stats.maxHp} HP · Osha safe.`,danger.length?"Bran is under direct threat.":"No hostile is directly beside Bran.",note||cue,mode==="idle"?feedback:"",animationError].filter(Boolean).join(" ");
  }
  render();
}

