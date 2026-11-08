import {expect, type Locator, type Page} from '@playwright/test';
import {test} from './localChrome';
import {createOriginalController, updateOriginalBattle, type OriginalCampaign} from '../../src/got-pov/originalCampaign';
const SAVE='got-original:save:v1';
const activate=(node:Locator)=>test.info().project.use.hasTouch?node.tap():node.click();
const tile=(page:Page,x:number,y:number)=>page.locator(`.pov-tile[data-x="${x}"][data-y="${y}"]`);
const rawSave=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),SAVE);
const readSave=async(page:Page):Promise<OriginalCampaign>=>JSON.parse((await rawSave(page))!);
const mode=(page:Page,value:string)=>expect(page.locator('body')).toHaveAttribute('data-pov-mode',value);
const screenshot=async(page:Page,name:string)=>{
 await expect(page.locator('#original-turn-banner')).toBeHidden();
 return page.screenshot({path:test.info().outputPath(`${name}.png`),fullPage:true});
};

// Authored map inputs only; expected controller never writes browser state.
for(const endedReceiver of [false,true]) test(`Give retains commands, saves and donor Canto with receiver ended=${endedReceiver}`,async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/got-game.html?encounter=1');
 await activate(page.getByRole('button',{name:'Start training encounter',exact:true}));
 await expect(page.locator('#pov-status')).toHaveText('Saved locally · original mechanics.');
 await activate(tile(page,3,6));await activate(tile(page,2,5));
 await activate(page.locator('#original-rescue'));await activate(page.locator('#original-rescue-archer'));
 await activate(page.locator('#original-confirm-rescue'));await mode(page,'canto');
 await activate(tile(page,2,5));await mode(page,'canto-command');await activate(page.locator('#original-wait'));
 await activate(page.locator('#original-end-turn'));await activate(page.locator('#original-confirm-end-turn'));
 await expect.poll(async()=>{const s=await readSave(page);return `${s.battle.turn}:${s.battle.phase}`;}).toBe('2:player');
 await mode(page,'idle');
 if(endedReceiver){await activate(tile(page,2,4));await activate(tile(page,2,4));await activate(page.locator('#original-wait'));}
 const before=await readSave(page),beforeRaw=await rawSave(page),direct=createOriginalController(before);
 direct.clickTile({x:2,y:5});direct.clickTile({x:3,y:4});
 await activate(tile(page,2,5));await activate(tile(page,3,4));
 await activate(page.locator('#original-give'));await mode(page,'give-target');
 await expect(tile(page,2,4)).toHaveClass(/targetable/);
 await activate(page.locator('#original-give-knight'));await mode(page,'give-confirm');
 await expect(page.locator('#original-confirm-give')).toBeInViewport({ratio:1});
 await screenshot(page,'give-confirm');
 expect(await rawSave(page)).toBe(beforeRaw);
 for(const next of ['give-target','command','move']){await activate(page.locator('#pov-back'));await mode(page,next);expect(await rawSave(page)).toBe(beforeRaw);}
 await activate(tile(page,3,4));await activate(page.locator('#original-give'));await activate(tile(page,2,4));
 direct.beginSupport('give');direct.clickTile({x:2,y:4});direct.confirmSupport();
 await activate(page.locator('#original-confirm-give'));await mode(page,'command');
 const given=updateOriginalBattle(before,direct.state);await expect.poll(()=>readSave(page)).toEqual(given);
 expect(given.battle.units.knight.hasActed).toBe(endedReceiver);
 expect(given.battle.units.knight.rescuedUnitId).toBe('archer');expect(given.battle.units.archer.carriedBy).toBe('knight');
 expect(given.battle.units.archer.hasActed).toBe(true);expect(given.battle.rngState).toBe(before.battle.rngState);
 await page.reload();await activate(page.locator('#pov-continue'));await mode(page,'command');
 await expect(page.locator('#pov-status')).toHaveText('Loaded original mechanics campaign.');
 expect(await readSave(page)).toEqual(given);await expect(page.locator('#original-take')).toBeDisabled();await expect(page.locator('#original-give')).toBeDisabled();
 await screenshot(page,'give-reloaded-commands');
 direct.cancel();await activate(page.locator('#pov-back'));await mode(page,'canto');
 const canto=updateOriginalBattle(given,direct.state);await expect.poll(()=>readSave(page)).toEqual(canto);
 expect(canto.battle.activation?.transferUsed).toBeUndefined();expect(canto.battle.activation?.movementSpent).toBe(4);
 await screenshot(page,'give-donor-canto');
 direct.clickTile({x:3,y:5});await activate(tile(page,3,5));await mode(page,'canto-command');
 direct.cancel();await activate(page.locator('#pov-back'));await mode(page,'canto');
 await expect.poll(()=>readSave(page)).toEqual(canto);
 direct.clickTile({x:3,y:4});await activate(tile(page,3,4));await mode(page,'canto-command');
 direct.execute({type:'wait',unitId:'cavalier'});await activate(page.locator('#original-wait'));await mode(page,'idle');
 await expect.poll(()=>readSave(page)).toEqual(updateOriginalBattle(canto,direct.state));
 expect(errors).toEqual([]);await expect(page.locator('#original-error')).toBeEmpty();
});
