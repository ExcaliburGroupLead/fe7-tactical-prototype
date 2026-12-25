import type { CombatClip } from "../../src/got-pov/combatPresentation";
if(import.meta.env.DEV)void boot();
async function boot(){
  const [{mountWolfswoodReview},{createCombatPlayer}]=await Promise.all([
    import("../../src/got-story/wolfswood/view"),import("../../src/got-pov/combatPlayer")
  ]);
  const host=document.querySelector<HTMLElement>("#review-board")!;
  let done:(()=>void)|undefined;
  const player=createCombatPlayer(document.querySelector<HTMLElement>("#review-combat")!,{
    onComplete:()=>{player.cancel();host.inert=false;const callback=done;done=undefined;callback?.();},
    onError:()=>{const p=document.querySelector("#review-notice")!;p.textContent="The action resolved, but its animation could not play. Review checkpoint preserved.";}
  });
  const play=(clips:readonly CombatClip[],complete:()=>void)=>{
    done=complete;host.inert=true;
    try{player.play(clips,matchMedia("(prefers-reduced-motion: reduce)").matches);}
    catch(err){host.inert=false;done=undefined;throw err;}
    if(player.isPlaying())document.querySelector<HTMLButtonElement>("#pov-combat-skip")?.focus({preventScroll:true});
  };
  mountWolfswoodReview(host,localStorage,()=>location.reload(),play);
  host.querySelector("#ww-return")!.textContent="Reload review";
  document.querySelector<HTMLElement>("#unavailable")!.hidden=true;
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&player.isPlaying()){event.preventDefault();player.skip();}});
  window.addEventListener("pagehide",event=>{host.inert=false;done=undefined;if(event.persisted)player.cancel();else player.destroy();});
}
