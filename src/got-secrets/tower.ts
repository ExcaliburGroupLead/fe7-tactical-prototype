/** Deterministic tower rules: foot coordinates, seconds, no browser/Phaser dependency. */
export interface TowerInput { left:boolean; right:boolean; jump:boolean; climb:boolean; listen:boolean }
export interface Platform { x:number; width:number; y:number; safeX:number }
export const TOWER = { width:768, height:1152, windowX:450, windowY:310 };
export const PLATFORMS:Platform[] = [
  {x:80,width:570,y:1080,safeX:190}, {x:100,width:210,y:920,safeX:235},
  {x:360,width:250,y:750,safeX:465}, {x:140,width:230,y:580,safeX:250},
  {x:400,width:230,y:410,safeX:490}, {x:220,width:340,y:310,safeX:450},
];
export const GRIPS = [
  {x:190,top:920,bottom:1080}, {x:390,top:750,bottom:920}, {x:350,top:580,bottom:750},
  {x:440,top:410,bottom:580}, {x:500,top:310,bottom:410},
];
export interface TowerState {
  x:number;y:number;vx:number;vy:number;grounded:boolean;gripping:boolean;facing:number;checkpoint:number;
  paused:boolean;completed:boolean;fragments:number;listenProgress:number;alert:number;phaseTime:number;
  recovery:number;falls:number;retries:number;notice:string;noticeTime:number;
}
const initial = ():TowerState => ({x:190,y:1080,vx:0,vy:0,grounded:true,gripping:false,facing:1,checkpoint:0,
  paused:false,completed:false,fragments:0,listenProgress:0,alert:0,phaseTime:0,recovery:0,falls:0,retries:0,notice:"",noticeTime:0});
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
export class TowerController {
  state=initial();
  private jumpHeld=false;
  private coyote=.12;
  get atWindow():boolean {return this.state.checkpoint===5&&this.state.x>=410&&this.state.x<=520&&Math.abs(this.state.y-TOWER.windowY)<8&&this.state.grounded;}
  get cue():"quiet"|"warning"|"footsteps" {return this.state.phaseTime<4.4?"quiet":this.state.phaseTime<5.6?"warning":"footsteps";}
  setPaused(value:boolean):void {this.state.paused=value;}
  reset():void {this.state=initial();this.jumpHeld=false;this.coyote=.12;}
  step(input:TowerInput,seconds:number):void {
    if(this.state.paused||this.state.completed)return;
    // Fixed small steps make long frames unable to tunnel through a ledge.
    let remaining=clamp(seconds,0,.25);
    while(remaining>1e-8){const dt=Math.min(1/60,remaining);this.integrate(input,dt);remaining-=dt;}
  }
  private integrate(input:TowerInput,dt:number):void {
    const s=this.state;
    s.noticeTime=Math.max(0,s.noticeTime-dt);
    if(s.noticeTime===0)s.notice="";
    const axis=Number(input.right)-Number(input.left);
    const jump=input.jump&&!this.jumpHeld;this.jumpHeld=input.jump;
    const support=PLATFORMS.find(p=>Math.abs(p.y-s.y)<.1&&s.x>=p.x-8&&s.x<=p.x+p.width+8);
    if(s.grounded&&!support)s.grounded=false;
    this.coyote=s.grounded?.12:Math.max(0,this.coyote-dt);
    const grip=GRIPS.find(g=>Math.abs(g.x-s.x)<=34&&s.y>=g.top-4&&s.y<=g.bottom+15);
    s.gripping=!!(input.climb&&grip&&s.y>grip.top+.1);
    s.vx=axis*180;
    if(axis)s.facing=axis;
    if(jump&&(s.grounded||this.coyote>0||s.gripping)){
      s.vy=-390;s.grounded=false;s.gripping=false;this.coyote=0;
    }
    if(s.gripping&&grip){
      s.x+=clamp(grip.x-s.x,-180*dt,180*dt);s.y=Math.max(grip.top,s.y-105*dt);s.vy=0;s.vx=0;s.grounded=false;
      if(s.y===grip.top)this.land(PLATFORMS.findIndex(p=>p.y===grip.top));
    }else{
      s.x=clamp(s.x+s.vx*dt,32,TOWER.width-32);
      const oldY=s.y;
      if(!s.grounded){s.vy=Math.min(650,s.vy+900*dt);s.y+=s.vy*dt;}
      if(s.vy>=0){
        const index=PLATFORMS.findIndex(p=>oldY<=p.y+.01&&s.y>=p.y&&s.x>=p.x-8&&s.x<=p.x+p.width+8);
        if(index>=0)this.land(index);
      }
      if(s.grounded&&!PLATFORMS.some(p=>Math.abs(p.y-s.y)<.1&&s.x>=p.x-8&&s.x<=p.x+p.width+8))s.grounded=false;
    }
    if(s.y>PLATFORMS[s.checkpoint].y+150||s.y>TOWER.height+30){
      const p=PLATFORMS[s.checkpoint];s.x=p.safeX;s.y=p.y;s.vx=0;s.vy=0;s.grounded=true;s.gripping=false;
      s.falls++;s.listenProgress=0;this.notice("A loose stone gives way. Bran catches his breath at the last safe balcony.");
    }
    this.listening(input,dt);
  }
  private land(index:number):void {
    if(index<0)return;
    const s=this.state,p=PLATFORMS[index];s.y=p.y;s.vy=0;s.grounded=true;s.gripping=false;
    if(index>s.checkpoint){s.checkpoint=index;this.notice(index===5?"The upper window. Wait for the wind, then hold Listen.":"Safe balcony reached. A slip will return Bran here.");}
  }
  private listening(input:TowerInput,dt:number):void {
    const s=this.state;
    if(!this.atWindow){s.phaseTime=0;s.listenProgress=0;s.alert=Math.max(0,s.alert-dt);return;}
    s.phaseTime=(s.phaseTime+dt)%8;
    s.recovery=Math.max(0,s.recovery-dt);
    const listening=input.listen&&!input.left&&!input.right&&!input.jump&&!input.climb;
    if(s.recovery>0){s.listenProgress=0;s.alert=Math.max(0,s.alert-dt);return;}
    if(listening&&this.cue==="quiet"){
      s.listenProgress=Math.min(2.6,s.listenProgress+dt);s.alert=Math.max(0,s.alert-dt);
      if(s.listenProgress>=2.6-1e-8){
        s.fragments++;s.listenProgress=0;s.phaseTime=4.4;
        this.notice(`Exchange ${s.fragments} of 3 heard. Release Listen and wait for the footsteps to pass.`);
        if(s.fragments===3){s.completed=true;s.alert=0;this.notice("All three exchanges heard. Select Next to continue the story.");}
      }
    }else if(listening){
      s.alert=Math.min(1,s.alert+dt*(this.cue==="warning"?.7:1.1));
      if(s.alert>=1-1e-8){s.retries++;s.listenProgress=0;s.recovery=1.4;s.phaseTime=5.6;this.notice("Someone turns toward the window. Lean back; the current exchange can be heard again.");}
    }else{s.alert=Math.max(0,s.alert-dt*.9);}
  }
  private notice(text:string):void {this.state.notice=text;this.state.noticeTime=3;}
}
