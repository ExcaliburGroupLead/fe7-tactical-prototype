import assert from "node:assert/strict";

// Research-only readers for the pinned source in docs/reference/fe7-give-contract.md.
// No source code, ROM data or raw memory is included in their returned projections.
export const GIVE_SOURCE = Object.freeze({
  commit: "5c8b3c5e254e00f0f3458b9772c27e1a5a326e3b",
  codeBlob: "3ea1de67022f380e37e78f1a588fd3cf1d47c8e3",
  unitBlob: "c5188e85f98e4b68c942ec41907662964a0d4e4d",
  bmBlob: "d7653a6ddd513832b938a1c7651c11fc2500ca0b"
});
export const GIVE_SPECS = Object.freeze([
  { id: "mounted-remaining", donorId: 3, receiverId: 2, passengerId: 1 },
  { id: "foot-donor", donorId: 1, receiverId: 2, passengerId: 4 },
  { id: "mounted-exhausted", donorId: 3, receiverId: 2, passengerId: 1 },
  { id: "mounted-ended-receiver", donorId: 3, receiverId: 2, passengerId: 1 }
].map(Object.freeze));
export const GIVE_UNIT_IDS = Object.freeze([1, 2, 3, 4]);
export const GIVE_MAX_STEP_FRAMES = 183;

const inRam = (address, size) => Number.isInteger(address) &&
  ((address >= 0x02000000 && address + size <= 0x02040000) ||
   (address >= 0x03000000 && address + size <= 0x03008000));
const inRom = (address, size) => Number.isInteger(address) && address >= 0x08000000 && address + size <= 0x09000000;

export async function makeGiveReader(read) {
  const bytes = async (address, size) => Buffer.from(await read(address, size));
  const word = async address => (await bytes(address, 4)).readUInt32LE();
  // Literal locations are in the two inspected Take/Give availability routines.
  const activeGlobal = await word(0x08021938), bm = await word(0x0802193c);
  assert.equal(activeGlobal, await word(0x080218d0));
  assert.equal(bm, await word(0x080218d4));
  assert(inRam(activeGlobal, 4) && inRam(bm, 0x40));
  assert.equal(bm + 0x14, 0x0202bbcc);
  const addresses = new Map();
  for (const id of GIVE_UNIT_IDS) {
    const address = await word(0x08b92eb0 + id * 4);
    assert.equal(address, 0x0202bd50 + (id - 1) * 0x48);
    assert(inRam(address, 0x48)); addresses.set(id, address);
  }
  const addressOf = id => { assert(addresses.has(id)); return addresses.get(id); };
  const unit = async id => {
    const b = await bytes(addressOf(id), 0x48);
    assert.equal(b[0x0b], id);
    const character = b.readUInt32LE(0), klass = b.readUInt32LE(4);
    assert(inRom(character, 0x2c) && inRom(klass, 0x2c));
    const p = await bytes(character, 0x2c), j = await bytes(klass, 0x2c);
    const attributes = p.readUInt32LE(0x28) | j.readUInt32LE(0x28), flags = b.readUInt32LE(0x0c);
    const con = p.readInt8(0x13) + j.readInt8(0x11) + b.readInt8(0x1a);
    // GetUnitAid 08018450, not an isolated ROM call or gameplay policy.
    const aid = attributes & 1 ? (attributes & 0x4000 ? 20 : 25) - con : con - 1;
    return { id, characterId: p[4], classId: j[4], faction: id & 0xc0,
      x: b[0x10], y: b[0x11], hp: b[0x13], maxHp: b[0x12],
      power: b[0x14], skill: b[0x15], speed: b[0x16], defense: b[0x17], resistance: b[0x18], luck: b[0x19],
      con, mov: j.readInt8(0x12) + b.readInt8(0x1d), aid,
      ended: !!(flags & 2), carrying: !!(flags & 16), carried: !!(flags & 32), hidden: !!(flags & 1), canto: !!(flags & 64),
      cantoCapable: !!(attributes & 2), supply: !!(attributes & 0x200), rescue: b[0x1b],
      status: b[0x30] & 15, statusTurns: b[0x30] >>> 4,
      inventory: Array.from({ length: 5 }, (_, index) => ({ itemId: b[0x1e + 2 * index], uses: b[0x1f + 2 * index] })) };
  };
  const context = async () => {
    const a = await bytes(0x0203a868, 6), pointer = await word(activeGlobal);
    assert(pointer === 0 || inRam(pointer, 0x48));
    return { activeUnitId: pointer ? (await bytes(pointer + 0x0b, 1))[0] : 0,
      actorId: a[0], targetId: a[1], movementSpent: a[4], actionCode: a[5],
      partialActions: (await bytes(bm + 0x3d, 1))[0], phase: (await bytes(0x0202bc07, 1))[0] };
  };
  const snapshot = async () => {
    const units = []; for (const id of GIVE_UNIT_IDS) units.push(await unit(id));
    return { units, context: await context() };
  };
  return { addressOf, unit, context, snapshot };
}

