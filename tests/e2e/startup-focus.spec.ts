import { expect, type Locator } from "@playwright/test";
import { test } from "./localChrome";

const activate = (locator: Locator) => test.info().project.use.hasTouch ? locator.tap() : locator.click();

test("integrated forest loading preserves parent focus and scroll before a toolbar action", async ({ page }) => {
  test.setTimeout(60000);
  const origin = new URL(test.info().project.use.baseURL ?? "http://127.0.0.1:5173").origin;
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  let releaseImages!: () => void;
  let heldImages = 0;
  const imagesReady = new Promise<void>(resolve => { releaseImages = resolve; });
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    // Vite's PNG URL imports are JavaScript modules; keep those loading so the
    // real scene UI can render before delaying its image/XHR asset requests.
    if (url.origin === origin && /\.png$/i.test(url.pathname) &&
        ["image", "xhr", "fetch"].includes(route.request().resourceType())) {
      heldImages++;
      await imagesReady;
    }
    await route.continue();
  });
  try {
    await page.goto("/got-pov.html", { waitUntil: "domcontentloaded" });
    const control = page.locator("#pov-reduced-motion");
    await expect(control).toBeVisible();
    await expect.poll(() => heldImages).toBeGreaterThan(0);
    const story = page.frameLocator("#pov-prologue-frame");
    await expect(story.locator("#begin")).toBeDisabled();

    // A real parent control owns focus while the embedded scene is loading.
    // Late scene readiness must not move focus or scroll away from that input.
    await activate(control);
    await expect(control).toBeFocused();
    if (test.info().project.use.hasTouch) expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    const before = await page.evaluate(() => ({ activeId: document.activeElement?.id, scrollX, scrollY }));
    releaseImages();
    await expect(story.locator("#begin")).toBeEnabled({ timeout: 20000 });
    await expect(story.locator("#asset-state")).toHaveText("The patrol is ready.");
    const after = await page.evaluate(() => ({ activeId: document.activeElement?.id, scrollX, scrollY }));
    await test.info().attach("startup-focus-observation", {
      body: JSON.stringify({ heldImages, before, after }, null, 2), contentType: "application/json"
    });
    await expect(control).toBeFocused();
    expect(after.scrollX).toBe(before.scrollX);
    expect(after.scrollY).toBe(before.scrollY);
    await activate(page.getByRole("button", { name: "Open mechanics encounter", exact: true }));
    await expect(page.locator("body")).toHaveAttribute("data-pov-screen", "briefing");
    await expect(page.getByRole("button", { name: "Start training encounter", exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    releaseImages();
  }
});
