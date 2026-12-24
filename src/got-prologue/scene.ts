import Phaser from "phaser";
import { ART, ANIMATION_ART, FX_ART, type ArtKey } from "./assets";
import { WORLD, type PrologueModel } from "./model";
import { beatDuration, stageAt, type CastId, type Pose } from "./choreography";
import { copyTutorialView, provisionalPosition, TUTORIAL_MOVE_MS, tutorialStaging, tutorialTargetAt, type TutorialView, type TutorialRect } from "./tutorialPresentation";

export type { TutorialView } from "./tutorialPresentation";

export interface PrologueGame {
  canAdvance(): boolean;
  isMoving(): boolean;
  advance(): void;
  previous(): void;
  reset(): void;
  setReducedMotion(value: boolean): void;
  setTutorialView(view: TutorialView | null): void;
  /** Coordinates in the browser viewport, using the last rendered camera. */
  projectWorld(x: number, y: number): { x: number; y: number } | null;
  tutorialOutlineRects(): TutorialRect[];
  destroy(): void;
}

class ForestScene extends Phaser.Scene {
  private loaded = false;
  private failed: string[] = [];
  private reducedMotion = false;
  private signature = "";
  private elapsed = 0;
  private ambientElapsed = 0;
  private advanceReady = false;
  private tutorialView: TutorialView | null = null;
  private tutorialSignature = "";
  private moveElapsed = 0;
  private settled: TutorialView["settled"];
  private cast = {} as Record<CastId, Phaser.GameObjects.Image>;
  private watchers: Phaser.GameObjects.Image[] = [];
  private fx = {} as Record<keyof typeof FX_ART, Phaser.GameObjects.Sprite>;
  private shadows!: Phaser.GameObjects.Graphics;
  private weather!: Phaser.GameObjects.Graphics;
  private shade!: Phaser.GameObjects.Rectangle;
  private tutorialInk!: Phaser.GameObjects.Graphics;

  private snow = Array.from({ length: 72 }, (_, i) => ({ x: (i * 137 + 43) % 768, y: (i * 79 + 11) % 512, speed: 7 + i % 13 }));