export function giveIdentityObserved(trace, spec) {
  return trace.steps.some(step => step.events.some(event => event.actionCode === 10 &&
    event.actorId === spec.donorId && event.activeUnitId === spec.donorId && event.targetId === spec.receiverId && event.phase === 0));
}

export function giveTransferObserved(snapshot, spec) {
  const donor = snapshot.units.find(u => u.id === spec.donorId), receiver = snapshot.units.find(u => u.id === spec.receiverId),
    passenger = snapshot.units.find(u => u.id === spec.passengerId);
  return Boolean(donor && receiver && passenger && !donor.carrying && donor.rescue === 0 && !donor.carried &&
    receiver.carrying && !receiver.carried && receiver.rescue === passenger.id && passenger.carried &&
    !passenger.carrying && passenger.rescue === receiver.id);
}

export const giveInput = key => ({ key, holdFrames: key === "NONE" ? 0 : 3, settleFrames: key === "A" ? 180 : key === "B" ? 100 : key === "NONE" ? 30 : 40 });

// Sample every frame, including each held-key frame. Compress only identical
// consecutive metadata; preserve offsets, the initial sample and final sample.
export async function recordGiveStep(ref, reader, input) {
  const masks = { NONE: 0, A: 1, B: 2, RIGHT: 16, LEFT: 32, UP: 64, DOWN: 128 };
  assert(Object.hasOwn(masks, input.key));
  assert(Number.isInteger(input.holdFrames) && input.holdFrames >= 0 && input.holdFrames <= 3);
  assert(Number.isInteger(input.settleFrames) && input.settleFrames >= 0);
  const total = input.holdFrames + input.settleFrames;
  assert(total > 0 && total <= GIVE_MAX_STEP_FRAMES);
  let previous = await reader.context();
  const events = [{ frame: 0, ...previous }];
  for (let frame = 1; frame <= total; frame++) {
    await ref.frames(1, frame <= input.holdFrames ? masks[input.key] : 0);
    const current = await reader.context();
    if (JSON.stringify(current) !== JSON.stringify(previous) || frame === total) {
      assert(events.length < 24, "Give action metadata changed beyond its bounded trace");
      events.push({ frame, ...current }); previous = current;
    }
  }
  return { ...input, events, after: await reader.snapshot() };
}

/** Bounded derived fact only. Never return table bytes, offsets or addresses.
 * The pinned session has already verified the authorized ROM hash. */
export async function readCantoGeometry(read) {
  const literal = Buffer.from(await read(0x080186ec, 4));
  assert(literal.length === 4 && literal.readUInt32LE() === 0x081c3b6c, 'Unexpected pinned Canto geometry layout');
  const table = Buffer.from(await read(0x081c3b6c, 8));
  assert(table.length === 8, 'Incomplete pinned Canto geometry');
  const pairs = Array.from({length: 4}, (_, i) => `${table.readInt8(i * 2)},${table.readInt8(i * 2 + 1)}`).sort();
  const expected = ['1,0', '-1,0', '0,1', '0,-1'].sort();
  return {orthogonalNeighborSet: pairs.every((pair, i) => pair === expected[i])};
}
