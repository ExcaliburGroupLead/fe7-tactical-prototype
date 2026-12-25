import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, firefox } from "playwright";
import { expect } from "@playwright/test";

const port=5197,url=`http://127.0.0.1:${port}/dev/level-design/wolfswood-rescue.html`;
const browserName=process.env.BROWSER==="firefox"?"firefox":"chromium";
const binary=process.env.BROWSER_BIN||process.env.CHROME_BIN;
const server=spawn(process.execPath,[resolve("node_modules/vite/bin/vite.js"),"--host","127.0.0.1","--port",String(port),"--strictPort"],{stdio:"inherit"});
let browser;
const key="got-review:wolfswood-rescue:v1",campaignKey="got-story:wolfswood-rescue:v1",storyKey="got-story:post-high-road:v1",highRoadKey="got-story:high-road-escape:v1";
try{
  for(let i=0;i<80;i++){try{if((await fetch(url)).ok)break;}catch{}if(i===79)throw Error("Vite did not start");await new Promise(r=>setTimeout(r,250));}
  browser=await (browserName==="firefox"?firefox:chromium).launch({headless:true,...(binary?{executablePath:binary}:{}),...(browserName==="chromium"?{args:["--disable-dev-shm-usage"]}:{})});
  const out=resolve("test-results/wolfswood-rescue-review");await mkdir(out,{recursive:true});
  for(const [mode,id,viewport] of [["desktop","robb",{width:1100,height:850}],["phone","theon",{width:320,height:640}]]){
    const touch=browserName==="chromium"&&mode==="phone";
    const context=await browser.newContext({viewport,reducedMotion:"no-preference",...(touch?{isMobile:true,hasTouch:true}:{})});
    const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
    const act=locator=>touch?locator.tap():locator.click();
    await page.goto(url);
    await page.evaluate(({campaignKey,storyKey,highRoadKey})=>{for(const k of [campaignKey,storyKey,highRoadKey])localStorage.setItem(k,"untouched");},{campaignKey,storyKey,highRoadKey});
    await page.reload();
    const board=page.getByTestId("wolfswood-rescue"),tile=name=>board.locator(`[data-tile="${name}"]`),command=name=>board.locator("#ww-"+name),combat=page.locator("#pov-combat");
    const bytes=()=>page.evaluate(k=>localStorage.getItem(k),key);
    const untouched=async()=>{for(const k of [campaignKey,storyKey,highRoadKey])assert.equal(await page.evaluate(k=>localStorage.getItem(k),k),"untouched");};
    const choose=async(from,to)=>{await act(tile(from));await act(tile(to));};
    const attack=async(from,to,target)=>{await choose(from,to);await act(command("attack"));await act(tile(target));};
    const finish=async()=>{await expect(combat).toBeHidden({timeout:12000});};
    await expect(command("status")).toContainText("Bran is under direct threat.");
    await expect(tile("F3")).toHaveClass(/unit-npc/);await expect(tile("G2")).toHaveClass(/unit-neutral/);await expect(tile("G2")).toHaveAttribute("aria-disabled","true");
    await expect(tile("A4")).toHaveClass(/unit-support/);
    await expect(tile("F3")).toBeDisabled();await expect(tile("G2")).toBeDisabled();
    await expect(tile("E3")).toHaveAttribute("aria-label", /Direct threat to Bran/);
    assert.equal(await tile("F3").evaluate(el=>getComputedStyle(el,"::before").content),'"◆"');
    assert.equal(await tile("E3").evaluate(el=>getComputedStyle(el,"::before").content),'"!"');
    assert.equal(await board.locator('#ww-board button[tabindex="0"]').count(),1);
    const untouchedBefore=await bytes();
    await tile("G2").evaluate(el=>{el.click();el.dispatchEvent(new MouseEvent("click",{bubbles:true}));});
    assert.equal(await bytes(),untouchedBefore);
    // Existing control for the empty bow-target path: focus Back and
    // leave the first checkpoint untouched through all canceled selections.
    await choose("B4","C4");await act(command("attack"));
    await expect(command("status")).toContainText("No targets in range. Choose Back.");
    await expect(command("back")).toBeFocused();
    await act(command("back"));await act(command("back"));await act(command("back"));
    assert.equal(await bytes(),null);
    await expect(tile("B4")).toHaveAttribute("aria-label",/Theon/);
    await choose("B4","F4");await expect(command("secure")).toBeDisabled();
    await act(command("back"));await act(command("back"));
    if(!touch){await tile("B3").focus();await page.keyboard.press("Enter");await act(tile("D3"));await act(command("attack"));await act(tile("E3"));}
    else await attack("B3","D3","E3");
    await expect(tile("E3")).toHaveClass(/forecast-target/);await expect(tile("G2")).toHaveAttribute("aria-disabled","true");
    await expect(command("forecast")).toContainText("Robb:");
    await expect(command("forecast")).toContainText("Wildling by Bran:");
    assert.equal(await bytes(),null);
    if(mode==="phone"){
      for(const size of [{width:320,height:640},{width:844,height:390}]){
        await page.setViewportSize(size);
        for(const loc of [tile("E3"),command("forecast"),command("back"),command("confirm")]){
          const r=await loc.boundingBox();assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=size.width&&r.y+r.height<=size.height,JSON.stringify(r));
        }
        await page.screenshot({path:`${out}/forecast-${size.width}.png`});
      }
      await page.setViewportSize(viewport);
    }
    await act(command("back"));assert.equal(await bytes(),null);
    await act(tile("E3"));await act(command("confirm"));
    await expect(combat).toBeVisible();await expect(combat).toHaveAttribute("data-strike-role","initial");
    const afterSword=await bytes();assert(afterSword);
    await expect(combat).toHaveAttribute("data-strike-role","counter",{timeout:5000});
    await combat.screenshot({path:`${out}/counter-${mode}.png`});await finish();assert.equal(await bytes(),afterSword);
    await expect(command("status")).toContainText("Robb: 11 damage");await expect(command("status")).toContainText("8 damage to Robb");
    await attack("B4","D4","E3");await expect(command("forecast")).toContainText("No counter");
    await act(command("confirm"));await expect(combat).toBeVisible();await expect(combat).toHaveAttribute("data-ranged","true");
    const afterBow=await bytes();assert(afterBow&&afterBow!==afterSword);
    await page.waitForFunction(()=>!document.querySelector("#pov-combat-projectile").hidden,{},{timeout:4000});
    await combat.screenshot({path:`${out}/bow-${mode}.png`});
    if(touch)await act(combat.locator("#pov-combat-skip"));else await page.keyboard.press("Escape");
    await finish();assert.equal(await bytes(),afterBow);
    await attack("A4","E4","E3");await act(command("confirm"));await finish();await act(command("end"));await finish();
    await expect(command("status")).toContainText("No hostile is directly beside Bran.");
    await choose(id==="robb"?"D3":"D4","E3");await expect(command("secure")).toBeEnabled();
    await expect(command("status")).toHaveAttribute("data-outcome","in-progress");
    const before=await bytes();await act(command("back"));assert.equal(await bytes(),before);
    await act(tile("E3"));await act(command("secure"));await expect(command("status")).toHaveAttribute("data-outcome","rescued");
    await expect(command("status")).toHaveAttribute("data-secured-by",id);await expect(command("status")).toHaveAttribute("data-osha-alive","true");
    await expect(tile("G5")).toHaveClass(/unit-enemy/);
    const rescued=await bytes();assert(rescued&&rescued!==before);await untouched();
    await page.reload();await expect(command("status")).toHaveAttribute("data-outcome","rescued");await expect(combat).toBeHidden();assert.equal(await bytes(),rescued);
    await act(command("journal"));const journal=await command("journal-lines").locator("li").allTextContents();assert.equal(journal.filter(s=>s.includes("secured Bran")).length,1);await act(command("journal-close"));
    await act(command("journal"));assert.deepEqual(await command("journal-lines").locator("li").allTextContents(),journal);await act(command("journal-close"));assert.equal(await bytes(),rescued);
    // Alternate rescue: let one enemy phase occur, then use Theon, Summer,
    // Robb in a different order. Four HP is real reversible pressure, not
    // a fabricated timer or altered unit stat.
    await page.evaluate(k=>localStorage.removeItem(k),key);await page.reload();
    await page.emulateMedia({reducedMotion:"reduce"});
    await act(command("end"));await finish();
    await expect(command("status")).toHaveAttribute("data-brans-hp","4");
    await attack("B4","D4","E3");await act(command("confirm"));await finish();
    await attack("A4","E4","E3");await act(command("confirm"));await finish();
    await attack("B3","D3","E3");await act(command("confirm"));await finish();
    await act(command("end"));await finish();
    await expect(command("status")).toContainText("No hostile is directly beside Bran.");
    await choose(id==="robb"?"D4":"D3","E3");await act(command("secure"));
    await expect(command("status")).toHaveAttribute("data-outcome","rescued");
    await expect(command("status")).toHaveAttribute("data-secured-by",id==="robb"?"theon":"robb");
    await expect(command("status")).toHaveAttribute("data-brans-hp","4");
    await expect(command("status")).toHaveAttribute("data-osha-alive","true");
    await expect(tile("G5")).toHaveClass(/unit-enemy/);await untouched();

    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.evaluate(k=>localStorage.removeItem(k),key);await page.reload();
    await act(command("end"));await expect(combat).toBeVisible();const endangered=await bytes();assert(endangered);
    await page.reload();await expect(combat).toBeHidden();await expect(command("status")).toHaveAttribute("data-brans-hp","4");assert.equal(await bytes(),endangered);
    for(let i=0;i<2;i++){await act(command("end"));await finish();}
    await expect(command("status")).toHaveAttribute("data-outcome","defeat");await expect(command("status")).toContainText("Bran fell");await expect(command("status")).toHaveAttribute("data-osha-alive","true");
    const defeated=await bytes();await page.reload();await expect(command("status")).toHaveAttribute("data-outcome","defeat");assert.equal(await bytes(),defeated);
    await act(command("retry"));await expect(command("status")).toHaveAttribute("data-outcome","in-progress");await expect(command("status")).toHaveAttribute("data-brans-hp","16");
    await act(command("journal"));await expect(command("journal-lines").locator("li")).toHaveCount(0);await act(command("journal-close"));
    await untouched();assert.deepEqual(errors,[]);
    console.log(`${browserName} ${mode} (${touch?"touch":"pointer/keyboard"}): rescue with ${id}, forecast, empty range, real playback, alternate delayed rescue, reload, defeat/retry and isolated storage passed.`);await context.close();
  }
}finally{await browser?.close();server.kill("SIGTERM");}
