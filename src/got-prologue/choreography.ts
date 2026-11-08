import type { Stage } from "./story";

export type CastId = "will" | "waymar" | "gared" | "other" | "wight" | "corpse" | "willCorpse" | "sword" | "horse";
export interface Pose { x: number; y: number; visible: boolean; flip: boolean; alpha: number; angle: number; scaleY: number; texture: string; depth?: number }
export interface Staging { cast: Record<CastId, Pose>; watchers: Pose[]; darkness: number; zoom: number; camera: [number, number] }
type Point = [number, number];
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t);
const pose = (texture: string, x: number, y: number, visible = true): Pose => ({ texture, x, y, visible, flip: false, alpha: 1, angle: 0, scaleY: 1 });
const origins: Point[] = [[270,128],[345,116],[626,176],[618,285],[244,292]];
const circle = (i: number): Point => [405 + Math.cos(i / 5 * Math.PI * 2) * 38, 249 + Math.sin(i / 5 * Math.PI * 2) * 25];

/** Minimum time is also the endpoint of each directed action; no input can abandon a half-finished walk. */
export function beatDuration(stage: Stage, line: number): number {
  if (stage === "approach") return 3400;
  if (stage === "search") return line === 0 ? 1900 : 2300;
  if (stage === "climb") return line === 0 ? 3300 : 2200;
  if (stage === "watch" && line > 0) return 1800;
  if (stage === "challenge") return 1400;
  if (stage === "duel") return 3400;
  if (stage === "shatter") return 2400;
  if (stage === "fallen") return line === 0 ? 2000 : 1900;
  if (stage === "descent") return line === 0 ? 2200 : 2200;
  if (stage === "risen" && line > 0) return 1600;
  if (stage === "killed") return 2200;
  if (stage === "escape") return line === 0 ? 2200 : 3200;
  return 250;
}

function travel(body: Pose, points: Point[], elapsed: number, duration: number, cycle: string, reduced: boolean): void {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let left = clamp(elapsed / duration) * lengths.reduce((a,b) => a+b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) {
      const t = lengths[i] ? clamp(left / lengths[i]) : 1;
      body.x = mix(points[i][0], points[i+1][0], t); body.y = mix(points[i][1], points[i+1][1], t);
      if (points[i+1][0] !== points[i][0]) body.flip = points[i+1][0] < points[i][0];
      break;
    }
    left -= lengths[i];
  }
  if (elapsed < duration && !reduced) body.texture = `${cycle}_${Math.floor(elapsed / 140) % 4}`;
}

