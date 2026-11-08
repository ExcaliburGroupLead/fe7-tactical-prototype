import {expect,test} from 'vitest';
import {createOriginalCampaign,startOriginalEncounter,createOriginalController,updateOriginalBattle,validateOriginalCampaign} from '../../src/got-pov/originalCampaign';

test('authored input route reaches Give after Rescue and normal enemy phase without state injection',()=>{
 let campaign=startOriginalEncounter(createOriginalCampaign());const c=createOriginalController(campaign);
 c.clickTile({x:3,y:6});c.clickTile({x:2,y:5});c.beginSupport('rescue');c.clickTile({x:2,y:6});c.confirmSupport();c.execute({type:'wait',unitId:'cavalier'});
 c.endPhase();for(let i=0;c.state.phase!=='player'&&i<30;i++)c.enemyStep();expect(c.state.phase).toBe('player');expect(c.finished).toBe(false);
 c.clickTile({x:2,y:5});c.clickTile({x:3,y:4});c.beginSupport('give');c.clickTile({x:2,y:4});c.confirmSupport();
 campaign=updateOriginalBattle(campaign,c.state);const raw=JSON.stringify(campaign);const restored=JSON.parse(raw);validateOriginalCampaign(restored);expect(JSON.stringify(restored)).toBe(raw);
 expect(c.state.units.knight.rescuedUnitId).toBe('archer');expect(c.state.units.archer.hasActed).toBe(true);expect(c.state.activation?.movementSpent).toBe(4);
 c.cancel();expect(c.mode).toBe('canto');expect(c.state.activation?.transferUsed).toBeUndefined();
});

import {createCompanyTrialsCampaign,startCompanyTrialsEncounter,createCompanyTrialsController,updateCompanyTrialsBattle,serializeCompanyTrialsCampaign,parseCompanyTrialsCampaign} from '../../src/got-pov/companyTrialsCampaign';
test('same Give route in progression edition preserves advancement and RNG and saves explicit transfer history',()=>{
 let campaign=startCompanyTrialsEncounter(createCompanyTrialsCampaign());const c=createCompanyTrialsController(campaign);
 c.clickTile({x:3,y:6});c.clickTile({x:2,y:5});c.beginSupport('rescue');c.clickTile({x:2,y:6});c.confirmSupport();c.execute({type:'wait',unitId:'cavalier'});
 c.endPhase();for(let i=0;c.state.phase!=='player'&&i<30;i++)c.enemyStep();expect(c.state.phase).toBe('player');
 c.clickTile({x:2,y:5});c.clickTile({x:3,y:4});const before=structuredClone(c.state);
 c.beginSupport('give');c.clickTile({x:2,y:4});const result=c.confirmSupport();
 expect(result.progressionEvents).toEqual([]);expect(c.state.progression!.units).toEqual(before.progression!.units);
 expect(c.state.progression!.operationSequence).toBe(before.progression!.operationSequence+1);expect(c.state.rngState).toBe(before.rngState);
 campaign=updateCompanyTrialsBattle(campaign,c.state);const raw=serializeCompanyTrialsCampaign(campaign);
 const restored=parseCompanyTrialsCampaign(raw);expect(serializeCompanyTrialsCampaign(restored)).toBe(raw);
 expect(createCompanyTrialsController(restored).alliedTargets('take')).toEqual([]);
});
