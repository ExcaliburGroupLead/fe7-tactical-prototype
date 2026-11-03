import { expect } from "@playwright/test";
import { test } from "./localChrome";
import { resolve } from "node:path";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

test("private reference files stay unavailable through normal and filesystem Vite routes", async ({ request }) => {
  const rom = resolve("reference-roms/fe7-us.gba");
  const probeName = `e2e-private-probe-${randomUUID()}.txt`;
  const probe = resolve(".local-reference", probeName);
  await mkdir(resolve(".local-reference"), { recursive: true });
  await writeFile(probe, "Private-route test probe.\n", { flag: "wx" });
  const paths = [
    "/reference-roms/fe7-us.gba",
    "/reference-roms/fe6-binding-blade-translated.zip",
    "/reference-roms/manifest.json",
    `/.local-reference/${probeName}`,
    `/@fs/${rom}`
  ];
  // HEAD verifies the denial without copying private reference binaries into
  // response bodies or browser-test artifacts, even if the guard regresses.
  try {
    for (const path of paths) {
      const response = await request.head(path);
      expect(response.status(), path).toBe(403);
    }
  } finally {
    await unlink(probe);
  }
});
