import type { StorySaveStorage } from "../persistence";
import { advancePostHighRoad, hasWolfswoodBriefing, isHighRoadAdmitted, readPostHighRoadStage, type HighRoadAdmission } from "./checkpoint";
import { POST_HIGH_ROAD_CAST, POST_HIGH_ROAD_PASSAGES, POST_HIGH_ROAD_BRIEFING_INDEX, WOLFSWOOD_BRIEFING, type Passage } from "./story";
import "./view.css";
import catelynFace from "../../../assets/got-book-one/dialogue-portraits/catelyn.png";
import nedFace from "../../../assets/got-book-one/dialogue-portraits/eddard.png";
import jaimeFace from "../../../assets/got-book-one/dialogue-portraits/jaime.png";
import catelynSprite from "../../../assets/got-book-one/pixel-sprites/simplified-v02/native/catelyn_stark.png";
import nedSprite from "../../../assets/got-book-one/pixel-sprites/simplified-v02/native/eddard_stark.png";
import jaimeSprite from "../../../assets/got-book-one/pixel-sprites/simplified-v02/native/jaime_lannister.png";
import road from "../../../assets/got-book-one/wolves-of-winterfell/art/environments/wolfswood-road.png";
const faces = {catelyn:catelynFace,eddard:nedFace,jaime:jaimeFace} as const;

function element<K extends keyof HTMLElementTagNameMap>(tag:K, className?:string, text?:string):HTMLElementTagNameMap[K] {
  const node=document.createElement(tag);
  if(className) node.className=className;
  if(text!==undefined) node.textContent=text;
  return node;
}
function label(p:Passage) { return p.kind==="speech" ? POST_HIGH_ROAD_CAST[p.speaker]+" · adapted dialogue" : "Narration"; }
function sprite(source:string,role:string) {
  const image=element("img","post-road-sprite"); image.src=source; image.alt=""; image.dataset.actor=role; return image;
}

/** Only host-proven High Road escape can admit this route. The host owns the
 * admission callback and subsequent encounter; this view never writes battle
 * state. The review adapter passes isolated storage, not campaign storage. */
