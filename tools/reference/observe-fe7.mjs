import assert from "node:assert/strict";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { startSession } from "./session.mjs";

const directory = ".local-reference/fe7-us";
await mkdir(`${directory}/captures`, { recursive: true });
await mkdir(`${directory}/states`, { recursive: true });
const log = `observations-${Date.now()}.jsonl`;
const ref = await startSession({ rom: process.argv[2], directory, log });
const checks = [];
const screenshots = [];
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const capture = async (name) => {
  const result = await ref.capture(name);
  screenshots.push({ name, frame: result.frame, rgbaSha256: result.sha256 });
  return result;
};
const check = (id, method, observed, expected) => {
  assert.deepEqual(observed, expected, id);
  checks.push({ id, method, observed, expected, passed: true });
  console.log(`PASS ${id}`);
};
const press = (key, settle = 40) => ref.press(key, settle, 3);
const word = async (address) => Buffer.from(await ref.read(address, 4)).readUInt32LE();
const unit = async (id) => {
  const address = await word(0x08b92eb0 + id * 4);
  const bytes = Buffer.from(await ref.read(address, 72));
  const classCon = (await ref.read(bytes.readUInt32LE(4) + 0x11, 1))[0];
  const characterCon = (await ref.read(bytes.readUInt32LE(0) + 0x13, 1))[0];
  return { address, flags: bytes.readUInt32LE(12), x: bytes[16], y: bytes[17], hp: bytes[19], maxHp: bytes[18],
    pow: bytes[20], skl: bytes[21], spd: bytes[22], def: bytes[23], res: bytes[24], lck: bytes[25],
    con: classCon + characterCon + bytes[26], items: Array.from({ length: 5 }, (_, i) => bytes.readUInt16LE(30 + i * 2)),
    rescue: bytes[27] };
};
const battle = async (address) => {
  const bytes = Buffer.from(await ref.read(address, 128));
  return { canCounter: bytes[0x52], triangleHit: bytes.readInt8(0x53), triangleMight: bytes.readInt8(0x54),
    attack: bytes.readInt16LE(0x5a), defense: bytes.readInt16LE(0x5c), as: bytes.readInt16LE(0x5e),
    hit: bytes.readInt16LE(0x64), crit: bytes.readInt16LE(0x6a) };
};
const cursor = async (x, y) => {
  await ref.frames(30);
  const before = Buffer.from(await ref.read(0x0202bbcc, 4));
  const dx = x - before.readInt16LE(0), dy = y - before.readInt16LE(2);
  for (let i = 0; i < Math.abs(dx); i++) await press(dx > 0 ? "RIGHT" : "LEFT", 20);
  for (let i = 0; i < Math.abs(dy); i++) await press(dy > 0 ? "DOWN" : "UP", 20);
  const after = Buffer.from(await ref.read(0x0202bbcc, 4));
  assert.deepEqual([after.readInt16LE(0), after.readInt16LE(2)], [x, y], "Cursor arrival");
};
const enterAttack = async (y, weaponIndex = 0) => {
  await ref.load("observed-baseline");
  await cursor(15, 9);
  await press("A", 45);
  await cursor(15, y);
  await press("A", 80);
  await ref.save("observed-attack-command");
  await press("A");
  for (let i = 0; i < weaponIndex; i++) await press("DOWN", 25);
  await press("A");
};

