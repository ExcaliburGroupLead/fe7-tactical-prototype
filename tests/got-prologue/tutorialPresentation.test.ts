import { describe, expect, it } from "vitest";
import { beatDuration, stageAt } from "../../src/got-prologue/choreography";
import { copyTutorialView, placeTutorialPanel, provisionalPosition, TUTORIAL_MOVE_MS, tutorialStaging, tutorialTargetAt, type TutorialView } from "../../src/got-prologue/tutorialPresentation";

describe("tutorial scene presentation", () => {
  it("holds movement at its actual origin even after time passes, then resumes the authored route", () => {
    const held=tutorialStaging("approach",0,5000,false,{hold:true});
    expect([held.cast.will.x,held.cast.will.y]).toEqual([368,432]);
    expect([held.cast.waymar.x,held.cast.waymar.y]).toEqual([394,401]);
    const moving=tutorialStaging("approach",0,1500,false,{hold:false});
    expect(moving.cast.will.y).toBeLessThan(432);expect(moving.cast.will.y).toBeGreaterThan(272);
    expect(tutorialStaging("approach",0,3400,false,{hold:false}).cast.will.y).toBe(272);
  });

  it("keeps the immutable base staging at its origin for reversible presentation movement", () => {
    const preview:TutorialView={hold:true,selected:"will",preview:{actor:"will",x:368,y:272},route:[[368,432],[368,272]]};
    const staged=tutorialStaging("approach",0,0,false,preview);
    expect([staged.cast.will.x,staged.cast.will.y]).toEqual([368,432]);
    expect(preview.preview).toEqual({actor:"will",x:368,y:272});
    expect(tutorialStaging("approach",0,0,false,{hold:true})).toEqual(staged);
  });

  it("holds the first clash before it starts and the end-turn prompt after it finishes", () => {
    expect(tutorialStaging("duel",0,2500,false,{hold:true})).toEqual(stageAt("duel",0,0));
    const final=tutorialStaging("duel",1,0,false,{hold:true});
    expect(final).toEqual(stageAt("duel",1,beatDuration("duel",1)));
    expect(final.cast.waymar.texture).toBe("waymar");
    expect(final.cast.other.texture).toBe("other");
  });

  it("holds Gared on the visible south trail before preserving his authored offscreen exit", () => {
    const held=tutorialStaging("escape",1,4000,true,{hold:true});
    expect([held.cast.gared.x,held.cast.gared.y]).toEqual([304,432]);
    const exit=tutorialStaging("escape",1,beatDuration("escape",1),true,{hold:false});
    expect(exit.cast.gared.y).toBeGreaterThan(512);expect(exit.cast.gared.alpha).toBe(0);
    expect(exit.cast.horse.alpha).toBe(0);
  });

  it("does not alter ungated story poses or retain mutable UI preview data", () => {
    expect(tutorialStaging("killed",0,2200,false,null)).toEqual(stageAt("killed",0,2200));
    const view:TutorialView={hold:true,selected:"will",preview:{actor:"will",x:368,y:272},route:[[368,432],[368,272]],markers:[{id:"destination",x:368,y:272}]};
    const snapshot=copyTutorialView(view);
    view.preview!.x=500;(view.route![0] as [number,number])[0]=500;view.markers![0].x=500;
    expect(snapshot?.preview?.x).toBe(368);expect(snapshot?.route?.[0][0]).toBe(368);expect(snapshot?.markers?.[0].x).toBe(368);
    expect(copyTutorialView(null)).toBeNull();
  });

  it("targets visible actor bodies and authored markers without accepting unrelated forest clicks", () => {
    const actors=[{id:"will" as const,x:368,y:432,visible:true},{id:"other" as const,x:450,y:240,visible:false}];
    expect(tutorialTargetAt({x:368,y:410},actors,[])).toBe("will");
    expect(tutorialTargetAt({x:450,y:220},actors,[])).toBeNull();
    expect(tutorialTargetAt({x:390,y:300},actors,[{id:"destination",x:368,y:300}])).toBe("destination");
    expect(tutorialTargetAt({x:391,y:300},actors,[{id:"destination",x:368,y:300}])).toBeNull();
    expect(tutorialTargetAt({x:0,y:0},actors,[])).toBeNull();
  });
});

describe("fast provisional unit movement", () => {
  const view: TutorialView = {hold:true, selected:"will", preview:{actor:"will",x:368,y:272},route:[[368,432],[368,400],[368,368],[368,336],[368,304],[368,272]]};
  it("visibly interpolates along the route and reaches the destination in 320ms", () => {
    expect(TUTORIAL_MOVE_MS).toBeLessThanOrEqual(400);
    expect(provisionalPosition(view,0)).toEqual({x:368,y:432});
    expect(provisionalPosition(view,160)).toEqual({x:368,y:352});
    expect(provisionalPosition(view,320)).toEqual({x:368,y:272});
    expect(provisionalPosition(view,500)).toEqual({x:368,y:272});
  });
  it("Back removes the provisional position; reduced motion reaches the same endpoint", () => {
    expect(provisionalPosition({hold:true,selected:"will"},160)).toBeNull();
    expect(provisionalPosition(view,0,true)).toEqual({x:368,y:272});
    expect(view.preview).toEqual({actor:"will",x:368,y:272});
  });
});


describe("overlay placement",()=>{
  it("keeps narrow-iframe enemy and destination taps clear of the action overlay",()=>{
    const panel={left:158,top:114,width:176,height:190};
    const target={left:148,top:260,width:48,height:48};
    const position=placeTutorialPanel(342,480,panel,[target]);
    expect(position.left).toBeGreaterThanOrEqual(0);
    expect(position.left+panel.width).toBeLessThanOrEqual(342);
    expect(position.top).toBeGreaterThanOrEqual(56);
    expect(position.top+panel.height).toBeLessThan(target.top);
  });
  it("does not move an overlay that already leaves the actual input clear",()=>{
    const panel={left:900,top:82,width:240,height:180};
    expect(placeTutorialPanel(1200,800,panel,[{left:500,top:400,width:48,height:48}])).toEqual({left:900,top:82});
  });
});
