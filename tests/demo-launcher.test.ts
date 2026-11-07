import { afterEach, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
// @ts-expect-error The portable delivery entry is plain JavaScript with no build/runtime dependencies.
import { browserCommand, createDemoServer, normalizeRequestPath, validateDemoManifest, verifyDemoFiles } from "../scripts/demo-launcher.mjs";

const temporary: string[] = [];
const sha = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const valid = () => ({ version: 1, files: { "got-pov.html": sha("<h1>Demo</h1>"), "assets/app.js": sha("export const demo = true;\n") } });

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), "got-demo-launcher-")); temporary.push(directory);
  await mkdir(join(directory, "assets"));
  await writeFile(join(directory, "got-pov.html"), "<h1>Demo</h1>");
  await writeFile(join(directory, "assets/app.js"), "export const demo = true;\n");
  return directory;
}
afterEach(async () => { await Promise.all(temporary.splice(0).map(path => rm(path, { recursive: true, force: true }))); });

describe("private demo delivery launcher", () => {
  it("accepts a detached strict runtime manifest and requires the game entry", () => {
    const input = valid(); const result = validateDemoManifest(input);
    input.files["assets/app.js"] = sha("changed");
    expect(result.files["assets/app.js"]).toBe(sha("export const demo = true;\n"));
    expect(() => validateDemoManifest({ version: 1, files: { "assets/app.js": sha("a") } })).toThrow();
  });

  it("rejects unsupported manifest versions, shapes, hashes and extra fields", () => {
    for (const value of [null, [], { ...valid(), version: "1" }, { ...valid(), version: 2 },
      { ...valid(), root: "/" }, { version: 1, files: { "got-pov.html": "no hash" } },
      { version: 1, files: ["got-pov.html"] }]) expect(() => validateDemoManifest(value)).toThrow();
  });

  it("selects the release entry explicitly while keeping legacy manifests unchanged", async () => {
    const legacy = valid();
    expect(validateDemoManifest(legacy)).not.toHaveProperty("entry");
    const release = { version: 1, entry: "got-game.html", files: { "got-game.html": sha("<h1>Release</h1>") } };
    expect(validateDemoManifest(release).entry).toBe("got-game.html");
    expect(normalizeRequestPath("/", "got-game.html")).toBe("got-game.html");
    expect(normalizeRequestPath("/?continue=1", "got-game.html")).toBe("got-game.html");
    expect(normalizeRequestPath("/got-pov.html", "got-game.html")).toBe("got-pov.html");
    const directory = await fixture();
    await writeFile(join(directory, "got-game.html"), "<h1>Release</h1>");
    expect([...(await verifyDemoFiles(directory, release)).keys()]).toEqual(["got-game.html"]);
    const server = await createDemoServer(directory, release);
    expect(server.listening).toBe(false); server.close();
  });


  it("serves only explicitly listed integrated chapter/workshop pages", async () => {
    const directory = await fixture();
    const files: Record<string, string> = { "got-game.html": sha("<h1>Release</h1>") };
    await writeFile(join(directory, "got-game.html"), "<h1>Release</h1>");
    for (const name of ["wolves-of-winterfell.html", "winterfell-secrets.html", "got-visual.html"]) {
      const html = `<h1>${name}</h1>`;
      await writeFile(join(directory, name), html); files[name] = sha(html);
      expect(normalizeRequestPath(`/${name}`, "got-game.html")).toBe(name);
    }
    const manifest = { version: 1, entry: "got-game.html", files };
    expect([...(await verifyDemoFiles(directory, manifest)).keys()].sort()).toEqual(Object.keys(files).sort());
    expect(normalizeRequestPath("/unselected-chapter.html", "got-game.html")).toBeNull();
    expect(normalizeRequestPath("/", "got-game.html")).toBe("got-game.html");
    await writeFile(join(directory, "winterfell-secrets.html"), "changed");
    await expect(verifyDemoFiles(directory, manifest)).rejects.toThrow(/hash/);
  });

  it("rejects missing, private or arbitrary release entry targets", () => {
    for (const entry of [undefined, null, "the-others-return.html", "assets/app.js", "reference-roms/fe7-us.gba", "https://example.com/", "../got-game.html"]) {
      expect(() => validateDemoManifest({ ...valid(), entry }), String(entry)).toThrow();
      expect(normalizeRequestPath("/", entry), String(entry)).toBe(entry === undefined ? "got-pov.html" : null);
    }
    expect(() => validateDemoManifest({ ...valid(), entry: "got-game.html" })).toThrow(/missing/i);
    expect(() => validateDemoManifest({ version: 1, files: { "got-game.html": sha("release") } })).toThrow(/missing/i);
  });

  it("refuses private, source, executable and unsafe paths even in a manifest", () => {
    for (const path of ["reference-roms/fe7-us.gba", ".env", ".git/config", "src/main.js", "tools/reference.js",
      "node_modules/a.js", "verification/report.json", "play-demo.mjs", "demo-files.json", "Start-Demo.command",
      "assets/../got-pov.html", "/got-pov.html", "assets\\app.js", "assets/.secret.js", "assets/ref.gba",
      "assets/app.js.map", "assets/reference-roms/manifest.json", "assets/src/private.js"])
      expect(() => validateDemoManifest({ version: 1, files: { ...valid().files, [path]: sha("x") } }), path).toThrow();
  });

  it("normalizes only safe origin-form requests and ignores ordinary query strings", () => {
    expect(normalizeRequestPath("/")).toBe("got-pov.html");
    expect(normalizeRequestPath("/got-pov.html?encounter=1")).toBe("got-pov.html");
    expect(normalizeRequestPath("/assets/app.js?v=123")).toBe("assets/app.js");
    expect(normalizeRequestPath("/assets/app%2Dmain.js")).toBe("assets/app-main.js");
  });

  it("rejects traversal, encoded separators, Vite routes and malformed requests", () => {
    for (const path of ["/../got-pov.html", "/assets/../got-pov.html", "/assets/%2e%2e/got-pov.html", "/assets%2fapp.js",
      "/assets%5capp.js", "/assets\\app.js", "/%252e%252e/file.js", "/%00file.js", "/%ZZ", "//got-pov.html",
      "http://127.0.0.1/got-pov.html", "/@fs/etc/passwd", "/.git/config", "/reference-roms/fe7-us.gba", "/src/main.js"])
      expect(normalizeRequestPath(path), path).toBeNull();
  });

  it("verifies real file hashes and snapshots only the listed runtime files", async () => {
    const directory = await fixture();
    await writeFile(join(directory, "unlisted-private.txt"), "private");
    const files = await verifyDemoFiles(directory, valid());
    expect([...files.keys()].sort()).toEqual(["assets/app.js", "got-pov.html"]);
    await writeFile(join(directory, "assets/app.js"), "replacement");
    expect(files.get("assets/app.js").data.toString()).toBe("export const demo = true;\n");
  });

  it("fails before serving a missing or modified runtime asset", async () => {
    const directory = await fixture();
    await writeFile(join(directory, "assets/app.js"), "modified");
    await expect(verifyDemoFiles(directory, valid())).rejects.toThrow(/hash|changed|match/i);
    await rm(join(directory, "assets/app.js"));
    await expect(verifyDemoFiles(directory, valid())).rejects.toThrow();
  });

  it("refuses a symlinked file even when its target hash matches", async () => {
    const directory = await fixture();
    await writeFile(join(directory, "outside.txt"), "private input");
    await symlink(join(directory, "outside.txt"), join(directory, "assets/image.png"));
    await expect(verifyDemoFiles(directory, { version: 1, files: { ...valid().files, "assets/image.png": sha("private input") } })).rejects.toThrow(/symlink/i);
  });

  it("refuses a symlinked runtime directory", async () => {
    const directory = await fixture();
    await mkdir(join(directory, "elsewhere"));
    await writeFile(join(directory, "elsewhere/file.js"), "private input");
    await symlink(join(directory, "elsewhere"), join(directory, "assets/linked"));
    await expect(verifyDemoFiles(directory, { version: 1, files: { ...valid().files, "assets/linked/file.js": sha("private input") } })).rejects.toThrow(/symlink/i);
  });

  it("creates an unbound verified server rather than serving a directory", async () => {
    const directory = await fixture(); const server = await createDemoServer(directory, valid());
    expect(server.listening).toBe(false);
    server.close();
  });

  it("constructs platform browser calls as arguments and rejects nonlocal URLs", () => {
    expect(browserCommand("http://127.0.0.1:5173/got-pov.html", "darwin")).toEqual({ command: "open", args: ["http://127.0.0.1:5173/got-pov.html"] });
    expect(browserCommand("http://127.0.0.1:5183/got-pov.html", "linux").args).toEqual(["http://127.0.0.1:5183/got-pov.html"]);
    expect(browserCommand("http://127.0.0.1:5174/got-game.html", "darwin")).toEqual({ command: "open", args: ["http://127.0.0.1:5174/got-game.html"] });
    for (const url of ["https://example.com/", "file:///etc/passwd", "http://0.0.0.0:5173/got-pov.html", "http://127.0.0.1:5173/got-pov.html?x=command"])
      expect(() => browserCommand(url, "darwin")).toThrow();
  });

  it("launches Node from its own extracted folder even when that path contains spaces", async () => {
    const directory = await fixture();
    const game = join(directory, "Extracted demo with spaces");
    const binaries = join(directory, "stub-bin");
    await mkdir(game); await mkdir(binaries);
    const command = join(game, "Start-Demo.command");
    await writeFile(command, await readFile(new URL("../scripts/Start-Demo.command", import.meta.url)));
    await writeFile(join(binaries, "node"), '#!/bin/sh\nprintf "%s\\n" "$PWD"\nprintf "%s\\n" "$@"\n', { mode: 0o700 });
    const { stdout } = await promisify(execFile)("bash", [command], { env: { ...process.env, PATH: `${binaries}:${process.env.PATH ?? "/usr/bin:/bin"}` } });
    expect(stdout.trim().split("\n")).toEqual([game, "./play-demo.mjs"]);
  });
});