try {
  // Only save metadata is changed here. The ROM remains byte-identical.
  await ref.frames(300);
  await ref.press("START", 120);
  await ref.frames(300);
  await ref.press("START", 120);
  await ref.send(`export-save ${directory}/observed-fresh.sav`);
  const save = await readFile(`${directory}/observed-fresh.sav`);
  const originalSaveHash = hash(save);
  save[0x0e] |= 3;
  let sum = 0, xor = 0;
  for (let i = 0; i < 0x50; i += 2) { const value = save.readUInt16LE(i); sum += value; xor ^= value; }
  save.writeUInt16LE((sum + xor) & 65535, 0x60);
  await writeFile(`${directory}/observed-selection.sav`, save);
  await ref.send(`import-save ${directory}/observed-selection.sav`);
  await ref.frames(400);
  await ref.press("START", 120);
  await ref.press("START", 120);
  check("REF-SETUP-01-valid-save-metadata", "isolated-ROM-function", (await ref.call(0x0809ef94)).r0, 1);
  await ref.call(0x080a06c4, 0, 0, 2); // FE7 SaveNewGame(slot 0, Normal, Eliwood).
  await ref.send(`export-save ${directory}/observed-eliwood-normal.sav`);
  await ref.send("reset");
  await ref.frames(400);
  await ref.press("START", 120);
  await ref.press("START", 120);
  await ref.press("A", 180);
  await capture("observed-chapter11-slot");
  await ref.press("R", 90);
  await ref.press("B", 90);
  await ref.press("A", 600);
  await ref.press("START", 600);
  await ref.press("RIGHT", 20);
  await ref.press("A", 600);
  await ref.press("START", 600);
  await ref.frames(300);
  await ref.press("START", 600);
  const play = await ref.read(0x0202bbf8, 32);
  check("REF-SETUP-02-eliwood-normal", "normal-input-and-RAM-observation",
    { chapter: play[14], faction: play[15], turn: play[16] + play[17] * 256, hard: Boolean(play[20] & 64), route: play[27] },
    { chapter: 12, faction: 0, turn: 1, hard: false, route: 2 });
  await capture("observed-baseline");
  await ref.save("observed-baseline");
  const combatUnits = { attacker: await unit(3), defender: await unit(135) };

  const original = await unit(1);
  await press("A", 30);
  await cursor(15, 10);
  await press("A");
  await capture("observed-move-command");
  await press("B", 30);
  await capture("observed-move-cancel");
  await press("B", 30);
  check("REF-FLOW-01-cancel-before-commit", "normal-input", await unit(1), original);

  await ref.load("observed-baseline");
  await press("A", 25); await press("A"); await press("DOWN", 15); await press("A"); await press("A");
  await capture("observed-trade-open");
  await ref.save("observed-trade-open");
  await press("B"); await press("B"); await press("B");
  check("REF-FLOW-02-abandoned-trade", "normal-input", await unit(1), original);
  await ref.load("observed-trade-open");
  await press("DOWN", 10); await press("A", 10); await press("DOWN", 10); await press("A", 35);
  await press("B", 35);
  await capture("observed-trade-committed-menu");
  check("REF-FLOW-03-trade-retains-command", "normal-input", Boolean((await unit(1)).flags & 2), false);
  await press("B", 35);
  const traded = await unit(1), partner = await unit(2);
  check("REF-FLOW-04-back-after-trade-ends-action", "normal-input",
    { ended: Boolean(traded.flags & 2), actorItems: traded.items, partnerItems: partner.items },
    { ended: true, actorItems: [10249, 7683, 0, 0, 0], partnerItems: [875, 7702, 0, 0, 0] });

  await ref.load("observed-baseline");
  await cursor(14, 11); await press("A", 25); await press("A"); await press("A", 25); await press("A", 180);
  await capture("observed-rescue-canto");
  await ref.save("observed-rescue-canto");
  const carrier = await unit(2), passenger = await unit(1);
  check("REF-RESCUE-01-carried-is-alive", "normal-input",
    { rescuing: Boolean(carrier.flags & 16), ended: Boolean(carrier.flags & 2), passengerHidden: Boolean(passenger.flags & 1),
      rescued: Boolean(passenger.flags & 32), dead: Boolean(passenger.flags & 4), hp: passenger.hp },
    { rescuing: true, ended: false, passengerHidden: true, rescued: true, dead: false, hp: 18 });
  await cursor(13, 11); await press("A", 50); await capture("observed-canto-wait-menu"); await press("A", 60);
  const movedCarrier = await unit(2);
  check("REF-RESCUE-02-canto-displacement", "normal-input",
    { x: movedCarrier.x, y: movedCarrier.y, ended: Boolean(movedCarrier.flags & 2) }, { x: 13, y: 11, ended: true });

  await enterAttack(6);
  await capture("observed-melee-forecast");
  await ref.save("observed-melee-forecast");
  check("REF-COMBAT-01-melee-forecast", "normal-input-and-working-copy-read",
    { actor: await battle(0x0203a3f0), target: await battle(0x0203a470) },
    { actor: { canCounter: 1, triangleHit: 15, triangleMight: 1, attack: 13, defense: 7, as: 7, hit: 100, crit: 2 },
      target: { canCounter: 1, triangleHit: -15, triangleMight: -1, attack: 12, defense: 3, as: 5, hit: 45, crit: 0 } });
  const beforeCancel = { actor: await unit(3), target: await unit(135) };
  await press("B");
  check("REF-COMBAT-02-forecast-cancel", "normal-input", { actor: await unit(3), target: await unit(135) }, beforeCancel);
  const runCombat = async () => {
    await ref.load("observed-melee-forecast"); await press("A", 1200);
    return { actor: await unit(3), target: await unit(135), pixels: (await capture("observed-melee-result")).sha256 };
  };
  const result = await runCombat();
  check("REF-COMBAT-03-resolution", "normal-input",
    { actorHp: result.actor.hp, targetHp: result.target.hp, actorUses: result.actor.items[0] >> 8,
      targetUses: result.target.items[0] >> 8, ended: Boolean(result.actor.flags & 2) },
    { actorHp: 18, targetHp: 10, actorUses: 45, targetUses: 44, ended: true });
  check("REF-COMBAT-04-identical-state-replay", "save-state-replay", await runCombat(), result);

  await enterAttack(7, 1);
  const rangedActor = await battle(0x0203a3f0), rangedTarget = await battle(0x0203a470);
  check("REF-COMBAT-05-range-two", "normal-input-and-working-copy-read",
    { damage: rangedActor.attack - rangedTarget.defense, as: rangedActor.as, hit: rangedActor.hit, crit: rangedActor.crit, counter: rangedTarget.canCounter },
    { damage: 9, as: 6, hit: 51, crit: 2, counter: 0 });
  await capture("observed-ranged-forecast");
  await press("A", 1200);
  const rangedResult = await unit(3);
  check("REF-COMBAT-06-physical-miss-durability", "normal-input",
    { actorHp: rangedResult.hp, targetHp: (await unit(135)).hp, equippedIid: rangedResult.items[0] & 255, uses: rangedResult.items[0] >> 8,
      targetUses: (await unit(135)).items[0] >> 8, ended: Boolean(rangedResult.flags & 2) },
    { actorHp: 23, targetHp: 20, equippedIid: 28, uses: 20, targetUses: 45, ended: true });
  await capture("observed-physical-miss");

  // Controlled RAM changes are test setup, not ordinary campaign observations.
  for (const speed of [8, 9]) {
    await ref.load("observed-baseline"); await cursor(15, 9); await press("A", 45); await cursor(15, 6); await press("A", 80);
    await ref.write8(33734112 + 0x16, speed); await press("A"); await press("A");
    const actor = await battle(0x0203a3f0), target = await battle(0x0203a470);
    await capture(`observed-as-gap-${speed - 5}`);
    await press("A", 1200);
    check(`REF-COMBAT-07-as-gap-${speed - 5}`, "RAM-setup-then-normal-input",
      { gap: actor.as - target.as, targetHp: (await unit(135)).hp, actorUses: (await unit(3)).items[0] >> 8 },
      { gap: speed - 5, targetHp: speed === 8 ? 10 : 0, actorUses: speed === 8 ? 45 : 44 });
  }
  await ref.load("observed-baseline"); await cursor(15, 9); await press("A", 45); await cursor(15, 6); await press("A", 80);
  await ref.write8(33734112 + 0x16, 9); await ref.write8(33734112 + 0x1f, 1); await press("A"); await press("A");
  await capture("observed-last-use-forecast"); await press("A", 1200);
  check("REF-COMBAT-08-last-use-no-followup", "RAM-setup-then-normal-input",
    { hp: (await unit(135)).hp, actorItems: (await unit(3)).items }, { hp: 10, actorItems: [5148, 0, 0, 0, 0] });

  for (const conBonus of [7, 8]) {
    await ref.load("observed-baseline"); await ref.write8(33733968 + 0x1a, conBonus);
    const aid = (await ref.call(0x08018450, 33734040)).r0;
    const allowed = (await ref.call(0x08017db4, 33734040, 33733968)).r0;
    check(`REF-RESCUE-03-aid-${conBonus + 7}`, "RAM-setup-and-isolated-ROM-function",
      { aid, targetCon: conBonus + 7, allowed }, { aid: 14, targetCon: conBonus + 7, allowed: conBonus === 7 ? 1 : 0 });
  }
  await ref.load("observed-rescue-canto");
  check("REF-RESCUE-04-carrier-stat-floor", "isolated-ROM-function",
    { skl: (await ref.call(0x08018af0, 33734040)).r0, spd: (await ref.call(0x08018b30, 33734040)).r0 }, { skl: 7, spd: 5 });
  for (const phase of [0, 128]) {
    await ref.load("observed-rescue-canto"); await ref.write8(0x0202bbf8 + 15, phase);
    await ref.call(0x08017e08, 33734040, 15, 11);
    const dropped = await unit(1);
    check(`REF-RESCUE-05-drop-phase-${phase}`, "RAM-setup-and-isolated-ROM-function",
      { ended: Boolean(dropped.flags & 2), carried: Boolean(dropped.flags & 32), hidden: Boolean(dropped.flags & 1), rescue: dropped.rescue, x: dropped.x, y: dropped.y },
      { ended: phase === 0, carried: false, hidden: false, rescue: 0, x: 15, y: 11 });
  }
  await ref.load("observed-melee-forecast"); await ref.write8(0x0203a3f0 + 0x16, 1); await ref.write8(0x0203a3f0 + 0x1a, 0);
  await ref.call(0x08028b68, 0x0203a3f0);
  check("REF-STATS-01-attack-speed-floor", "RAM-setup-and-isolated-ROM-function",
    Buffer.from(await ref.read(0x0203a3f0 + 0x5e, 2)).readInt16LE(), 0);

  const weapons = {};
  for (const [name, iid] of [["ironSword", 1], ["ironAxe", 31], ["javelin", 28]]) {
    weapons[name] = {
      might: (await ref.call(0x080172e0, iid)).r0,
      hit: (await ref.call(0x080172f8, iid)).r0,
      weight: (await ref.call(0x08017310, iid)).r0,
      crit: (await ref.call(0x08017328, iid)).r0,
      maxUses: (await ref.call(0x080172bc, iid)).r0
    };
  }

  const report = {
    capturedAt: new Date().toISOString(),
    reference: { game: "FE7", region: "US", route: "Eliwood", difficulty: "Normal", romSha1: "c735fdbb9e8abe19e0c6a44708df19acc962e204" },
    emulator: { version: ref.ready.version, sourceCommit: "26b7884bc25a5933960f3cdcd98bac1ae14d42e2", frontend: "local C driver", bios: "mGBA built-in", renderer: "software", build: "LIBMGBA_ONLY; M_CORE_GB=OFF; ENABLE_SCRIPTING=OFF; USE_DEBUGGERS=OFF" },
    sourceReference: { repository: "https://github.com/StanHash/fe7_us", commit: "5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b" },
    setup: { originalSaveHash, selectionSaveHash: hash(save), metadataFlagOffset: 14, metadataFlagValue: 3, checksumOffset: 96,
      newGameRoutine: "0x080A06C4", newGameArguments: [0, 0, 2], tactician: "none", chapter: "11: Taking Leave" },
    scope: "Runtime observations in mGBA. Normal-input captures and explicitly instrumented function probes are distinguished per check. Not exhaustive FE7 or hardware validation.",
    log, logSha256: hash(await readFile(`${directory}/${log}`)),
    fixtures: { combatUnits, weapons },
    checks, screenshots
  };
  await writeFile(`${directory}/observations.json`, `${JSON.stringify(report, null, 2)}\n`);
  await mkdir("docs/reference", { recursive: true });
  await writeFile("docs/reference/fe7-us-observations.json", `${JSON.stringify(report, null, 2)}\n`);
  console.log(`${checks.length} reference checks passed; report: ${directory}/observations.json`);
} finally { await ref.close(); }
