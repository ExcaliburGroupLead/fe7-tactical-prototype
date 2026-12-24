import {expect, type Page} from "@playwright/test";
import {test} from "./localChrome";
async function greenOutlinePixels(page: Page, buffer: Buffer) {
  return page.evaluate(async (base64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + base64;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.width; canvas.height = img.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    const {data} = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const points = [];
    for (let i = 0; i < data.length; i += 4) {
      if (Math.abs(data[i] - 86) <= 6 && Math.abs(data[i+1] - 207) <= 6 &&
          Math.abs(data[i+2] - 138) <= 6) points.push(i / 4);
    }
    return points;
  }, buffer.toString("base64"));
}

test("narrow forecast fits clear of the green outline and returns to target selection", async ({page}) => {
  test.skip(process.env.GOT_RELEASE_PACKAGE === "1", "The encounter lab is not in the release package.");
  test.skip(!test.info().project.use.hasTouch, "Regression covers the narrow touch layout.");
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/the-others-return.html?visual-lab=1");
  for (const [width,height] of [[390,844], [390,650]]) {
    await page.setViewportSize({width,height});
    if (height !== 844) await page.getByRole("button",{name:"Reset clash"}).tap();
    const panel = page.locator("#tutorial-panel");
    const map = page.locator("#prologue-canvas canvas");
    const field = page.locator(".playfield");
    const enemy = page.getByRole("button",{name:"Other on the map"});
    await expect(map).toHaveAttribute("data-tutorial-will-visible","true");
    await page.getByRole("button",{name:"Waymar on the map"}).tap();
    await expect(enemy).toBeVisible();
    const capture = (hidePanel = false) => map.screenshot({
      animations:"disabled",
      style:`#turn-transition ${hidePanel ? ", #tutorial-panel" : ""} {visibility:hidden !important}`,
    });
    await enemy.tap();
    const forecast = page.locator("#tutorial-forecast");
    await expect(forecast).toHaveAttribute("data-outcome","parry");
    const before = await greenOutlinePixels(page,await capture(true));
    expect(before.length).toBeGreaterThan(10);
    await expect.poll(async () => {
      const after = new Set(await greenOutlinePixels(page,await capture()));
      return before.filter(pixel => after.has(pixel)).length / before.length;
    }).toBeGreaterThan(.90);
    const panelBox = (await panel.boundingBox())!;
    const legendBox = (await page.locator(".unit-legend").boundingBox())!;
    const dialogueBox = (await page.locator("#story-controls").boundingBox())!;
    expect(panelBox.y + panelBox.height).toBeLessThanOrEqual(Math.min(legendBox.y,dialogueBox.y));
    for (const id of ["#tutorial-back","#tutorial-confirm-attack"]) {
      const b=(await page.locator(id).boundingBox())!;
      expect(b.width).toBeGreaterThanOrEqual(44);
      expect(b.height).toBeGreaterThanOrEqual(44);
      expect(b.y+b.height).toBeLessThanOrEqual(height);
    }
    if (height === 844) {
      const mapBox=(await map.boundingBox())!;
      expect(panelBox.y).toBeGreaterThanOrEqual(mapBox.y+mapBox.height);
    }
    await field.screenshot({path:test.info().outputPath(`forecast-${width}x${height}.png`),animations:"disabled",style:"#turn-transition {visibility:hidden !important}"});
    await page.locator("#tutorial-back").tap();
    await expect(forecast).toHaveCount(0);
    await expect(enemy).toBeVisible();
    await enemy.tap();
    await page.locator("#tutorial-confirm-attack").tap();
    await expect(page.locator("#tutorial-resolution")).toHaveText("The Other parried. Next: End Turn.");
  }
  expect(errors).toEqual([]);
});
