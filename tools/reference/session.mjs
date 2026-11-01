import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { readFile, writeFile, appendFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { resolve } from "node:path";

const crc32 = (bytes) => {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

function png(rgba, width, height) {
  const chunk = (type, data) => {
    const name = Buffer.from(type);
    const size = Buffer.alloc(4);
    size.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
    return Buffer.concat([size, name, data, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 6;
  const scanlines = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) rgba.copy(scanlines, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header),
    chunk("IDAT", deflateSync(scanlines)), chunk("IEND", Buffer.alloc(0))]);
}

export const keys = { A: 1, B: 2, SELECT: 4, START: 8, RIGHT: 16, LEFT: 32, UP: 64, DOWN: 128, R: 256, L: 512 };

export async function startSession({ rom, directory = ".local-reference/fe7-us", log = "session.jsonl" } = {}) {
  rom = resolve(rom ?? `${directory}/reference.gba`);
  const sha1 = createHash("sha1").update(await readFile(rom)).digest("hex");
  if (sha1 !== "c735fdbb9e8abe19e0c6a44708df19acc962e204") throw new Error("FE7 US reference hash mismatch");
  const child = spawn(resolve(".local-reference/mgba-driver"), [rom], { stdio: ["pipe", "pipe", "inherit"] });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  const exited = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code) => code === 0 ? resolve() : reject(new Error(`Emulator exited ${code}`)));
  });
  const next = async () => {
    const result = await lines.next();
    if (result.done) throw new Error("Emulator ended before replying");
    return JSON.parse(result.value);
  };
  const ready = await next();
  const logPath = resolve(directory, log);
  await appendFile(logPath, `${JSON.stringify({ kind: "session", romSha1: sha1, ...ready })}\n`);
  const send = async (command) => {
    child.stdin.write(`${command}\n`);
    const result = await next();
    await appendFile(logPath, `${JSON.stringify({ command, result })}\n`);
    if (result.ok === false) throw new Error(`Emulator rejected: ${command}`);
    return result;
  };
  return {
    ready, send,
    frames: (count, mask = 0) => send(`frames ${count} ${mask}`),
    async press(key, settle = 20, duration = 2) {
      await send(`frames ${duration} ${typeof key === "number" ? key : keys[key]}`);
      return send(`frames ${settle} 0`);
    },
    async read(address, count) { return (await send(`read ${address.toString(16)} ${count}`)).bytes; },
    async write8(address, value) { return send(`write8 ${address.toString(16)} ${value}`); },
    async call(address, ...args) {
      return send(`call ${[address, ...Array.from({ length: 4 }, (_, i) => args[i] ?? 0)].map((n) => n.toString(16)).join(" ")}`);
    },
    async capture(name) {
      if (!/^[a-zA-Z0-9_-]+$/.test(name)) throw new Error("Invalid capture name");
      const relative = `${directory}/captures/${name}.rgba`;
      const capture = await send(`capture ${relative}`);
      const rgba = await readFile(relative);
      const output = `${directory}/captures/${name}.png`;
      await writeFile(output, png(rgba, 240, 160));
      return { ...capture, path: resolve(output), sha256: createHash("sha256").update(rgba).digest("hex") };
    },
    save: (name) => send(`save ${directory}/states/${name}.state`),
    load: (name) => send(`load ${directory}/states/${name}.state`),
    async close() { child.stdin.end("quit\n"); await exited; }
  };
}