  constructor(private model: PrologueModel, private changed: () => void, private ready: (loaded: boolean, error?: string) => void, private tutorialTarget?: (id: string) => void) { super("haunted-forest"); }
  preload(): void {
    this.load.on("loaderror", (file: Phaser.Loader.File) => this.failed.push(file.key));
    for (const [key,url] of Object.entries({...ART,...ANIMATION_ART})) this.load.image(key,url);
    this.load.spritesheet("fx-parry",FX_ART.parry,{frameWidth:200,frameHeight:112,endFrame:24});
    this.load.spritesheet("fx-slash",FX_ART.slash,{frameWidth:136,frameHeight:104,endFrame:18});
    this.load.spritesheet("fx-shatter",FX_ART.shatter,{frameWidth:224,frameHeight:112,endFrame:67});
  }
  create(): void {
    if(this.failed.length || Object.keys(ANIMATION_ART).length!==32) { this.ready(false,"Some animation artwork did not load. Reload to try again.");return; }
    this.cameras.main.roundPixels=true;
    this.cameras.main.setBounds(0,0,768,512);
    this.add.image(0,0,"ground").setOrigin(0).setDepth(0);
    this.shadows=this.add.graphics().setDepth(80);
    this.prop("shelter",208,181);this.prop("firepit",304,213);this.prop("sentinel",560,209);
    this.prop("rocks",208,284);this.prop("birch",615,333);this.prop("pine",495,350);
    this.prop("horse_black",446,419);this.prop("horse_brown",484,441).setFlipX(true);
    const staging=stageAt("title",0,0);
    for(const [id,p] of Object.entries(staging.cast)) {
      const body=this.add.image(p.x,p.y,p.texture);
      body.setOrigin(.5,(body.height-4)/body.height);
      this.cast[id as CastId]=body;
    }
    this.watchers=staging.watchers.map(p=>this.add.image(p.x,p.y,"other").setOrigin(.5,60/64));
    this.shade=this.add.rectangle(384,256,768,512,0x071521,1).setDepth(900);
    this.weather=this.add.graphics().setDepth(920);
    this.fx.parry=this.add.sprite(0,0,"fx-parry").setOrigin(100/200,96/112).setScale(.42).setDepth(930);
    this.fx.slash=this.add.sprite(0,0,"fx-slash").setOrigin(44/136,92/104).setScale(.48).setDepth(930);
    this.fx.shatter=this.add.sprite(0,0,"fx-shatter").setOrigin(68/224,90/112).setScale(.40).setDepth(930);
    this.tutorialInk=this.add.graphics().setDepth(940);

    this.input.on("pointerdown",(pointer:Phaser.Input.Pointer)=>{
      if(!this.loaded||this.model.state.paused||!this.tutorialView?.hold)return;
      const point=this.cameras.main.getWorldPoint(pointer.x,pointer.y);
      const actors=(["will","waymar","gared","other"] as const).map(id=>({id,x:this.cast[id].x,y:this.cast[id].y,visible:this.cast[id].visible&&this.cast[id].alpha>.3}));
      const target=tutorialTargetAt(point,actors,this.tutorialView.markers);
      if(target)this.tutorialTarget?.(target);
    });
    this.loaded=true;this.reset();this.ready(true);
  }
  private prop(key: ArtKey,x:number,y:number):Phaser.GameObjects.Image {
    const image=this.add.image(x,y,key);return image.setOrigin(.5,(image.height-4)/image.height).setDepth(y+100);
  }
  setReducedMotion(value:boolean):void {this.reducedMotion=value;if(this.loaded)this.paint();}
  setTutorialView(view:TutorialView|null):void {
    const signature=`${this.model.state.stage}:${this.model.state.lineIndex}`;
    if(this.loaded)this.synchronize();
    if(view?.hold&&!this.tutorialView?.hold)this.elapsed=0;
    if (this.tutorialView?.hold && !view?.hold && this.tutorialView.preview) this.settled = { ...this.tutorialView.preview };
    const before = JSON.stringify(this.tutorialView?.preview);
    if (before !== JSON.stringify(view?.preview)) this.moveElapsed = 0;
    this.tutorialView=copyTutorialView(view);this.tutorialSignature=signature;
    if(this.loaded)this.paint();
  }
  isMoving():boolean { return !!this.tutorialView?.preview && !this.reducedMotion && this.moveElapsed < TUTORIAL_MOVE_MS; }
  projectWorld(x:number,y:number):{x:number;y:number}|null {
    if(!this.loaded)return null;
    const point=this.cameras.main.matrixCombined.transformPoint(x,y);
    const bounds=this.game.canvas.getBoundingClientRect();
    return {x:bounds.left+point.x*bounds.width/WORLD.pixelWidth,y:bounds.top+point.y*bounds.height/WORLD.pixelHeight};
  }
  tutorialOutlineRects(): TutorialRect[] {
    if (!this.loaded || !this.tutorialView?.hold) return [];
    return (["will","waymar","gared","other"] as const).flatMap(id => {
      const body = this.cast[id];
      if (!body.visible || body.alpha <= .3) return [];
      // Match paintTutorial's outline plus its larger selected stroke.
      const tl = this.projectWorld(body.x - 17, body.y - 33);
      const br = this.projectWorld(body.x + 17, body.y + 5);
      return tl && br ? [{left:tl.x,top:tl.y,width:br.x-tl.x,height:br.y-tl.y}] : [];
    });
  }
  reset():void {this.settled=undefined;this.moveElapsed=0;this.signature="";this.elapsed=0;this.advanceReady=false;this.tutorialView=null;this.tutorialSignature="";if(this.loaded){this.synchronize();this.changed();}}
  canAdvance():boolean {return this.loaded&&!this.model.state.paused&&!this.tutorialView?.hold&&!!this.model.line&&this.elapsed>=beatDuration(this.model.state.stage,this.model.state.lineIndex);}
  advance():void {if(this.canAdvance()&&this.model.advance()){this.synchronize();this.changed();}}
  previous():void {if(this.loaded&&!this.model.state.paused&&this.model.previous()){this.synchronize();this.changed();}}
  private synchronize():void {
    const signature=`${this.model.state.stage}:${this.model.state.lineIndex}`;
    if(signature===this.signature)return;
    if(signature!==this.tutorialSignature)this.tutorialView=null;
    this.settled=undefined;this.moveElapsed=0;this.signature=signature;this.elapsed=0;this.advanceReady=false;this.paint();
  }
  update(_time:number,delta:number):void {
    if(!this.loaded||this.model.state.paused)return;
    this.synchronize();const step=Math.min(delta,50);const wasMoving=this.isMoving();if(!this.tutorialView?.hold)this.elapsed+=step*4;this.moveElapsed+=step;this.ambientElapsed+=step;this.paint();
    if(wasMoving&&!this.isMoving())this.changed();
    const ready=this.canAdvance();if(ready!==this.advanceReady){this.advanceReady=ready;this.changed();}
  }
  private apply(body:Phaser.GameObjects.Image,p:Pose):void {
    body.setTexture(p.texture).setPosition(Math.round(p.x),Math.round(p.y)).setVisible(p.visible).setFlipX(p.flip)
      .setAlpha(p.alpha).setAngle(p.angle).setScale(1,p.scaleY).setDepth(p.depth??p.y+100);
  }
  private paint():void {
    const {stage,lineIndex}=this.model.state;
    const staging=tutorialStaging(stage,lineIndex,this.elapsed,this.reducedMotion,this.tutorialView);
    const position = this.tutorialView && provisionalPosition(this.tutorialView,this.moveElapsed,this.reducedMotion);
    if (position && this.tutorialView?.preview) {
      const id=this.tutorialView.preview.actor, actor=staging.cast[id];
      actor.x=position.x;actor.y=position.y;
      if(this.isMoving())actor.texture=`walk_${id}_${Math.floor(this.moveElapsed/70)%4}`;
      if(id==="gared"){staging.cast.horse.x=position.x+23;staging.cast.horse.y=position.y-14;}
    }
    if(!this.tutorialView?.hold && this.settled){
      const actor=staging.cast[this.settled.actor];
      if(stage==="approach") {actor.x=this.settled.x;actor.y=this.settled.y;actor.texture="will";}
      if(stage==="escape") {
        const t=Math.min(1,this.elapsed/3100);actor.x=this.settled.x+(185-this.settled.x)*t;actor.y=this.settled.y+(540-this.settled.y)*t;
        staging.cast.horse.x=actor.x+23;staging.cast.horse.y=actor.y-14;
      }
    }
    for(const [id,p] of Object.entries(staging.cast))this.apply(this.cast[id as CastId],p);
    staging.watchers.forEach((p,i)=>this.apply(this.watchers[i],p));
    this.cameras.main.setZoom(staging.zoom).centerOn(...staging.camera);
    this.shade.setAlpha(staging.darkness);
    this.shadows.clear().fillStyle(0x132d3e,.23);
    for(const id of ["will","waymar","gared","other","wight"] as CastId[]) {
      const p=staging.cast[id];if(p.visible&&p.alpha>.3&&p.depth!==800)this.shadows.fillEllipse(Math.round(p.x),Math.round(p.y-2),22,7);
    }
    this.weather.clear().fillStyle(0xdce9f1,.52);
    for(const p of this.snow){const t=this.reducedMotion?0:this.ambientElapsed/1000;this.weather.fillRect(Math.floor((p.x+t*5)%768),Math.floor((p.y+t*p.speed)%512),1,2);}
    this.paintTutorial();
    Object.values(this.fx).forEach(f=>f.setVisible(false));
    if(this.reducedMotion||this.tutorialView?.hold)return;
    if(stage==="duel"&&this.elapsed<3300){
      const t=this.elapsed%1100;
      if(t>=330&&t<1050)this.fx.slash.setPosition(414,242).setFlipX(false).setFrame(Math.min(18,Math.floor((t-330)/1000*24))).setVisible(true);
      if(t>=400)this.fx.parry.setPosition(435,232).setFrame(Math.min(24,Math.floor((t-400)/1000*24))).setVisible(true);
    }
    if(stage==="shatter"&&this.elapsed>=550&&this.elapsed<2400){
      // Start after the upstream block bursts: only flying frost/sword fragments belong in this scene.
      this.fx.shatter.setPosition(427,226).setFrame(Math.min(67,Math.floor(((this.elapsed-550)/1000+.71)*24))).setVisible(true);
    }
  }
  private paintTutorial():void {
    const view=this.tutorialView;
    this.tutorialInk.clear();
    if(view?.hold){
      // A square, 32-world-pixel grid stays legible over the forest. Only the
      // highlighted destination is traversable in this authored lesson.
      this.tutorialInk.lineStyle(1,0xd9e8c2,.32);
      for(let x=0;x<=768;x+=32)this.tutorialInk.lineBetween(x,0,x,512);
      for(let y=0;y<=512;y+=32)this.tutorialInk.lineBetween(0,y,768,y);
      if(view.selected && view.route) for(const [x,y] of view.route.slice(1))
        this.tutorialInk.fillStyle(0x247cdf,.45).fillRect(x-15,y-15,30,30).lineStyle(1,0xcce8ff,.95).strokeRect(x-16,y-16,32,32);
      for(const marker of view.markers??[])
        this.tutorialInk.fillStyle(0x499aff,.6).fillRect(marker.x-16,marker.y-16,32,32).lineStyle(2,0xe7f5ff,1).strokeRect(marker.x-16,marker.y-16,32,32);
      const lessonActor=this.model.state.stage==="approach"?"will":this.model.state.stage==="escape"?"gared":"waymar";
      for(const id of ["will","waymar","gared","other"] as const){
        const body=this.cast[id];if(!body.visible||body.alpha<=.3)continue;
        const color=id==="other"?0xef5555:id===lessonActor?0x4c9cff:0x56cf8a;
        this.tutorialInk.fillStyle(color,.65).fillRect(body.x-13,body.y-3,26,6).lineStyle(view.selected===id?3:1,color,1).strokeRect(body.x-15,body.y-31,30,34);
      }
    }
    // Observation only: these attributes report sprite positions, never accept game state.
    const canvas=this.game.canvas;
    for(const id of ["will","waymar","gared","other"] as const){
      const body=this.cast[id];canvas.setAttribute(`data-tutorial-${id}`,`${body.x},${body.y}`);
      canvas.setAttribute(`data-tutorial-${id}-visible`,String(body.visible&&body.alpha>0));
    }
    if(view?.preview)canvas.setAttribute("data-tutorial-preview",`${view.preview.x},${view.preview.y}`);
    else canvas.removeAttribute("data-tutorial-preview");
    canvas.setAttribute("data-tutorial-moving",String(this.isMoving()));
    canvas.setAttribute("data-tutorial-grid",String(!!view?.hold));
    canvas.setAttribute("data-tutorial-hold",String(!!view?.hold));
    canvas.setAttribute("data-tutorial-passage",this.signature);
  }
}

export function createPrologueGame(parent:string,model:PrologueModel,onChange:()=>void,onReady:(ready:boolean,error?:string)=>void,onTutorialTarget?:(id:string)=>void):PrologueGame {
  const scene=new ForestScene(model,onChange,onReady,onTutorialTarget);
  const game=new Phaser.Game({type:Phaser.AUTO,parent,width:WORLD.pixelWidth,height:WORLD.pixelHeight,
    backgroundColor:"#0b1a22",pixelArt:true,roundPixels:true,scene:[scene],audio:{noAudio:true},
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{antialias:false,transparent:false}});
  return {canAdvance:()=>scene.canAdvance(),isMoving:()=>scene.isMoving(),advance:()=>scene.advance(),previous:()=>scene.previous(),reset:()=>scene.reset(),
    setReducedMotion:value=>scene.setReducedMotion(value),setTutorialView:view=>scene.setTutorialView(view),projectWorld:(x,y)=>scene.projectWorld(x,y),tutorialOutlineRects:()=>scene.tutorialOutlineRects(),destroy:()=>game.destroy(true)};
}
