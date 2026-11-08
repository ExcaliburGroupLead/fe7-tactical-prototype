import { describe, expect, it } from "vitest";
// @ts-expect-error Portable build tooling is plain JavaScript.
import { crc32, createStoredZip } from "../scripts/stored-zip.mjs";

describe("deterministic dependency-free release archive", () => {
  it("matches the standard CRC-32 check value and empty input", () => {
    expect(crc32(Buffer.from("123456789"))).toBe(0xcbf43926);
    expect(crc32(Buffer.alloc(0))).toBe(0);
  });

  it("produces identical archives regardless of input insertion order", () => {
    const first = new Map([["assets/game.js", Buffer.from("game")], ["Start-Demo.command", Buffer.from("launch")]]);
    const second = new Map([...first].reverse());
    expect(createStoredZip(first)).toEqual(createStoredZip(second));
    expect(first.get("assets/game.js")!.toString()).toBe("game");
  });

  it("rejects unsafe names and unsupported member inputs before writing", () => {
    for (const name of ["../outside", "/absolute", "assets/../outside", "assets//empty", "assets\\outside", ""]) {
      expect(() => createStoredZip(new Map([[name, Buffer.from("x")]]))).toThrow(/member/);
    }
    expect(() => createStoredZip(new Map())).toThrow(/file list/);
    expect(() => createStoredZip(new Map([["game.html", "not bytes"]]))).toThrow(/member/);
  });
});