/** Each beat is a pure function of time. Previous reconstructs it, without carrying poses or effects forward. */
export function stageAt(stage: Stage, line: number, elapsed: number, reduced = false): Staging {
  const cast: Record<CastId, Pose> = {
    will: pose("will",368,432), waymar: pose("waymar",394,401), gared: pose("gared",409,453),
    other: pose("other",455,228,false), wight: pose("wight",414,254,false), corpse: pose("waymar_fallen",405,256,false),
    willCorpse: pose("will_fallen",425,288,false), sword: pose("sword",434,277,false), horse: pose("horse_brown",445,460),
  };
  const watchers = origins.map(([x,y]) => ({...pose("other",x,y,false),alpha:.55,flip:x>405}));
  const out: Staging = {cast,watchers,darkness:.08,zoom:1,camera:[384,256]};
  const {will,waymar,gared,other,wight,corpse,willCorpse,sword,horse} = cast;
  if (stage === "title" || stage === "warning") return out;
  will.x=368; will.y=272; waymar.x=400; waymar.y=242;
  out.zoom=1.22; out.camera=[410,250];
  if (stage === "approach") {
    travel(will,[[368,432],[368,368],[368,304],[368,272]],elapsed,3100,"walk_will",reduced);
    travel(waymar,[[394,401],[395,350],[400,285],[400,242]],elapsed,3400,"walk_waymar",reduced);
    out.zoom=mix(1,1.22,elapsed/3400); out.camera=[384,mix(300,250,elapsed/3400)];
    return out;
  }
  if (stage === "discovery") { will.flip = line === 0 && elapsed % 2200 > 1100; return out; }
  if (stage === "search") {
    const points: Point[] = line === 0 ? [[368,272],[336,272],[304,235]] : [[304,235],[248,235],[240,207]];
    travel(will,points,elapsed,1700,"walk_will",reduced);
    if (elapsed>1700) will.scaleY=.88;
    out.camera=[350,235]; return out;
  }
  if (stage === "climb") {
    if (line===0) travel(will,[[240,207],[280,240],[400,272],[496,272],[548,240]],elapsed,3300,"walk_will",reduced);
    else {
      travel(will,[[548,240],[541,205],[531,142]],elapsed,2100,"action_will_climb",reduced);
      will.flip=elapsed>=2100; will.depth=800;
    }
    out.camera=[440,235]; return out;
  }
  will.x=531; will.y=142; will.depth=800; will.flip=true;
  out.zoom=1.48; out.camera=[455,225]; out.darkness=.20;
  if (stage === "watch") {
    if (line>0) { other.visible=true; other.alpha=mix(0,1,elapsed/1200); travel(other,[[626,176],[557,197],[455,228]],elapsed,1800,"walk_other",reduced); }
    return out;
  }
  other.visible=true; other.flip=true;
  watchers.forEach(p=>p.visible=true);
  if (stage === "challenge") {
    if(line===0) travel(waymar,[[400,242],[414,242]],elapsed,900,"walk_waymar",reduced);
    else {waymar.x=414;travel(other,[[455,228],[450,240]],elapsed,1000,"walk_other",reduced);}
    if (!reduced && elapsed>900) waymar.texture="action_waymar_0";
    watchers.forEach((p,i)=>{p.alpha=mix(.1,.65,elapsed/1400); const [x,y]=origins[i]; p.x=x;p.y=y;});
    return out;
  }
  waymar.x=414; waymar.y=242; other.x=450; other.y=240;
  out.zoom=1.65; out.camera=[448,220];
  if (stage === "duel") {
    const cycle=Math.min(elapsed,3300)%1100, frame=cycle<220?0:cycle<400?1:cycle<620?2:3;
    if (!reduced && elapsed<3300) { waymar.texture=`action_waymar_${frame}`;other.texture=`action_other_${(frame+2)%4}`; }
    const lunge=elapsed<3300?Math.sin(Math.PI*clamp((cycle-180)/500))*8:0;
    waymar.x=414+lunge; other.x=450-lunge*.5;
    return out;
  }
  if (stage === "shatter") {
    waymar.x=mix(414,403,elapsed/1500); waymar.y=mix(242,251,elapsed/1500);
    if(elapsed>=550) waymar.texture="waymar_kneeling";
    else if(!reduced) waymar.texture="action_waymar_2";
    sword.visible=elapsed>800;
    return out;
  }
  waymar.visible=false;corpse.visible=true;sword.visible=true;
  if(stage==="fallen") {
    watchers.forEach((p,i)=>{
      const c=circle(i); const start=line===0?origins[i]:c,end=line===0?c:origins[i];
      travel(p,[start,end],elapsed,1600,"walk_other",reduced);p.alpha=line===0?mix(.65,1,elapsed/1400):mix(1,0,elapsed/1700);
    });
    if(line===0) {travel(other,[[450,240],[427,249]],elapsed,1200,"walk_other",reduced);corpse.visible=elapsed>650;waymar.visible=!corpse.visible;waymar.x=403;waymar.y=251;waymar.texture="waymar_kneeling";}
    else {travel(other,[[427,249],[557,197],[626,176]],elapsed,1800,"walk_other",reduced);other.alpha=mix(1,0,elapsed/1800);}
    return out;
  }
  other.visible=false;watchers.forEach(p=>p.visible=false);
  out.darkness=.12;
  if(stage==="descent") {
    if(line===0) {travel(will,[[531,142],[541,205],[548,240]],elapsed,2100,"action_will_climb",reduced);will.depth=800;}
    else {travel(will,[[548,240],[496,272],[416,272]],elapsed,1800,"walk_will",reduced);will.depth=will.y+100;if(elapsed>1800){will.scaleY=.84;sword.visible=false;}}
    return out;
  }
  will.x=416;will.y=272;will.depth=372;will.flip=false;
  if(stage==="risen") {
    sword.visible=false;
    if(line>0) {const t=clamp(elapsed/1300);corpse.alpha=1-t;corpse.visible=t<1;wight.visible=t>.15;wight.alpha=clamp((t-.15)/.4);wight.scaleY=mix(.3,1,t);wight.y=mix(266,254,t);sword.visible=false;}
    return out;
  }
  corpse.visible=false;wight.visible=true;sword.visible=false;out.darkness=.20;
  if(stage==="killed") {
    const t=clamp(elapsed/850);wight.x=mix(414,419,t);wight.y=mix(254,271,t);
    if(elapsed<1600&&!reduced)wight.texture=`action_wight_${Math.min(3,Math.floor(elapsed/400))}`;
    will.x=mix(416,425,elapsed/1600);will.y=mix(272,288,elapsed/1600);
    will.angle=reduced?0:mix(0,75,(elapsed-650)/950);will.alpha=1-clamp((elapsed-1400)/300);
    will.visible=elapsed<1700;willCorpse.visible=elapsed>=1700;
    out.darkness=mix(.20,.38,(elapsed-1300)/900);return out;
  }
  will.visible=false;willCorpse.visible=true;wight.x=419;wight.y=271;
  out.darkness=.15;out.zoom=1.17;out.camera=[320,370];
  if(stage==="escape") {
    const points: Point[]=line===0?[[409,453],[368,432],[304,432]]:[[304,432],[240,464],[208,496],[185,540]];
    const duration=line===0?2100:3100;
    travel(gared,points,elapsed,duration,"walk_gared",reduced);
    horse.x=gared.x+23;horse.y=gared.y-14;horse.flip=true;
    if(line>0) {gared.alpha=1-clamp((elapsed-2750)/400);horse.alpha=gared.alpha;}
    return out;
  }
  gared.visible=false;horse.visible=false;out.zoom=1;out.camera=[384,256];
  return out;
}
