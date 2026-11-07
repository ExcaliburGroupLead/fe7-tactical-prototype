import{describe,it,expect}from'vitest';import{stageAt,beatDuration,STORY_SPEED}from'../../src/got-wolves/choreography';
describe('Wolves choreography',()=>{
 it('speeds up visible travel while retaining intermediate poses and finished endpoints',()=>{
  const duration=beatDuration('road',0);expect(duration).toBe(1360);
  const start=stageAt('road',0,0),middle=stageAt('road',0,640),finish=stageAt('road',0,duration);
  expect(middle.cast.bran.x).toBeGreaterThan(start.cast.bran.x);
  expect(middle.cast.bran.x).toBeLessThan(finish.cast.bran.x);
  expect(middle.cast.bran.texture).toMatch(/^walk_bran_/);
 });
 it('uses walking Bran and keeps younger siblings at home',()=>{const s=stageAt('judgment',0,0);expect(s.cast.bran.texture).toBe('walk_bran_0');for(const id of ['sansa','arya','rickon','catelyn'])expect(s.cast[id].visible).toBe(false)});
 it('covers the execution and reconstructs Gared when rewound',()=>{expect(stageAt('sentence',1,950/STORY_SPEED).fade).toBe(1);const end=stageAt('sentence',1,2600);expect(end.cast.gared.visible).toBe(false);expect(end.cast.covered.visible).toBe(true);expect(stageAt('sentence',0,0).cast.gared.visible).toBe(true)});
 it('moves the party automatically with finished endpoint continuity',()=>{const a=stageAt('road',0,0),b=stageAt('road',0,beatDuration('road',0)),c=stageAt('discovery',0,0);expect(a.cast.bran.x).toBeLessThan(b.cast.bran.x);expect([b.cast.bran.x,b.cast.bran.y]).toEqual([c.cast.bran.x,c.cast.bran.y])});
 it('reveals exactly five pups before the separate sixth',()=>{const before=stageAt('discovery',1,1600);expect(Object.entries(before.cast).filter(([id,p])=>id.startsWith('pup_')&&p.visible)).toHaveLength(5);expect(before.cast.pup_ghost.visible).toBe(false);expect(stageAt('ghost',0,0).cast.pup_ghost.visible).toBe(true);expect(stageAt('promise',0,0).cast.pup_ghost.visible).toBe(false)});
 it('preserves all six children in the homecoming and stops walking frames at endpoints',()=>{const s=stageAt('ending',0,0);for(const id of ['robb','sansa','arya','bran','rickon','jon'])expect(s.cast[id].visible).toBe(true);expect(s.cast.bran.texture).toBe('bran_pup');expect(s.cast.jon.texture).toBe('jon_ghost');const reduced=stageAt('road',0,1000,true);expect(reduced.cast.bran.texture).toBe('walk_bran_0')});
 it('keeps the rescued litter with the party during Ghost’s reveal',()=>{for(const line of [0,1]){const s=stageAt('ghost',line,2400);for(const id of ['grey_wind','lady','nymeria','shaggydog'])expect(s.cast['pup_'+id].visible).toBe(true);expect(s.cast.bran.texture).toBe('bran_pup')}});
});