export function mountPostHighRoad(container:HTMLElement, storage:StorySaveStorage, onReturn:()=>void,
  onWolfswood:(()=>void)|undefined, hasCompletedHighRoad:HighRoadAdmission): void {
  const panel=element("section","post-road"); panel.dataset.testid="post-high-road";
  container.append(panel);
  let result=readPostHighRoadStage(storage);
  let launched=false;
  function retry(){
    result=readPostHighRoadStage(storage);
    if(result.status==="missing" && isHighRoadAdmitted(hasCompletedHighRoad)){
      const advanced=advancePostHighRoad(storage,undefined,hasCompletedHighRoad);
      if(!advanced.ok){render(advanced.message);return;}
      result=readPostHighRoadStage(storage);
    }
    render();
  }
  function render(message?:string){
    panel.replaceChildren(); panel.onclick=null;
    const action=(caption:string,id:string,run:()=>void)=>{
      const button=element("button",undefined,caption); button.type="button"; button.dataset.testid=id; button.onclick=run;
      return button;
    };
    const header=element("header","post-road-header");
    const context=element("p","post-road-location");
    const title=element("h2"); title.tabIndex=-1; header.append(context,title); panel.append(header);
    const footer=element("footer","post-road-footer");
    const returnButton=action("Return","post-road-return",onReturn);
    function block(text:string){
      context.textContent="Campaign checkpoint";
      title.textContent="Post-High-Road story unavailable";
      panel.append(element("p","post-road-error",text));
      footer.append(action("Retry checkpoint","post-road-retry",retry),returnButton); panel.append(footer);title.focus();
    }
    if(!isHighRoadAdmitted(hasCompletedHighRoad)){block("Complete High Road successfully before opening this story.");return;}
    if(result.status!=="valid"){block(message ?? (result.status==="missing"?"The story checkpoint has not been saved.":result.message));return;}
    const index=result.checkpoint.passageIndex;
    panel.dataset.stage=String(index);
    const passage=POST_HIGH_ROAD_PASSAGES[index];
    const briefing=index===POST_HIGH_ROAD_BRIEFING_INDEX;
    context.textContent=briefing?WOLFSWOOD_BRIEFING.location:passage.location;
    title.textContent=briefing?WOLFSWOOD_BRIEFING.heading:passage.heading;
    const shot=element("div","post-road-shot");
    shot.dataset.scene=briefing?"wolfswood":passage.scene;
    shot.dataset.shot=briefing?"wood":passage.shot;
    shot.setAttribute("aria-label","Review scene");
    if(shot.dataset.scene==="eyrie"){
      shot.append(sprite(catelynSprite,"catelyn"));
      shot.append(element("span","post-road-art-label","Eyrie environment blockout · Catelyn's existing sprite"));
    }else if(shot.dataset.scene==="capital"){
      shot.append(sprite(nedSprite,"eddard"),sprite(jaimeSprite,"jaime"));
      shot.append(element("span","post-road-art-label","Capital environment blockout · existing named sprites"));
    }else{
      const landscape=element("img","post-road-forest");
      landscape.src=road; landscape.alt=""; shot.append(landscape);
      shot.append(element("span","post-road-art-label","Existing Wolfswood road environment · no substitute Bran pose"));
    }
    shot.append(element("p","post-road-caption",briefing?"Rescue briefing":passage.caption));
    panel.append(shot);
    const exchange=element("section","post-road-exchange");
    exchange.dataset.kind=briefing?"briefing":passage.kind;
    if(!briefing && passage.kind==="speech" && passage.speaker in faces){
      const img=element("img","post-road-face"); img.src=faces[passage.speaker as keyof typeof faces]; img.alt=POST_HIGH_ROAD_CAST[passage.speaker];
      exchange.append(img);
    }
    const copy=element("div","post-road-copy");
    copy.append(element("p","post-road-speaker",briefing?"Objective":label(passage)));
    const text=element("p","post-road-text",briefing?WOLFSWOOD_BRIEFING.objective:passage.text);
    text.setAttribute("aria-live","polite");copy.append(text);exchange.append(copy);panel.append(exchange);
    if(message){const p=element("p","post-road-error",message);p.setAttribute("role","status");panel.append(p);}
    const journal=element("details","post-road-journal");
    journal.append(element("summary",undefined,"Journal · Story"));
    const history=element("ol");
    for(const prior of POST_HIGH_ROAD_PASSAGES.slice(0,index+1)){
      const item=element("li"); item.append(element("strong",undefined,prior.location+" · "+label(prior)),element("p",undefined,prior.text));history.append(item);
    }
    journal.append(history);panel.append(journal);
    const counter=element("span","post-road-progress",briefing?"Briefing saved":`${index+1} / ${POST_HIGH_ROAD_BRIEFING_INDEX}`);
    footer.append(counter,returnButton);
    if(briefing){
      if(onWolfswood){
        const start=action("Begin rescue","post-road-begin",()=>{
          if(launched)return;
          if(!hasWolfswoodBriefing(storage,hasCompletedHighRoad)){render("Reload the valid briefing and completed High Road before starting.");return;}
          launched=true;start.disabled=true;onWolfswood();
        });footer.append(start);
      }else footer.append(element("span","post-road-boundary","Story review ends here; rescue encounter is a separate workstream."));
      panel.append(footer);title.focus();return;
    }
    const next=action("Next","post-road-next",()=>{
      const advanced=advancePostHighRoad(storage,index,hasCompletedHighRoad);
      if(!advanced.ok){result=readPostHighRoadStage(storage);render(advanced.message);return;}
      result=readPostHighRoadStage(storage);render();
    });
    footer.append(next);panel.append(footer);
    panel.onclick=event=>{
      if(!(event.target as Element|null)?.closest("button,details,summary,a,input"))next.click();
    };
    next.focus();
  }
  retry();
}
