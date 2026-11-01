import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { startSession } from "./session.mjs";

const directory = ".local-reference/fe7-us";
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const previousBytes = await readFile("docs/reference/fe7-us-observations.json");
const previous = JSON.parse(previousBytes);
assert.equal(previous.reference.romSha1, "c735fdbb9e8abe19e0c6a44708df19acc962e204");
assert(previous.checks.every((entry) => entry.passed));
const baselineHashes = {};
for (const name of ["observed-baseline", "observed-melee-forecast"]) {
  baselineHashes[name] = hash(await readFile(`${directory}/states/${name}.state`));
}
const log = `extended-${Date.now()}.jsonl`;
const ref = await startSession({ rom: process.argv[2], directory, log });
const checks = [], screenshots = [];
const actorAddress = 0x0202bde0, carrierAddress = 0x0202bd98, passengerAddress = 0x0202bd50;
const actorBattle = 0x0203a3f0, targetBattle = 0x0203a470, battleStats = 0x0203a3d8, hitsAddress = 0x0203a4f0;
const check = (id, method, observed, expected) => {
  assert.deepEqual(observed, expected, id);
  checks.push({ id, method, observed, expected, passed: true });
  console.log(`PASS ${id}`);
};
const press = (key, settle = 40) => ref.press(key, settle, 3);
const word = async (address) => Buffer.from(await ref.read(address, 4)).readUInt32LE();
const half = async (address) => Buffer.from(await ref.read(address, 2)).readInt16LE();
const put16 = async (address, value) => {
  await ref.write8(address, value & 255);
  await ref.write8(address + 1, (value >>> 8) & 255);
};
const put32 = async (address, value) => {
  for (let i = 0; i < 4; i++) await ref.write8(address + i, (value >>> (8 * i)) & 255);
};
const unit = async (id) => {
  const address = await word(0x08b92eb0 + id * 4);
  const bytes = Buffer.from(await ref.read(address, 72));
  return { address, flags: bytes.readUInt32LE(12), x: bytes[16], y: bytes[17], hp: bytes[19], rescue: bytes[27],
    items: Array.from({ length: 5 }, (_, i) => bytes.readUInt16LE(30 + i * 2)) };
};
const availability = (unit) => ({ ended: Boolean(unit.flags & 2), canto: Boolean(unit.flags & 64) });
const capture = async (name) => {
  await ref.frames(2);
  const result = await ref.capture(name);
  screenshots.push({ name, frame: result.frame, rgbaSha256: result.sha256 });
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
const mapCellAddress = async (variable, x, y) => (await word((await word(variable)) + y * 4)) + x;
const mapCost = async (x, y) => (await ref.read(await mapCellAddress(0x0202e3e4, x, y), 1))[0];
const mountedCommand = async (to = [14, 11]) => {
  await cursor(14, 11); await press("A", 25); await cursor(...to); await press("A", 60);
};
const rescueEliwood = async () => { await press("A", 25); await press("DOWN", 25); await press("A", 180); };
const prepareCarrier = async () => {
  await ref.load("observed-baseline");
  await ref.write8(passengerAddress + 12, 33); await ref.write8(passengerAddress + 27, 2);
  await ref.write8(carrierAddress + 12, 16); await ref.write8(carrierAddress + 27, 1);
};
const attackCommand = async () => {
  await ref.load("observed-baseline"); await cursor(15, 9); await press("A", 45);
  await cursor(15, 6); await press("A", 80);
};
const confirmAttack = async () => { await press("A"); await press("A"); await press("A", 1400); };
const hitRecords = async () => {
  const bytes = Buffer.from(await ref.read(hitsAddress, 28)), records = [];
  for (let offset = 0; offset < bytes.length; offset += 4) {
    if (bytes[offset + 2] & 128) break;
    records.push({ defender: Boolean(bytes.readUInt16LE(offset) & 8), miss: Boolean(bytes[offset] & 2), damage: bytes[offset + 3] });
  }
  return records;
};

try {
  await ref.load("observed-baseline");
  const play = await ref.read(0x0202bbf8, 32);
  check("EXT-SETUP-01", "baseline-state-and-RAM-read",
    { chapter: play[14], phase: play[15], turn: play[16], hard: Boolean(play[20] & 64), route: play[27] },
    { chapter: 12, phase: 0, turn: 1, hard: false, route: 2 });
  // All unit addresses are checked before any instrumented setup uses them.
  assert.equal((await unit(1)).address, passengerAddress);
  assert.equal((await unit(2)).address, carrierAddress);
  assert.equal((await unit(3)).address, actorAddress);

  await mountedCommand();
  await press("DOWN"); await press("DOWN"); await press("A"); await press("A");
  await press("DOWN", 10); await press("A", 10); await press("DOWN", 10); await press("A", 35); await press("B", 35);
  check("EXT-TRADE-01-command", "normal-input", availability(await unit(2)), { ended: false, canto: false });
  const tradedItems = (await unit(2)).items;
  await press("B", 100);
  check("EXT-TRADE-02-back-canto", "normal-input", { ...availability(await unit(2)), items: (await unit(2)).items },
    { ended: false, canto: true, items: tradedItems });
  await capture("extended-trade-canto");
  await press("B", 80);
  check("EXT-CANTO-01-back-cannot-undo-commit", "normal-input", { ...availability(await unit(2)), items: (await unit(2)).items },
    { ended: false, canto: true, items: tradedItems });

  await ref.load("observed-baseline"); await mountedCommand([15, 10]); await rescueEliwood();
  check("EXT-CANTO-02-remaining-six", "normal-input-and-movement-map-read",
    { ...availability(await unit(2)), spent: (await ref.read(0x0203a85c + 16, 1))[0], boundaryCost: await mapCost(16, 5), beyondCost: await mapCost(17, 5) },
    { ended: false, canto: true, spent: 2, boundaryCost: 6, beyondCost: 255 });
  await ref.save("extended-rescue-anchor");
  await cursor(17, 5); await press("A", 60);
  check("EXT-CANTO-03-reject-over-budget", "normal-input", { x: (await unit(2)).x, y: (await unit(2)).y, ...availability(await unit(2)) },
    { x: 15, y: 10, ended: false, canto: true });
  await cursor(14, 10); await press("A", 60); await capture("extended-canto-wait-only"); await press("B", 60);
  check("EXT-CANTO-04-cancel-preview-anchor", "normal-input", { x: (await unit(2)).x, y: (await unit(2)).y, boundaryCost: await mapCost(16, 5), passenger: (await unit(2)).rescue },
    { x: 15, y: 10, boundaryCost: 6, passenger: 1 });
  await cursor(16, 5); await press("A", 60); await press("A", 60);
  check("EXT-CANTO-05-exact-budget-wait", "normal-input", { x: (await unit(2)).x, y: (await unit(2)).y, ended: availability(await unit(2)).ended },
    { x: 16, y: 5, ended: true });

  await ref.load("observed-baseline");
  // Forest terrain ID at one destination, without changing ROM or campaign content.
  await ref.write8(await mapCellAddress(0x0202e3e0, 15, 10), 12);
  await mountedCommand([15, 10]); await rescueEliwood();
  check("EXT-CANTO-06-forest-budget", "RAM-terrain-setup-then-normal-input",
    { spent: (await ref.read(0x0203a85c + 16, 1))[0], boundaryCost: await mapCost(16, 7), beyondCost: await mapCost(16, 6) },
    { spent: 4, boundaryCost: 4, beyondCost: 255 });
  await ref.load("observed-baseline"); await ref.write8(carrierAddress + 29, 250); // Signed -6 bonus: total MOV 2.
  await mountedCommand([15, 10]); await rescueEliwood();
  check("EXT-CANTO-07-exhausted-rescue", "RAM-MOV-setup-then-normal-input", availability(await unit(2)), { ended: true, canto: false });

  await ref.load("observed-baseline");
  await ref.write8(carrierAddress + 19, 21); await put16(carrierAddress + 34, 0x036b);
  await mountedCommand(); await press("DOWN"); await press("A"); await press("DOWN"); await press("DOWN"); await press("A"); await press("A", 240);
  check("EXT-CANTO-08-item-use", "RAM-HP-inventory-setup-then-normal-input",
    { ...availability(await unit(2)), hp: (await unit(2)).hp, uses: (await unit(2)).items[2] >>> 8 }, { ended: false, canto: true, hp: 31, uses: 2 });

  await prepareCarrier(); await mountedCommand(); await press("A"); await press("A", 180);
  check("EXT-CANTO-09-drop", "RAM-carrier-setup-then-normal-input",
    { ...availability(await unit(2)), carrierPassenger: (await unit(2)).rescue, passengerCarrier: (await unit(1)).rescue,
      passengerEnded: availability(await unit(1)).ended, passengerHp: (await unit(1)).hp },
    { ended: false, canto: true, carrierPassenger: 0, passengerCarrier: 0, passengerEnded: true, passengerHp: 18 });

  await ref.load("observed-baseline"); await cursor(15, 11); await press("A", 25); await cursor(16, 10); await press("A", 60); await press("A"); await press("A", 180);
  check("EXT-RESCUE-01-foot-ends", "normal-input", { ...availability(await unit(1)), passenger: (await unit(1)).rescue, passengerHp: (await unit(4)).hp },
    { ended: true, canto: false, passenger: 4, passengerHp: 17 });

  await prepareCarrier(); await cursor(15, 9); await press("A", 25); await cursor(14, 10); await press("A", 60); await press("A"); await press("A", 180);
  check("EXT-TAKE-01-retains-command", "RAM-carrier-setup-then-normal-input",
    { ...availability(await unit(3)), passenger: (await unit(3)).rescue, oldCarrierPassenger: (await unit(2)).rescue, passengerCarrier: (await unit(1)).rescue },
    { ended: false, canto: false, passenger: 1, oldCarrierPassenger: 0, passengerCarrier: 3 });
  await capture("extended-take-command"); await press("B", 100);
  check("EXT-TAKE-02-back-canto", "RAM-carrier-setup-then-normal-input", availability(await unit(3)), { ended: false, canto: true });

  for (const uses of [1, 2, 3]) {
    await attackCommand();
    const targetAddress = (await unit(135)).address;
    await ref.write8(targetAddress + 18, 60); await ref.write8(targetAddress + 19, 60);
    await put16(actorAddress + 30, (uses << 8) | 11); await ref.write8(actorAddress + 40, 181); await ref.write8(actorAddress + 22, 11);
    await press("A"); await press("A");
    await capture(`extended-brave-forecast-${uses}`);
    await press("A", 1400);
    check(`EXT-BRAVE-0${uses}`, "RAM-HP-weapon-rank-Speed-setup-then-normal-input",
      { actorHp: (await unit(3)).hp, targetHp: (await unit(135)).hp, actorItems: (await unit(3)).items, rounds: await hitRecords() },
      { actorHp: 18, targetHp: uses === 3 ? 4 : 32, actorItems: [5148, 0, 0, 0, 0], rounds: [
        { defender: false, miss: false, damage: 14 }, { defender: false, miss: false, damage: 14 }, { defender: true, miss: false, damage: 5 },
        ...(uses === 3 ? [{ defender: false, miss: false, damage: 14 }, { defender: false, miss: false, damage: 14 }] : [])
      ] });
    await capture(`extended-brave-${uses}-use-result`);
  }
  await attackCommand(); await ref.write8((await unit(135)).address + 19, 10); await confirmAttack();
  check("EXT-COMBAT-01-lethal-prevents-counter", "RAM-HP-setup-then-normal-input",
    { actorHp: (await unit(3)).hp, targetHp: (await unit(135)).hp, targetUses: (await unit(135)).items[0] >>> 8, rounds: await hitRecords() },
    { actorHp: 23, targetHp: 0, targetUses: 45, rounds: [{ defender: false, miss: false, damage: 10 }] });

  for (const [a, b] of [[false, false], [true, false], [false, true], [true, true]]) {
    await ref.load("observed-melee-forecast");
    const aa = await word(actorBattle + 76), ba = await word(targetBattle + 76);
    await put32(actorBattle + 76, a ? aa | 256 : aa & ~256); await put32(targetBattle + 76, b ? ba | 256 : ba & ~256);
    await ref.call(0x0802a170, actorBattle, targetBattle);
    check(`EXT-REAVER-${Number(a)}${Number(b)}`, "RAM-attributes-and-isolated-triangle-function",
      { hit: Buffer.from(await ref.read(actorBattle + 83, 1)).readInt8(), damage: Buffer.from(await ref.read(actorBattle + 84, 1)).readInt8() },
      a !== b ? { hit: -30, damage: -2 } : { hit: 15, damage: 1 });
  }
  for (const crit of [0, 100]) {
    await ref.load("observed-melee-forecast"); await ref.call(0x08028f84);
    // Real-combat mode; forecast mode suppresses critical rolls.
    await put16(battleStats, 1); await put16(battleStats + 6, 13); await put16(battleStats + 8, 3);
    await put16(battleStats + 10, 100); await put16(battleStats + 12, crit); await put16(battleStats + 14, 0);
    await ref.call(0x08029264, actorBattle);
    check(`EXT-CRITICAL-${crit}`, "RAM-battle-inputs-and-isolated-damage-function",
      { damage: await half(battleStats + 4), critical: Boolean((await ref.read(hitsAddress, 1))[0] & 1) },
      { damage: crit ? 30 : 10, critical: Boolean(crit) });
  }
  for (const [iid, expectedUses] of [[1, 5], [56, 4]]) {
    await ref.load("observed-melee-forecast"); const attributes = (await ref.call(0x0801727c, iid)).r0;
    await ref.call(0x08028f84); await put16(hitsAddress, 2); await put16(actorBattle + 72, (5 << 8) | iid); await put32(actorBattle + 76, attributes);
    const hpBefore = (await ref.read(targetBattle + 19, 1))[0];
    await ref.call(0x0802939c, actorBattle, targetBattle);
    check(`EXT-MISS-${iid}`, "RAM-miss-flag-and-isolated-hit-effects-function",
      { uses: (await half(actorBattle + 72)) >>> 8, targetHp: (await ref.read(targetBattle + 19, 1))[0] }, { uses: expectedUses, targetHp: hpBefore });
  }
  for (const triangle of [-1, 0, 1]) {
    await ref.load("observed-melee-forecast");
    await put16(actorBattle + 72, 0x2809); // Rapier, with controlled Power and triangle input.
    await ref.write8(actorBattle + 20, 10); await ref.write8(actorBattle + 84, triangle & 255);
    await put32(targetBattle + 4, await word(actorAddress + 4)); // Cavalier class; not a legal targeting/menu test.
    await ref.call(0x08028b10, actorBattle, targetBattle);
    check(`EXT-EFFECTIVE-${triangle}`, "RAM-weapon-Power-class-triangle-and-isolated-attack-function",
      { attack: await half(actorBattle + 90) }, { attack: triangle === -1 ? 22 : triangle === 0 ? 24 : 26 });
  }
  const specialWeapons = {}, itemIdentities = [];
  for (const [name, iid, expectedName] of [["braveSword", 11, "Brave sword"], ["thunder", 56, "Thunder"], ["rapier", 9, "Rapier"]]) {
    const nameAddress = (await ref.call(0x080171bc, iid)).r0;
    const bytes = Buffer.from(await ref.read(nameAddress, 32));
    const end = bytes.findIndex((value) => value < 32);
    const observedName = bytes.subarray(0, end === -1 ? bytes.length : end).toString("ascii");
    assert.equal(observedName, expectedName, `Item ${iid} identity`);
    itemIdentities.push({ iid, name: observedName, method: "isolated-GetItemName", verified: true });
    specialWeapons[name] = {};
    for (const [stat, address] of [["might", 0x080172e0], ["hit", 0x080172f8], ["weight", 0x08017310], ["crit", 0x08017328], ["maxUses", 0x080172bc]]) {
      specialWeapons[name][stat] = (await ref.call(address, iid)).r0;
    }
  }
  const report = { capturedAt: new Date().toISOString(), reference: previous.reference, emulator: previous.emulator,
    sourceReference: previous.sourceReference, previousManifestSha256: hash(previousBytes), baselineHashes,
    scope: "Second action-flow/combat batch. RAM setups and isolated probes are not ordinary campaign play. Take is observed, not implemented. Give and other untested triggers remain unresolved.",
    log, logSha256: hash(await readFile(`${directory}/${log}`)), fixtures: { specialWeapons, itemIdentities }, checks, screenshots,
    manualVisualChecks: [1, 2, 3].map((uses) => ({
      id: `VIS-BRAVE-FORECAST-${uses}`, method: "manual-capture-inspection-not-automated-OCR", reviewedOn: "2026-11-01",
      capture: `extended-brave-forecast-${uses}`, weaponUses: uses, asGap: 4, displayedMultiplier: uses === 3 ? 4 : 2
    })) };
  await writeFile(`${directory}/extended-observations.json`, `${JSON.stringify(report, null, 2)}\n`);
  await writeFile("docs/reference/fe7-us-extended-observations.json", `${JSON.stringify(report, null, 2)}\n`);
  console.log(`${checks.length} extended reference checks passed`);
} finally { await ref.close(); }
