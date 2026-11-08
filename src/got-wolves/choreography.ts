import type{Stage}from'./story';
export interface Pose{x:number;y:number;texture:string;visible:boolean;flip:boolean;alpha:number;scale:number;depth?:number}
export interface Staging{background:'hill'|'road'|'home';cast:Record<string,Pose>;zoom:number;camera:[number,number];fade:number;focus:string|null}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));const mix=(a:number,b:number,t:number)=>a+(b-a)*clamp(t);
const p=(texture:string,x:number,y:number,visible=true):Pose=>({texture,x,y,visible,flip:false,alpha:1,scale:1});
export const STORY_SPEED = 2.5;
function authoredDuration(stage:Stage,line:number):number{if(stage==='sentence')return line?2600:1500;if(stage==='lesson')return line?300:1500;if(stage==='road')return 3400;if(stage==='discovery')return line?1600:2200;if(stage==='antler')return 1500;if(stage==='plea')return line?300:1500;if(stage==='promise')return line?1800:300;if(stage==='ghost')return line?1800:2400;if(stage==='home')return line?1600:2800;return 300}
export function beatDuration(stage:Stage,line:number):number{return authoredDuration(stage,line)/STORY_SPEED}
function walk(body:Pose,from:[number,number],to:[number,number],ms:number,duration:number,cycle:string,reduced:boolean){body.x=mix(from[0],to[0],ms/duration);body.y=mix(from[1],to[1],ms/duration);body.flip=to[0]<from[0];if(!reduced&&ms<duration)body.texture=`walk_${cycle}_${Math.floor(ms/140)%4}`}
const pups=['grey_wind','lady','nymeria','summer','shaggydog','ghost'];const children=['robb','sansa','arya','bran','rickon','jon'];
const homeSpots:[[number,number],[number,number],[number,number],[number,number],[number,number],[number,number]]=[[274,310],[384,310],[494,310],[274,400],[384,400],[494,400]];
export function stageAt(stage:Stage,line:number,elapsed:number,reduced=false):Staging{
 elapsed *= STORY_SPEED;
 const cast:Record<string,Pose>={ned:p('walk_ned_0',350,316),robb:p('walk_robb_0',480,330),jon:p('walk_jon_0',452,370),bran:p('walk_bran_0',390,390),gared:p('gared_bound',402,286),covered:p('gared_covered',405,308,false),theon:p('theon',535,350),guard1:p('guard',285,300),guard2:p('guard',520,272),stump:p('execution_stump',402,293),mother:p('mother_wolf',430,275,false),sansa:p('sansa',384,310,false),arya:p('arya_home',494,310,false),rickon:p('rickon',384,400,false),catelyn:p('catelyn',540,260,false),horse:p('horse',160,396,false)};
 pups.forEach((id,i)=>cast['pup_'+id]=p('pup_'+id,410+i*12,292,false));
 const out:Staging={background:'hill',cast,zoom:1.35,camera:[404,318],fade:0,focus:null};
 if(stage==='title'||stage==='judgment'){if(stage==='title'){out.zoom=1;out.camera=[384,256]}return out}
 if(stage==='sentence'){
  walk(cast.ned,[350,316],[364,286],line?1500:elapsed,1300,'ned',reduced);
  if(line===1){cast.ned.texture=elapsed<800?'action_ned_0':elapsed<1100?'action_ned_1':'action_ned_2';cast.gared.visible=elapsed<1000;cast.covered.visible=elapsed>=1000;out.fade=elapsed<800?0:elapsed<1000?clamp((elapsed-800)/120):1-clamp((elapsed-1000)/500)}
  return out;
 }
 cast.gared.visible=false;cast.covered.visible=true;cast.ned.x=364;cast.ned.y=286;
 if(stage==='lesson'){walk(cast.ned,[364,286],[354,365],line?1500:elapsed,1400,'ned',reduced);out.camera=[401,342];return out}
 out.background='road';out.zoom=1.28;out.camera=[405,300];cast.stump.visible=false;cast.covered.visible=false;cast.horse.visible=true;cast.horse.x=224;cast.horse.y=390;
 const roadStart:Record<string,[number,number]>={ned:[70,380],robb:[140,350],jon:[130,385],bran:[44,400],theon:[20,360],guard1:[0,390],guard2:[-20,410]};
 const roadEnd:Record<string,[number,number]>={ned:[300,365],robb:[440,320],jon:[410,345],bran:[276,390],theon:[330,395],guard1:[240,410],guard2:[210,380]};
 if(stage==='road'){for(const id of Object.keys(roadStart)){const cycle=['ned','robb','jon','bran'].includes(id)?id:'gared';walk(cast[id],roadStart[id],roadEnd[id],elapsed,3200,cycle,reduced);if(id==='theon'||id.startsWith('guard'))cast[id].texture=id==='theon'?'theon':'guard'}cast.horse.x=mix(-10,224,elapsed/3200);out.zoom=1.1;out.camera=[360,300];return out}
 const wood:Record<string,[number,number]>={ned:[365,322],robb:[480,325],jon:[405,332],bran:[388,354],theon:[490,345],guard1:[300,380],guard2:[274,350]};
 for(const[id,point]of Object.entries(wood)){cast[id].x=point[0];cast[id].y=point[1];cast[id].flip=point[0]>430}
 cast.mother.visible=true;
 if(stage==='discovery'&&line===0){for(const id of ['ned','robb','jon','bran'])walk(cast[id],roadEnd[id],wood[id],elapsed,2100,id,reduced);return out}
 pups.slice(0,5).forEach((id,i)=>{cast['pup_'+id].visible=true;cast['pup_'+id].x=414+i*11;cast['pup_'+id].y=287+(i%2)*7});
 if(stage==='discovery'){walk(cast.bran,wood.bran,[397,315],elapsed,1500,'bran',reduced);return out}
 cast.bran.x=397;cast.bran.y=315;
 if(stage==='antler'){walk(cast.ned,wood.ned,[375,282],elapsed,1400,'ned',reduced);return out}
 cast.ned.x=375;cast.ned.y=282;
 if(stage==='plea'){if(line===0)walk(cast.theon,wood.theon,[472,319],elapsed,1400,'gared',true);else{cast.theon.x=472;cast.theon.y=319}cast.bran.texture='bran_pup';cast.pup_summer.visible=false;return out}
 cast.theon.x=472;cast.theon.y=319;cast.bran.texture='bran_pup';cast.pup_summer.visible=false;
 // Carried pups sit over the carrier's arms, independent of their elevated y.
 for(const [pup,carrier] of [['grey_wind','robb'],['lady','ned'],['nymeria','ned'],['shaggydog','theon']])cast['pup_'+pup].depth=cast[carrier].y+101;
 if(stage==='promise'){
  if(line>0){const t=clamp(elapsed/1600);cast.pup_grey_wind.x=mix(414,477,t);cast.pup_grey_wind.y=mix(287,307,t);cast.pup_lady.x=mix(425,367,t);cast.pup_lady.y=mix(294,264,t);cast.pup_nymeria.x=mix(436,384,t);cast.pup_nymeria.y=mix(287,264,t);cast.pup_shaggydog.x=mix(458,476,t);cast.pup_shaggydog.y=mix(287,303,t)}return out;
 }
 // The five rescued pups remain with their carriers while Jon finds the sixth.
 cast.pup_grey_wind.x=477;cast.pup_grey_wind.y=307;
 cast.pup_lady.x=367;cast.pup_lady.y=264;
 cast.pup_nymeria.x=384;cast.pup_nymeria.y=264;
 cast.pup_shaggydog.x=476;cast.pup_shaggydog.y=303;
 if(stage==='ghost'){
  cast.pup_ghost.x=565;cast.pup_ghost.y=205;cast.pup_ghost.visible=true;
  walk(cast.jon,[405,332],[554,225],line?2300:elapsed,2300,'jon',reduced);
  if(line>0){cast.jon.texture='jon_ghost';cast.pup_ghost.visible=false;walk(cast.jon,[554,225],[474,311],elapsed,1700,'jon',true);cast.jon.texture='jon_ghost'}
  out.camera=[464,277];return out;
 }
 out.background='home';out.zoom=1.25;out.camera=[384,320];cast.mother.visible=false;cast.horse.visible=false;cast.guard1.visible=false;cast.guard2.visible=false;cast.theon.visible=false;cast.catelyn.visible=true;cast.ned.x=222;cast.ned.y=250;
 children.forEach((id,i)=>{const [x,y]=homeSpots[i];const a=cast[id];a.visible=true;a.x=x;a.y=y;a.flip=i%3>1;if(id==='bran')a.texture='walk_bran_0';if(id==='jon')a.texture='walk_jon_0';const puppy=cast['pup_'+pups[i]];delete puppy.depth;puppy.visible=true;puppy.x=384+(i-2.5)*18;puppy.y=350;});
 if(stage==='home'&&line===0){for(const id of ['ned','robb','jon','bran']){const target:[number,number]=[cast[id].x,cast[id].y];walk(cast[id],[650+(id==='bran'?20:0),190],target,elapsed,2700,id,reduced)}return out}
 const assigned=stage==='ending'?6:line;
 for(let i=0;i<6;i++){const child=cast[children[i]],puppy=cast['pup_'+pups[i]];if(i<assigned){const t=i===assigned-1&&stage==='home'?clamp(elapsed/1500):1;puppy.x=mix(384+(i-2.5)*18,child.x+14,t);puppy.y=mix(350,child.y+5,t);if(t===1&&i===3){child.texture='bran_pup';puppy.visible=false}if(t===1&&i===5){child.texture='jon_ghost';puppy.visible=false}}}
 if(stage==='home')out.focus=children[line-1]??null;
 return out;
}
