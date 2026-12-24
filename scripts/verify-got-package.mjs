import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

export function packagedBrowserArgs(suite) {
  if (suite === "tactics") return ["test", "--config=playwright.release.config.ts", "--project=chromium-desktop", "--project=chromium-touch"];
  if (suite === "tower") return ["test", "tests/e2e/canonical-tower.spec.ts"];
  if (suite === "story") return ["test", "tests/e2e/integrated-story.spec.ts", "tests/e2e/visual-workshop.spec.ts", "tests/e2e/got-prologue.spec.ts"];
  throw new Error("Choose the story, tower or tactics packaged acceptance suite.");
}

/** Shared portraits may be released for other chapters. The private
 * preview's route, named bundle, and marker must never ship. */
export function assertNoPrivateCinematic(name, bytes) {
  if (/kings[-_]?landing/i.test(name) || (/\.(?:html|[cm]?js|css)$/i.test(name) &&
      bytes.includes(Buffer.from("Private scene review")))) {
    throw new Error(`Unapproved cinematic preview was included in the release package: ${name}`);
  }
}

/** Verify and serve only the produced immutable package, never the checkout. */
export async function verifyGotPackage(directory, suite) {
  const args = packagedBrowserArgs(suite), root = resolve(directory);
  const launcher = await import(pathToFileURL(join(root, "play-demo.mjs")).href);
  const manifest = launcher.validateDemoManifest(JSON.parse(await readFile(join(root, "demo-files.json"), "utf8")));
  const receipt = JSON.parse(await readFile(join(root, "verification/package-manifest.json"), "utf8"));
  await launcher.verifyDemoFiles(root, manifest);
  const server = await launcher.startDemoServer(root, { ports: [0] });
  const origin = new URL(server.url).origin;
  const requests = [], protectedPaths = ["/src/main.ts", "/reference-roms/fe7-us.gba", "/.local-reference/fe7-us/reference.gba", "/assets/got-book-one/stark-family/sheets/eddard-02-details-v02.png", "/demo-files.json", "/verification/package-manifest.json",
    "/dev/story/post-wolfswood.html", "/src/got-story/postWolfswood/review.ts",
    "/dev/story/post-high-road.html", "/src/got-story/postHighRoad/review.ts",
    "/dev/story/kings-landing.html", "/src/got-story/kingsLanding/main.ts",
    "/src/got-story/kingsLanding/story.ts", "/src/got-story/kingsLanding/style.css"];
  let browserExit = null;
  try {
    for (const [name, expected] of Object.entries(manifest.files)) {
      const response = await fetch(`${origin}/${name}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      const hash = createHash("sha256").update(bytes).digest("hex");
      if (response.status !== 200 || hash !== expected) throw new Error(`Served package bytes differ: ${name}`);
      assertNoPrivateCinematic(name, bytes);
      requests.push({ path: name, status: response.status, sha256: hash });
    }
    for (const path of protectedPaths) {
      const response = await fetch(origin + path);
      if (response.status !== 403) throw new Error(`Private/unlisted route was served: ${path}`);
      requests.push({ path, status: response.status });
    }
    // Playwright clears its output at startup. Never share it with another verification run.
    // Hosted jobs have separate checkouts and already collect test-results/**.
    const artifactRoot = process.env.GITHUB_ACTIONS === "true" ? resolve("test-results") : tmpdir();
    await mkdir(artifactRoot, { recursive: true });
    const output = await mkdtemp(join(artifactRoot, `got-package-${suite}-`));
    console.log(`Playwright ${suite} artifacts: ${output}`);
    const child = spawn(process.execPath, ["node_modules/@playwright/test/cli.js", ...args, "--output", output], {
      stdio: "inherit", env: { ...process.env, GOT_RELEASE_PACKAGE: "1", GOT_RELEASE_URL: origin, FE7_URL: origin }
    });
    browserExit = await new Promise((accept, reject) => { child.once("error", reject); child.once("exit", code => accept(code ?? 1)); });
    await launcher.verifyDemoFiles(root, manifest);
    const zipHash = createHash("sha256").update(await readFile(join(root, "GoT-V1-Release.zip"))).digest("hex");
    if (zipHash !== receipt.sha256) throw new Error("Package archive changed during browser acceptance.");
    await writeFile(join(root, "verification", `browser-${suite}.json`), `${JSON.stringify({ version: 1, suite, archiveSha256: zipHash, browserExit, requests }, null, 2)}\n`);
    if (browserExit !== 0) throw new Error(`Packaged ${suite} browser acceptance failed (${browserExit}).`);
  } finally {
    server.server.closeAllConnections();
    await server.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [directory, suite, ...extra] = process.argv.slice(2);
  if (!directory || !suite || extra.length) throw new Error("Usage: node scripts/verify-got-package.mjs PACKAGE_DIRECTORY story|tower|tactics");
  await verifyGotPackage(directory, suite);
}
