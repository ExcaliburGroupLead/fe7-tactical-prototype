import { createCombatPlayer, type CombatSprite } from "../got-pov/combatPlayer";
import type { CombatClip } from "../got-pov/combatPresentation";
import type { BattleUnit } from "../got-pov/types";
import { ART, ANIMATION_ART } from "./assets";
import "./styles.css";

const embedded = new URLSearchParams(location.search).get("integrated") === "1" && window.parent !== window;
// Explicit review-only content bindings. These never enter campaign state.
const sprites: Record<string, CombatSprite> = {
  waymar: { ready: ART.waymar, prepare: ANIMATION_ART.action_waymar_0, strike: ANIMATION_ART.action_waymar_2, recover: ANIMATION_ART.action_waymar_3, defeated: ART.waymar_fallen },
  other: { ready: ART.other, prepare: ANIMATION_ART.action_other_0, strike: ANIMATION_ART.action_other_2, recover: ANIMATION_ART.action_other_3 },
  wight: { ready: ART.wight, prepare: ANIMATION_ART.action_wight_0, strike: ANIMATION_ART.action_wight_2, recover: ANIMATION_ART.action_wight_3 },
  will: { ready: ART.will, defeated: ART.will_fallen },
  gared: { ready: ART.gared }
};
const unit = (id: string, name: string, team: "player" | "enemy", ranged = false, medic = false): BattleUnit => ({
  id, name, team, classId: medic ? "medic" : ranged ? "archer" : "soldier", position: {x: team === "player" ? 0 : 1,y:0},
  hp:24,maxHp:24,power:8,guard:3,movement:5,minRange:1,maxRange:ranged ? 2 : 1,healingPower:medic ? 8 : 0,healingCharges:3,moved:false,acted:false
});
const clip = (actor: BattleUnit, target: BattleUnit, type: "attack" | "heal" = "attack", defeated = false): CombatClip => ({
  id:`review-${actor.id}-${target.id}`,type,actor,target,hpBefore:type === "heal" ? 12 : 24,hpAfter:type === "heal" ? 20 : defeated ? 0 : 16,
  amount: type === "heal" ? 8 : defeated ? 24 : 8,defeated,durationMs:type === "heal" ? 650 : 900,ranged:actor.maxRange > 1
});
const cases: Record<string, { title:string; note:string; clips:CombatClip[] }> = {
  duel: {title:"Steel against ice",note:"Waymar and the Other · existing action frames. Timing study, not a new story outcome.",clips:[clip(unit("waymar","Waymar Royce","player"),unit("other","The Other","enemy"))]},
  wight: {title:"The fallen rise",note:"Existing wight attack and Will still. Hurt holds the ready pose; no climbing frames used as combat.",clips:[clip(unit("wight","The fallen ranger","enemy"),unit("will","Will","player"))]},
  defeat: {title:"A final blow",note:"Existing Waymar fallen pose, held at the resolved result. Review fixture only.",clips:[clip(unit("other","The Other","enemy"),unit("waymar","Waymar Royce","player"),"attack",true)]},
  bow: {title:"At a distance",note:"Neutral archer fallback · projectile, impact and HP timing. Cast bow poses still needed.",clips:[clip(unit("bow","Company archer","player",true),unit("raider","Training opponent","enemy"))]},
  care: {title:"A moment of care",note:"Neutral medic fallback · nonmagical care. Gared uses his existing still; dedicated care/hurt poses still needed.",clips:[clip(unit("medic","Field medic","player",false,true),unit("gared","Gared","player"),"heal")]},
  exchange: {title:"An exchange of blows",note:"Neutral opening, counterattack and follow-up. Each label follows the supplied clip; the renderer resolves no combat.",clips:[]}
};
const a=unit("guard","Company guard","player"), b=unit("raider","Training opponent","enemy");
cases.exchange.clips = [clip(a,b),clip({...b,hp:16},a),{...clip({...a,hp:16},{...b,hp:16}),hpBefore:16,hpAfter:8}].map((c,i)=>({...c,id:`exchange-${i}`,exchangeId:"review-exchange",strikeRole:(["initial","counter","followup"] as const)[i]}));

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
<header class="workshop-header"><a class="wordmark" href="./got-visual.html">ICE <span>&</span> STEEL</a><span>VISUAL DEVELOPMENT / 01</span>${embedded ? '<span>INTEGRATED REVIEW</span>' : import.meta.env.DEV ? '<a href="./got-game.html">Open game</a>' : '<span>REVIEW BUILD</span>'}</header>
<main><section class="intro"><p class="eyebrow">GAME OF THRONES × FIRE EMBLEM</p><h1>A new frame<br>for every encounter.</h1><p>A battle presentation workshop using our existing sprites. Select a scene to review its motion, silhouettes and combat feedback.</p></section>
<div class="workspace"><aside aria-label="Review scenes"><p class="eyebrow">SCENE STUDIES</p><nav>${Object.entries(cases).map(([id,c],i)=>`<button type="button" data-case="${id}" aria-pressed="false"><span>0${i+1}</span>${c.title}</button>`).join("")}</nav><label class="motion"><input id="reduce" type="checkbox"> Reduce motion</label><p class="aside-note">Integrated visual workshop.<br>No campaign saves are read or written.</p></aside>
<section class="stage"><div class="scene-heading"><div><p class="eyebrow">BATTLE FRAME / LIVE PREVIEW</p><h2 id="scene-title"></h2></div><button id="replay" type="button">Replay scene</button></div><div id="preview"></div><p id="scene-note" class="scene-note"></p></section></div>
<section class="asset-section"><div><p class="eyebrow">FROM OUR ART LIBRARY</p><h2>One world. Distinct silhouettes.</h2><p>Native sprites at 2× scale. Existing action poses are used where available; missing poses hold the ready stance.</p></div><div class="roster">${Object.entries(sprites).map(([id,s])=>`<figure><img src="${s.ready}" width="128" height="128" alt="${id === "other" ? "The Other" : id} existing pixel sprite"><figcaption>${id === "other" ? "The Other" : id}<small>${s.strike ? "Action frames" : "Still / poses pending"}</small></figcaption></figure>`).join("")}</div></section>
<footer>64 × 64 native frames · Shared ground anchor · Existing playback clock<br>Visual fixtures are not authored encounters or approved character classes.</footer></main>`;
if (embedded) document.querySelector<HTMLAnchorElement>(".wordmark")?.removeAttribute("href");
const reduced = document.querySelector<HTMLInputElement>("#reduce")!;
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
reduced.checked=motionQuery.matches;
let selected="duel";
const player=createCombatPlayer(document.querySelector("#preview")!,{onComplete(){},spriteFor:u=>sprites[u.id]});
function play(){player.play(cases[selected].clips,reduced.checked);}
function select(id:string){selected=id;document.querySelector("#scene-title")!.textContent=cases[id].title;document.querySelector("#scene-note")!.textContent=cases[id].note;document.querySelectorAll<HTMLButtonElement>("[data-case]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.case===id)));play();}
document.querySelectorAll<HTMLButtonElement>("[data-case]").forEach(b=>b.addEventListener("click",()=>select(b.dataset.case!)));
document.querySelector("#replay")!.addEventListener("click",play);
reduced.addEventListener("change",play);
motionQuery.addEventListener("change",e=>{reduced.checked=e.matches;play();});
// Warm every selected local pose before first playback; failures retain SVG fallback.
await Promise.all(Object.values(sprites).flatMap(s=>Object.values(s)).map(src=>new Promise<void>(resolve=>{const img=new Image();img.onload=()=>resolve();img.onerror=()=>resolve();img.src=src;})));
select(selected);
