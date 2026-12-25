import type {StorySaveStorage} from "../persistence";
import {advancePostWolfswood,isWolfswoodAdmitted,readPostWolfswoodStage,type WolfswoodAdmission} from "./checkpoint";
import {POST_WOLFSWOOD_CAST,POST_WOLFSWOOD_PASSAGES,POST_WOLFSWOOD_END_INDEX,type Passage} from "./story";
import "../postHighRoad/view.css";
import "./view.css";
import catelynFace from "../../../assets/got-book-one/dialogue-portraits/catelyn.png";
import catelynSprite from "../../../assets/got-book-one/pixel-sprites/simplified-v02/native/catelyn_stark.png";
import road from "../../../assets/got-book-one/wolves-of-winterfell/art/environments/wolfswood-road.png";
import courtyard from "../../../assets/got-book-one/wolves-of-winterfell/art/environments/winterfell-courtyard.png";
function element<K extends keyof HTMLElementTagNameMap>(tag:K,cls?:string,text?:string):HTMLElementTagNameMap[K]{
  const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;
}
const label=(p:Passage)=>p.kind==="speech"?POST_WOLFSWOOD_CAST[p.speaker]+" · adapted dialogue":"Narration";

/** Admission belongs to the host's validated rescue replay. This view owns only
 * its strictly ordered story checkpoint, and never modifies combat or roster. */
export function mountPostWolfswood(container:HTMLElement,storage:StorySaveStorage,onReturn:()=>void,hasCompletedWolfswood:WolfswoodAdmission):void{
  const panel=element("section","post-road post-wolfswood");panel.dataset.testid="post-wolfswood";container.append(panel);
  let result=readPostWolfswoodStage(storage);
  function retry(){
    result=readPostWolfswoodStage(storage);
    if(result.status==="missing"&&isWolfswoodAdmitted(hasCompletedWolfswood)){
      const advanced=advancePostWolfswood(storage,undefined,hasCompletedWolfswood);
      if(!advanced.ok){render(advanced.message);return;}
      result=readPostWolfswoodStage(storage);
    }render();
  }
  function render(message?:string){
    panel.replaceChildren();panel.onclick=null;
    function action(caption:string,id:string,run:()=>void){
      const b=element("button",undefined,caption);b.type="button";b.dataset.testid=id;b.onclick=run;return b;
    }
    const header=element("header","post-road-header"),context=element("p","post-road-location"),title=element("h2");
    title.tabIndex=-1;header.append(context,title);panel.append(header);
    const footer=element("footer","post-road-footer"),returnButton=action("Return","post-wood-return",onReturn);
    function block(text:string){
      context.textContent="Campaign checkpoint";title.textContent="Post-Wolfswood story unavailable";
      panel.append(element("p","post-road-error",text));footer.append(action("Retry checkpoint","post-wood-retry",retry),returnButton);panel.append(footer);title.focus();
    }
    if(!isWolfswoodAdmitted(hasCompletedWolfswood)){block("Complete the Wolfswood rescue successfully before opening this story.");return;}
    if(result.status!=="valid"){block(message??(result.status==="missing"?"The story checkpoint has not been saved.":result.message));return;}
    const index=result.checkpoint.passageIndex,finished=index===POST_WOLFSWOOD_END_INDEX;
    panel.dataset.stage=String(index);
    const passage=POST_WOLFSWOOD_PASSAGES[finished?POST_WOLFSWOOD_END_INDEX-1:index];
    context.textContent=passage.location;title.textContent=finished?"Vale sequence complete":passage.heading;
    const shot=element("div","post-road-shot");shot.dataset.scene=passage.scene;shot.setAttribute("aria-label","Review scene");
    if(passage.scene==="wolfswood"||passage.scene==="winterfell"){
      const art=element("img","post-road-forest");art.alt="";art.src=passage.scene==="wolfswood"?road:courtyard;shot.append(art);
      shot.append(element("span","post-road-art-label","Existing location artwork · no substitute Osha or Bran pose"));
    }else{
      if(passage.scene==="hall"||passage.scene==="godswood"){
        const actor=element("img","post-road-sprite");actor.alt="";actor.src=catelynSprite;actor.dataset.actor="catelyn";shot.append(actor);
      }
      shot.append(element("span","post-road-art-label",passage.scene==="gate"?"Bloody Gate environment prototype":"Eyrie environment prototype · Catelyn's existing sprite; other cast art pending"));
    }
    shot.append(element("p","post-road-caption",finished?"Cinematic complete":passage.caption));panel.append(shot);
    const exchange=element("section","post-road-exchange");exchange.dataset.kind=finished?"narration":passage.kind;
    if(!finished&&passage.kind==="speech"){
      if(passage.speaker==="catelyn"){
        const face=element("img","post-road-face");face.alt="Catelyn Stark";face.src=catelynFace;exchange.append(face);
      }else{
        const placeholder=element("span","post-wood-missing-face","Portrait pending · "+POST_WOLFSWOOD_CAST[passage.speaker]);
        exchange.append(placeholder);
      }
    }
    const copy=element("div","post-road-copy");copy.append(element("p","post-road-speaker",finished?"Scene complete":label(passage)));
    const text=element("p","post-road-text",finished?"The story is saved here. No later chapter or encounter is unlocked by this cinematic.":passage.text);
    text.setAttribute("aria-live","polite");copy.append(text);exchange.append(copy);panel.append(exchange);
    if(message){const status=element("p","post-road-error",message);status.setAttribute("role","status");panel.append(status);}
    const journal=element("details","post-road-journal");journal.append(element("summary",undefined,"Journal · Story"));
    const list=element("ol");
    for(const p of POST_WOLFSWOOD_PASSAGES.slice(0,index+1)){
      const item=element("li");item.append(element("strong",undefined,p.location+" · "+label(p)),element("p",undefined,p.text));list.append(item);
    }journal.append(list);panel.append(journal);
    footer.append(element("span","post-road-progress",finished?"Story saved":`${index+1} / ${POST_WOLFSWOOD_END_INDEX}`),returnButton);
    if(finished){panel.append(footer);title.focus();return;}
    const next=action(index===POST_WOLFSWOOD_END_INDEX-1?"Finish scene":"Next","post-wood-next",()=>{
      const advanced=advancePostWolfswood(storage,index,hasCompletedWolfswood);
      if(!advanced.ok){result=readPostWolfswoodStage(storage);render(advanced.message);return;}
      result=readPostWolfswoodStage(storage);render();
    });
    footer.append(next);panel.append(footer);
    panel.onclick=event=>{if(!(event.target as Element|null)?.closest("button,details,summary,a,input"))next.click();};
    next.focus();
  }
  retry();
}
