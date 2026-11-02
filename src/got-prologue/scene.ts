import Phaser from "phaser";
import { ART, ANIMATION_ART, FX_ART, type ArtKey } from "./assets";
import { WORLD, type PrologueModel } from "./model";
import { beatDuration, stageAt, type CastId, type Pose } from "./choreography";

export interface PrologueGame {
  canAdvance(): boolean;
  advance(): void;
  previous(): void;
  reset(): void;
  setReducedMotion(value: boolean): void;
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
  private cast = {} as Record<CastId, Phaser.GameObjects.Image>;
  private watchers: Phaser.GameObjects.Image[] = [];
  private fx = {} as Record<keyof typeof FX_ART, Phaser.GameObjects.Sprite>;
  private shadows!: Phaser.GameObjects.Graphics;
  private weather!: Phaser.GameObjects.Graphics;
  private shade!: Phaser.GameObjects.Rectangle;
  private snow = Array.from({ length: 72 }, (_, i) => ({ x: (i * 137 + 43) % 768, y: (i * 79 + 11) % 512, speed: 7 + i % 13 }));

  constructor(private model: PrologueModel, private changed: () => void, private ready: (loaded: boolean, error?: string) => void) { super("haunted-forest"); }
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
    this.loaded=true;this.reset();this.ready(true);
  }
  private prop(key: ArtKey,x:number,y:number):Phaser.GameObjects.Image {
    const image=this.add.image(x,y,key);return image.setOrigin(.5,(image.height-4)/image.height).setDepth(y+100);
  }
  setReducedMotion(value:boolean):void {this.reducedMotion=value;if(this.loaded)this.paint();}
  reset():void {this.signature="";this.elapsed=0;this.advanceReady=false;if(this.loaded){this.synchronize();this.changed();}}
  canAdvance():boolean {return this.loaded&&!this.model.state.paused&&!!this.model.line&&this.elapsed>=beatDuration(this.model.state.stage,this.model.state.lineIndex);}
  advance():void {if(this.canAdvance()&&this.model.advance()){this.synchronize();this.changed();}}
  previous():void {if(this.loaded&&!this.model.state.paused&&this.model.previous()){this.synchronize();this.changed();}}
  private synchronize():void {
    const signature=`${this.model.state.stage}:${this.model.state.lineIndex}`;
    if(signature===this.signature)return;
    this.signature=signature;this.elapsed=0;this.advanceReady=false;this.paint();
  }
  update(_time:number,delta:number):void {
    if(!this.loaded||this.model.state.paused)return;
    this.synchronize();const step=Math.min(delta,50);this.elapsed+=step;this.ambientElapsed+=step;this.paint();
    const ready=this.canAdvance();if(ready!==this.advanceReady){this.advanceReady=ready;this.changed();}
  }
  private apply(body:Phaser.GameObjects.Image,p:Pose):void {
    body.setTexture(p.texture).setPosition(Math.round(p.x),Math.round(p.y)).setVisible(p.visible).setFlipX(p.flip)
      .setAlpha(p.alpha).setAngle(p.angle).setScale(1,p.scaleY).setDepth(p.depth??p.y+100);
  }
  private paint():void {
    const {stage,lineIndex}=this.model.state;
    const staging=stageAt(stage,lineIndex,this.elapsed,this.reducedMotion);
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
    Object.values(this.fx).forEach(f=>f.setVisible(false));
    if(this.reducedMotion)return;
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
}

export function createPrologueGame(parent:string,model:PrologueModel,onChange:()=>void,onReady:(ready:boolean,error?:string)=>void):PrologueGame {
  const scene=new ForestScene(model,onChange,onReady);
  const game=new Phaser.Game({type:Phaser.AUTO,parent,width:WORLD.pixelWidth,height:WORLD.pixelHeight,
    backgroundColor:"#0b1a22",pixelArt:true,roundPixels:true,scene:[scene],audio:{noAudio:true},
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},render:{antialias:false,transparent:false}});
  return {canAdvance:()=>scene.canAdvance(),advance:()=>scene.advance(),previous:()=>scene.previous(),reset:()=>scene.reset(),
    setReducedMotion:value=>scene.setReducedMotion(value),destroy:()=>game.destroy(true)};
}
