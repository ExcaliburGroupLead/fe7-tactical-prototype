import {postWolfswoodReviewStorage} from "./checkpoint";
import {mountPostWolfswood} from "./view";
const root=document.getElementById("post-wood-review")!;
const storage=postWolfswoodReviewStorage(localStorage);
function open(){
  root.replaceChildren();mountPostWolfswood(root,storage,()=>{
    root.replaceChildren();
    const button=document.createElement("button");button.type="button";button.textContent="Continue story review";button.onclick=open;root.append(button);
  },()=>true /* isolated rehearsal only; cannot write canonical post-rescue slot */);
}
open();
