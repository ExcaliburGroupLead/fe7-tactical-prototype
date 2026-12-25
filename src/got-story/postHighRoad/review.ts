import { postHighRoadReviewStorage } from "./checkpoint";
import { mountPostHighRoad } from "./view";
const root=document.getElementById("post-road-review")!;
const storage=postHighRoadReviewStorage(localStorage);
function open(){
  root.replaceChildren();
  mountPostHighRoad(root,storage,()=>{
    root.replaceChildren();
    const button=document.createElement("button");button.type="button";button.textContent="Continue story review";button.onclick=open;root.append(button);
  },undefined,()=>true /* isolated rehearsal only; no real campaign slot */);
}
open();
