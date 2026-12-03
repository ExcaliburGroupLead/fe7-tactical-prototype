import Phaser from "phaser";
import { ART, ANIMATION_ART } from "./assets";
import type { SecretsModel } from "./model";
import type { Stage } from "./story";
import { GRIPS, PLATFORMS, TowerController, type TowerInput, type TowerState } from "./tower";
export type Control=keyof TowerInput;
export interface TowerView {state:Readonly<TowerState>;cue:"quiet"|"warning"|"footsteps";atWindow:boolean}
export interface SecretsGame {canAdvance():boolean;advance():void;reset():void;setReducedMotion(value:boolean):void;setControl(control:Control,pressed:boolean):void;clearControls():void;tower():TowerView;destroy():void}
const STORY_SPEED = 2.5;
const idleInput=():TowerInput=>({left:false,right:false,jump:false,climb:false,listen:false});
const mix=(a:number,b:number,t:number)=>a+(b-a)*Math.max(0,Math.min(1,t));
function duration(stage:Stage,line:number,directed=false):number {if(directed&&stage==="tower"&&line===2)return 1250;if(stage==="arrival"&&line===0)return 1500;if(stage==="push")return line===0?1400:2100;if(stage==="secret")return 900;return 350;}
type Person="robert"|"ned"|"catelyn"|"sansa"|"joffrey"|"jaime"|"cersei"|"bran";
class SecretsScene extends Phaser.Scene {
  readonly towerController=new TowerController();
  private inputState=idleInput();
  private loaded=false;
  private failed:string[]=[];
  private signature="";
  private elapsed=0;
  private notifyElapsed=0;
  private reduced=false;
  private backgrounds={} as Record<"courtyard"|"crypt"|"solar"|"tower",Phaser.GameObjects.Image>;
  private cast={} as Record<Person,Phaser.GameObjects.Image>;
  private branBed!:Phaser.GameObjects.Image;
  private ledges!:Phaser.GameObjects.Graphics;
  private windowShade!:Phaser.GameObjects.Rectangle;
  private windowBorder!:Phaser.GameObjects.Rectangle;
  private fade!:Phaser.GameObjects.Rectangle;
  private weather!:Phaser.GameObjects.Graphics;
  constructor(private model:SecretsModel,private changed:()=>void,private ready:(ready:boolean,error?:string)=>void){super("winterfell-secrets");}
  preload():void {
    this.load.on("loaderror",(file:Phaser.Loader.File)=>this.failed.push(file.key));
    for(const [key,url]of Object.entries({...ART,...ANIMATION_ART}))this.load.image(key,url);
  }
  create():void {
    if(this.failed.length||Object.keys(ANIMATION_ART).filter(k=>k.startsWith('walk_bran_')).length!==4){this.ready(false,"Some chapter artwork did not load. Reload to try again.");return;}
    this.cameras.main.roundPixels=true;
    for(const key of ['courtyard','crypt','solar','tower'] as const)this.backgrounds[key]=this.add.image(0,0,key).setOrigin(0).setDepth(0);
    this.ledges=this.add.graphics().setDepth(20);this.drawLedges();
    this.windowShade=this.add.rectangle(461.5,253,83,102,0x091318,.72).setDepth(5);
    this.windowBorder=this.add.rectangle(461.5,253,85,104).setStrokeStyle(2,0xb9bb9d,.8).setDepth(18);
    for(const key of ['robert','ned','catelyn','sansa','joffrey','jaime','cersei','bran'] as Person[])this.cast[key]=this.add.image(0,0,key).setOrigin(.5,60/64).setDepth(30);
    this.branBed=this.add.image(405,405,'branBed').setOrigin(.5,92/96).setScale(.72).setDepth(29).setVisible(false);
    this.weather=this.add.graphics().setDepth(80);
    this.fade=this.add.rectangle(384,256,768,512,0x070d12,1).setScrollFactor(0).setDepth(100).setAlpha(0);
    this.loaded=true;this.reset();this.ready(true);
  }
  reset():void {this.signature="";this.elapsed=0;this.clearControls();this.towerController.reset();if(this.loaded){this.synchronize();this.changed();}}
  setReducedMotion(value:boolean):void {this.reduced=value;if(this.loaded)this.paint();}
  setControl(control:Control,pressed:boolean):void {this.inputState[control]=pressed;}
  clearControls():void {this.inputState=idleInput();}
  canAdvance():boolean {return this.loaded&&!this.model.state.paused&&!!this.model.line&&(this.model.state.stage==="climb"?this.model.state.climbComplete:this.elapsed>=duration(this.model.state.stage,this.model.state.lineIndex,this.model.directed)/STORY_SPEED);}
  advance():void {if(this.canAdvance()&&this.model.advance()){this.synchronize();this.changed();}}
  private synchronize():void {
    if(this.signature===this.model.beatId)return;
    this.signature=this.model.beatId;this.elapsed=0;this.notifyElapsed=0;this.clearControls();
    if(this.model.state.stage==="climb")this.towerController.reset();
    this.paint();
  }
  update(_time:number,delta:number):void {
    if(!this.loaded)return;
    this.towerController.setPaused(this.model.state.paused);
    if(this.model.state.paused){this.clearControls();return;}
    this.synchronize();const dt=Math.min(delta,50)/1000;this.elapsed+=dt*1000;
    if(this.model.state.stage==="climb"){
      this.towerController.step(this.inputState,dt);this.model.setHeard(this.towerController.state.fragments);
      if(this.towerController.state.completed)this.model.completeClimb();
    }
    this.paint();this.notifyElapsed+=dt;
    if(this.notifyElapsed>.1){this.notifyElapsed=0;this.changed();}
  }
  private drawLedges():void {
    this.ledges.clear();
    for(const p of PLATFORMS){
      this.ledges.fillStyle(0x202d32,1).fillRect(p.x,p.y,p.width,14).fillStyle(0xa1a69b,1).fillRect(p.x,p.y,p.width,3);
      this.ledges.lineStyle(1,0x536063,1);for(let x=p.x+28;x<p.x+p.width;x+=32)this.ledges.lineBetween(x,p.y+4,x,p.y+13);
    }
    for(const grip of GRIPS){
      this.ledges.lineStyle(2,0x333a36,1).lineBetween(grip.x-8,grip.top+10,grip.x-8,grip.bottom-8);
      for(let y=grip.top+14;y<grip.bottom;y+=25)this.ledges.fillStyle(0xcbc19a,1).fillRect(grip.x-11,y,22,4).fillStyle(0x5e665c,1).fillRect(grip.x-10,y+4,3,5).fillRect(grip.x+7,y+4,3,5);
    }
  }
  private show(key:Person,x:number,y:number,options:{flip?:boolean;texture?:string;alpha?:number;angle?:number}={}):void {
    this.cast[key].setTexture(options.texture??key).setPosition(Math.round(x),Math.round(y)).setVisible(true).setFlipX(options.flip??false).setAlpha(options.alpha??1).setAngle(options.angle??0).setScale(1);
  }
  private branFrame(climbing:boolean):string {
    if(this.reduced)return 'bran';
    const frame=Math.floor(this.elapsed/140)%4,climb=`climb_bran_${frame}`,walk=`walk_bran_${frame}`;
    return climbing&&this.textures.exists(climb)?climb:this.textures.exists(walk)?walk:'bran';
  }
  private paint():void {
    const {stage,lineIndex}=this.model.state,t=this.elapsed*STORY_SPEED;
    const towerStage=['tower','climb','secret','push'].includes(stage);
    const background=towerStage?'tower':['crypt','proposal'].includes(stage)?'crypt':['letter','aftermath','ending'].includes(stage)?'solar':'courtyard';
    for(const [key,image] of Object.entries(this.backgrounds))image.setVisible(key===background);
    Object.values(this.cast).forEach(body=>body.setVisible(false));this.ledges.setVisible(towerStage);this.windowShade.setVisible(towerStage);this.windowBorder.setVisible(towerStage);
    this.branBed.setVisible(stage==='aftermath'||stage==='ending');
    this.cameras.main.setBounds(0,0,768,towerStage?1152:512).setZoom(1);
    this.fade.setAlpha(0);this.weather.clear();
    if(towerStage){
      let x=190,y=1080;
      if(stage==='climb'){
        const state=this.towerController.state;x=state.x;y=state.y;
        this.show('bran',x,y,{flip:state.facing<0,texture:Math.abs(state.vx)>1||state.gripping?this.branFrame(state.gripping):'bran'});
        // Read-only coordinates of the painted sprite, for viewport inspection.
        // Input/tests never write the controller or substitute its clock.
        this.game.canvas.dataset.branX=String(this.cast.bran.x);
        this.game.canvas.dataset.branY=String(this.cast.bran.y);
        this.windowBorder.setStrokeStyle(2,state.completed?0xb8d1b3:0xcab77b,.9);
      }else if(stage==='secret'||stage==='push'){
        x=405;y=310;
        if(stage==='secret'&&lineIndex===1)y=mix(310,340,t/650);
        if(stage==='push'&&lineIndex===0){y=mix(340,310,t/1100);x=mix(405,415,t/1100);}
        if(stage==='push'&&lineIndex===1){y=mix(310,830,(t-250)/1500);x=mix(415,345,t/1800);this.fade.setAlpha(Math.max(0,Math.min(1,(t-650)/1000)));}
        this.show('bran',x,y,{angle:stage==='push'&&lineIndex===1&&!this.reduced?mix(0,-50,t/1500):0});
      }else if(this.model.directed&&stage==='tower'&&lineIndex===2){
        const lift=this.reduced?1:t/1250;
        x=mix(190,405,lift);y=mix(1080,310,lift);
        this.show('bran',x,y,{texture:this.branFrame(true)});
      }else this.show('bran',x,y);
      if(stage==='secret'||stage==='push'||stage==='climb'&&this.towerController.atWindow){
        this.show('cersei',472,300,{flip:true});this.show('jaime',438,299);
        if(stage==='push'&&lineIndex===0)this.show('jaime',mix(438,417,t/850),304,{flip:true});
      }
      const cameraY=stage==='secret'||stage==='push'?256:Math.max(256,Math.min(896,y-100));this.cameras.main.centerOn(384,cameraY);
    }else{
      this.cameras.main.centerOn(384,256);
      if(background==='courtyard'){
        this.show('ned',405,330);this.show('robert',stage==='arrival'&&lineIndex===0?mix(230,350,t/1400):350,330);
        this.show('catelyn',445,348);this.show('sansa',500,385);this.show('joffrey',535,372,{flip:true});this.show('cersei',565,330,{flip:true});this.show('jaime',598,353,{flip:true});
      }else if(background==='crypt'){this.show('ned',424,355,{flip:true});this.show('robert',355,355);}
      else if(stage==='aftermath'||stage==='ending'){this.show('catelyn',362,387);this.show('ned',462,411,{flip:true});}
      else{this.show('catelyn',390,347);this.show('ned',450,358,{flip:true});}
    }
    if(background==='courtyard'||towerStage){
      this.weather.fillStyle(0xd4e1db,.35);const shift=this.reduced?0:t/170;
      const top=this.cameras.main.scrollY;
      for(let i=0;i<42;i++)this.weather.fillRect(Math.floor((i*131+shift)%768),Math.floor(top+(i*79+shift*.4)%512),2,1);
    }
  }
}
export function createSecretsGame(parent:string,model:SecretsModel,onChange:()=>void,onReady:(ready:boolean,error?:string)=>void):SecretsGame {
  const scene=new SecretsScene(model,onChange,onReady);
  const game=new Phaser.Game({type:Phaser.AUTO,parent,width:768,height:512,backgroundColor:'#0a1418',pixelArt:true,roundPixels:true,scene:[scene],audio:{noAudio:true},
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{antialias:false}});
  return {canAdvance:()=>scene.canAdvance(),advance:()=>scene.advance(),reset:()=>scene.reset(),setReducedMotion:v=>scene.setReducedMotion(v),
    setControl:(key,value)=>scene.setControl(key,value),clearControls:()=>scene.clearControls(),tower:()=>({state:scene.towerController.state,cue:scene.towerController.cue,atWindow:scene.towerController.atWindow}),destroy:()=>game.destroy(true)};
}
