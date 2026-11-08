import test from 'node:test';
import assert from 'node:assert/strict';
import { validateFact, validateFactStream } from './condition-schedule-report.mjs';
import {
  CONDITION_KERNEL_LIMITS, ConditionScheduleKernel, FakeConditionCore,
  runFakeConditionWitness,
} from './condition-schedule-kernel.mjs';

// All addresses/opcodes below belong only to this fabricated test CPU. They do
// not claim to identify any FE7 machine instruction or approved real anchor.
const flags = (patch = {}) => ({ T: true, N: false, Z: false, C: false, V: false, ...patch });
const state = (patch = {}) => ({ mode: 'thumb', cpsr: flags(), pc: 0x102,
  opcode: 0x46c0, sp: 0x2000, lr: 0x801, bank: 'user', context: 'system',
  frame: 0, cycles: 0, time: 0, halted: false, dma: false, earlyExit: false, ...patch });
const anchor = (id, hook = 'proc-repeat', edge = 'observe', patch = {}) => ({
  id, hook, edge, mode: 'thumb', address: 0x100 + (id - 1) * 0x10,
  opcode: 0x46c0, predicate: 'always', requiresTaken: false, ...patch,
});
const at = (a, patch = {}) => state({ mode: a.mode, cpsr: flags({ T: a.mode === 'thumb' }),
  pc: a.address + (a.mode === 'thumb' ? 2 : 4), opcode: a.opcode, ...patch });
const ref = (slot, identity = slot + 1) => ({ address: 0x1000 + slot * 0x6c, identity });
const root = { kind: 'root-tree', tree: 0 };
const census = (...refs) => refs.map(r => ({ ref: r, parent: root }));
const instruction = (after, extra = {}) => ({ type: 'instruction', after, ...extra });
const event = (after = {}, extra = {}) => ({ type: 'event', after, ...extra });
const run = (initial, operations, anchors = [], options = {}) => {
  const result = runFakeConditionWitness({ core: new FakeConditionCore({ state: initial, operations }), anchors, ...options });
  result.facts.forEach(validateFact);
  return result;
};
const assertError = (result, error) => { assert.equal(result.status, 'partial'); assert.equal(result.error, error); };
const finished = (result) => { assert.equal(result.error, null); assert.equal(result.status, 'finished'); };

function sequence(specs, final = state({ pc: 0x802 }), options = {}) {
  const anchors = [...new Map(specs.map(s => [s.a.id, s.a])).values()];
  const states = specs.map(s => at(s.a, s.state));
  const operations = specs.map((s, i) => instruction(states[i + 1] ?? final, {
    effects: s.effects ?? [], process: s.process ?? null, ...(s.receipt ?? {}),
  }));
  return run(states[0], operations, anchors, options);
}

test('pinned model budgets cannot be raised and defaults stay distinct', () => {
  assert.deepEqual(CONDITION_KERNEL_LIMITS, { events: 10_000_000, instructions: 500_000_000,
    frames: 10_000, facts: 256, depth: 8, invocations: 256, lifetimes: 64, relevant: 16 });
  for (const [key, value] of Object.entries(CONDITION_KERNEL_LIMITS)) {
    assertError(run(state(), [], [], { limits: { [key]: value + 1 } }), 'schema-invalid');
  }
});

test('empty synthetic tape is finished without claiming any observed runtime fact', () => {
  const result = run(state(), []); finished(result); assert.deepEqual(result.facts, []);
});

test('address is unsigned PC minus ONE width, not in-instruction minus two', () => {
  const a = anchor(1, 'refresh', 'enter'); const b = anchor(2, 'refresh', 'return');
  const result = sequence([{ a }, { a: b }], undefined, { expectedAnchors: [1, 2] });
  finished(result);
  assert.deepEqual(result.facts.map(f => [f.hook, f.edge, f.invocation]), [['refresh', 'enter', 1], ['refresh', 'return', 1]]);
  assertError(run(state({ pc: 0x104 }), [instruction(state())], [a], { expectedAnchors: [1] }), 'source-anchor');
  const arm = anchor(3, 'refresh', 'observe', { mode: 'arm', address: 0xfffffffc, opcode: 0xe1a00000 });
  finished(run(at(arm, { pc: 0 }), [instruction(at(arm, { pc: 0 }))], [arm], { expectedAnchors: [3] }));
});

test('mode/CPSR.T disagreement, mode mismatch and exact opcode mismatch fail closed', () => {
  assert.throws(() => new FakeConditionCore({ state: state({ cpsr: flags({ T: false }) }), operations: [] }), /source-anchor/);
  const a = anchor(1);
  assertError(run(state({ mode: 'arm', cpsr: flags({ T: false }), pc: 0x104, opcode: 0xe1a00000 }), [instruction({})], [a]), 'source-anchor');
  assertError(run(state({ opcode: 0x46c1 }), [instruction({})], [a]), 'source-anchor');
});

test('ARM condition checks cover every condition over all sixteen flag combinations', () => {
  for (let bits = 0; bits < 16; bits += 1) {
    const [N, Z, C, V] = [8, 4, 2, 1].map(bit => Boolean(bits & bit));
    const outcomes = [Z, !Z, C, !C, N, !N, V, !V, C && !Z, !C || Z,
      N === V, N !== V, !Z && N === V, Z || N !== V, true, false];
    for (let cond = 0; cond < 16; cond += 1) {
      const a = anchor(1, 'refresh', 'observe', { mode: 'arm', opcode: ((cond << 28) | 0x1a00000) >>> 0 });
      const result = run(at(a, { cpsr: flags({ T: false, N, Z, C, V }) }), [instruction({})], [a]);
      if (outcomes[cond]) finished(result); else assertError(result, 'anchor-condition');
    }
  }
});

test('Thumb taken-edge and explicit symbolic predicates are checked, not guessed', () => {
  const a = anchor(1, 'refresh', 'observe', { opcode: 0xd000, requiresTaken: true });
  assertError(run(at(a), [instruction({})], [a]), 'anchor-condition');
  finished(run(at(a, { cpsr: flags({ Z: true }) }), [instruction({})], [a]));
  const b = anchor(1, 'refresh', 'observe', { predicate: 'ge' });
  assertError(run(at(b, { cpsr: flags({ N: true, V: false }) }), [instruction({})], [b]), 'anchor-condition');
  finished(run(at(b, { cpsr: flags({ N: true, V: true }) }), [instruction({})], [b]));
  assertError(run(at(b), [], [{ ...b, predicate: 'anything' }]), 'source-anchor');
});

test('pending events redirect before capture and repeated event services precede execution', () => {
  const stale = anchor(1, 'refresh', 'enter'); const a = anchor(2, 'phase-dispatch', 'enter'); const b = anchor(3, 'phase-dispatch', 'return');
  const result = run(at(stale), [event({ cycles: 1 }), event(at(a, { cycles: 1 })), instruction(at(b, { cycles: 1 })), instruction(state({ pc: 0x802, cycles: 1 }))],
    [stale, a, b], { expectedAnchors: [2, 3] });
  finished(result); assert.equal(result.counters.events, 2);
  assert.deepEqual(result.facts.map(f => f.hook), ['phase-dispatch', 'phase-dispatch']);
});

test('candidate invalidated after capture is discarded, even if its condition would fail', () => {
  const stale = anchor(1, 'refresh', 'enter', { opcode: 0xd000, requiresTaken: true });
  const a = anchor(2, 'phase-dispatch', 'enter'); const b = anchor(3, 'phase-dispatch', 'return');
  const result = run(at(stale), [{ type: 'interpose' }, event(at(a)), instruction(at(b)), instruction(state({ pc: 0x802 }))],
    [stale, a, b], { expectedAnchors: [2, 3] });
  finished(result); assert.equal(result.counters.instructions, 2); assert.equal(result.facts.length, 2);
});

test('candidate emits only after exactly one execution, never on zero or double execution', () => {
  const a = anchor(1, 'refresh', 'enter');
  for (const executions of [0, 2, -1, NaN]) {
    const result = run(at(a), [instruction({}, { executions })], [a]);
    assertError(result, 'step-uncertain'); assert.deepEqual(result.facts, []);
  }
  assertError(run(at(a), [{ type: 'interpose' }], [a]), 'step-uncertain');
});

test('omitted and reordered symbolic witnesses cannot satisfy an expected tape', () => {
  const a = anchor(1); const b = anchor(2);
  assertError(run(at(a), [instruction({})], [a, b], { expectedAnchors: [1, 2] }), 'source-anchor');
  assertError(run(at(b), [instruction(at(a)), instruction({})], [a, b], { expectedAnchors: [1, 2] }), 'source-anchor');
});

test('each returning event checks frame stop before another pending event', () => {
  const core = new FakeConditionCore({ state: state(), operations: [event({ frame: 1 }), event({ frame: 2 }), instruction({})] });
  const kernel = new ConditionScheduleKernel({ core, anchors: [] });
  let result = kernel.runFrame(); assert.equal(result.counters.events, 1); assert.equal(result.counters.instructions, 0);
  assert.equal(result.counters.frames, 1);
  result = kernel.runFrame(); assert.equal(result.counters.events, 2); assert.equal(result.counters.instructions, 0);
  assert.equal(result.counters.frames, 2);
  kernel.runFrame(); finished(kernel.finish());
});

test('each event checks cycle watchdog and early-exit before another service', () => {
  for (const first of [{ cycles: 10 }, { earlyExit: true }]) {
    const core = new FakeConditionCore({ state: state(), operations: [event(first), event({ cycles: 11, earlyExit: false })] });
    const kernel = new ConditionScheduleKernel({ core, anchors: [], cycleWatchdog: 10 });
    const result = kernel.runFrame(); assert.equal(result.counters.events, 1); assert.equal(result.counters.instructions, 0);
  }
});

test('grouped fake keys press once, hold across three frames, release once; zero frames still release', () => {
  const core = new FakeConditionCore({ state: state(), operations: [event({ frame: 1 }), event({ frame: 2 }), event({ frame: 3 })] });
  const kernel = new ConditionScheduleKernel({ core, anchors: [] });
  kernel.runCommands([{ keys: ['A', 'RIGHT'], frames: 3 }, { keys: ['START'], frames: 0 }]);
  finished(kernel.finish());
  assert.deepEqual(core.keyHistory(), [{ frame: 0, keys: ['A', 'RIGHT'] }, { frame: 3, keys: [] },
    { frame: 3, keys: ['START'] }, { frame: 3, keys: [] }]);
  assert.equal(kernel.result().counters.frames, 3);
});

test('grouped fake command refuses missing frame endpoint, releases after failure and has exact keys', () => {
  const core = new FakeConditionCore({ state: state(), operations: [event({ cycles: 10 }), event({ frame: 1 })] });
  const kernel = new ConditionScheduleKernel({ core, anchors: [], cycleWatchdog: 10 });
  assertError(kernel.runCommands([{ keys: ['A'], frames: 1 }]), 'step-uncertain');
  assert.deepEqual(core.keyHistory(), [{ frame: 0, keys: ['A'] }, { frame: 0, keys: [] }]);
  for (const command of [{ keys: ['UNKNOWN'], frames: 0 }, { keys: ['A', 'A'], frames: 0 }, { keys: ['A'], frames: 0, extra: true }]) {
    const k = new ConditionScheduleKernel({ core: new FakeConditionCore({ state: state(), operations: [] }), anchors: [] });
    assertError(k.runCommands([command]), 'schema-invalid');
  }
});

test('HALT and DMA may be serviced, but instruction progress is never forced', () => {
  for (const key of ['halted', 'dma']) {
    finished(run(state(), [event({ [key]: true }), event({ [key]: false }), instruction({})]));
    const result = run(state(), [event({ [key]: true }), instruction({})]);
    assertError(result, 'step-uncertain'); assert.equal(result.counters.instructions, 0);
    const core = new FakeConditionCore({ state: state(), operations: [event({ [key]: true, frame: 1 }), instruction({})] });
    const kernel = new ConditionScheduleKernel({ core, anchors: [] });
    assert.equal(kernel.runFrame().counters.instructions, 0);
  }
});

test('independent event, instruction, frame and deadline exhaustion fail without borrowing budgets', () => {
  const events = run(state(), [event(), event(), event()], [], { limits: { events: 2 } });
  assertError(events, 'event-budget'); assert.equal(events.counters.events, 2); assert.equal(events.counters.instructions, 0);
  const instructions = run(state(), [instruction({}), instruction({}), instruction({})], [], { limits: { instructions: 2 } });
  assertError(instructions, 'instruction-budget'); assert.equal(instructions.counters.instructions, 2); assert.equal(instructions.counters.events, 0);
  assertError(run(state(), [event({ frame: 2 })], [], { limits: { frames: 1 } }), 'frame-budget');
  assertError(run(state(), [event({ frame: 10001 })]), 'frame-budget');
  assertError(run(state(), [event({ time: 5 })], [], { deadline: 5 }), 'deadline');
  assertError(run(state(), [event({}, { returns: false })]), 'deadline');
  assertError(run(state(), [event({ frame: 2 })]), 'step-uncertain');
});

test('nested invocations return in order with original SP, bank, privilege and return mode', () => {
  const a = anchor(1, 'poison-build', 'enter'); const b = anchor(2, 'next-rn', 'enter');
  const c = anchor(3, 'next-rn', 'return'); const d = anchor(4, 'poison-build', 'return', { address: 0x900 });
  const emptyBuild = [{ kind: 'queue-built', owner: 'poison', entries: [] }];
  const result = sequence([{ a, effects: emptyBuild }, { a: b, state: { sp: 0x1ff0, lr: 0x901 } },
    { a: c, state: { sp: 0x1ff0 } }, { a: d, state: { sp: 0x1ff0 } }]);
  finished(result); assert.deepEqual(result.facts.filter(f => f.kind === 'invoke').map(f => f.invocation), [1, 2, 2, 1]);
  for (const patch of [{ sp: 0x1ffc }, { context: 'user' }, { mode: 'arm', cpsr: flags({ T: false }), pc: 0x804, opcode: 0xe1a00000 },
    { context: 'irq', bank: 'irq' }]) {
    assertError(sequence([{ a, effects: emptyBuild }, { a: anchor(2, 'poison-build', 'return') }], state({ pc: 0x802, ...patch })), 'invocation-mismatch');
  }
});

test('ARM/Thumb interworking matches return mode from the original link', () => {
  const a = anchor(1, 'refresh', 'enter'); const b = anchor(2, 'refresh', 'return');
  const final = state({ mode: 'arm', cpsr: flags({ T: false }), pc: 0x804, opcode: 0xe1a00000 });
  finished(sequence([{ a, state: { lr: 0x800 } }, { a: b }], final));
});

test('address equality alone, omitted returns, out-of-order returns and ambiguous matching fail', () => {
  const a = anchor(1, 'refresh', 'enter'); const b = anchor(2, 'phase-dispatch', 'enter');
  assertError(sequence([{ a }]), 'invocation-mismatch');
  assertError(sequence([{ a }, { a: b }, { a: anchor(3, 'refresh', 'return') }]), 'invocation-mismatch');
  const same = anchor(2, 'refresh', 'enter'); const ret = anchor(3, 'refresh', 'return');
  assertError(sequence([{ a }, { a: same }, { a: ret }]), 'invocation-mismatch');
});

test('tail transfer is explicit, keeps identity, and is not a fabricated call/return', () => {
  const a = anchor(1, 'refresh', 'enter');
  const b = anchor(2, 'refresh', 'tail-transfer', { targetHook: 'phase-dispatch', targetAddress: 0x120, targetMode: 'thumb' });
  const c = anchor(3, 'phase-dispatch', 'return');
  const result = sequence([{ a }, { a: b }, { a: c }]); finished(result);
  assert.deepEqual(result.facts.map(f => f.edge), ['enter', 'tail-transfer', 'return']);
  assert.equal(result.facts[1].targetHook, 'phase-dispatch'); assert.equal(result.counters.invocations, 1);
  assertError(sequence([{ a }, { a: { ...b, targetAddress: 0x400 } }, { a: c }]), 'invocation-mismatch');
});

test('executing a reviewed tail target entry does not fabricate another invocation', () => {
  const a = anchor(1, 'refresh', 'enter');
  const b = anchor(2, 'refresh', 'tail-transfer', { targetHook: 'phase-dispatch', targetAddress: 0x120, targetMode: 'thumb' });
  const c = anchor(3, 'phase-dispatch', 'enter'); const d = anchor(4, 'phase-dispatch', 'return');
  const result = sequence([{ a }, { a: b }, { a: c }, { a: d }], undefined, { expectedAnchors: [1, 2, 3, 4] });
  finished(result);
  assert.deepEqual(result.facts.map(f => [f.edge, f.invocation]), [['enter', 1], ['tail-transfer', 1], ['return', 1]]);
  assert.equal(result.counters.instructions, 4); assert.equal(result.counters.invocations, 1);
});

test('abnormal exit remains abnormal and does not pretend successful callback completion', () => {
  const result = sequence([{ a: anchor(1, 'refresh', 'enter') }, { a: anchor(2, 'refresh', 'abnormal-exit') }]);
  finished(result); assert.deepEqual(result.facts.map(f => f.edge), ['enter', 'abnormal-exit']);
});

function irqFixture(returnPatch = {}, missingHandlerReturn = false) {
  const a = anchor(1, 'refresh', 'enter'); const b = anchor(2, 'refresh', 'return');
  const c = anchor(3, 'proc-call', 'enter'); const d = anchor(4, 'proc-call', 'return');
  const interrupted = at(b);
  const handler = at(c, { bank: 'irq', context: 'irq', sp: 0x4000, lr: 0x501 });
  const handlerReturn = at(d, { bank: 'irq', context: 'irq', sp: 0x4000 });
  const continuation = state({ pc: 0x502, bank: 'irq', context: 'irq', sp: 0x4000 });
  const operations = [instruction(interrupted), event(handler, { irq: 'enter' }), instruction(handlerReturn)];
  if (!missingHandlerReturn) operations.push(instruction(continuation));
  operations.push(event({ ...interrupted, ...returnPatch }, { irq: 'return' }), instruction(state({ pc: 0x802 })));
  return run(at(a), operations, [a, b, c, d]);
}
test('IRQ suspends outer invocation and resumes it only in matching bank/context/SP/mode/PC', () => {
  const result = irqFixture(); finished(result); assert.deepEqual(result.facts.map(f => f.invocation), [1, 2, 2, 1]);
  for (const patch of [{ sp: 0x2004 }, { context: 'user' }, { pc: 0x122 },
    { mode: 'arm', cpsr: flags({ T: false }), pc: 0x114, opcode: 0xe1a00000 }]) {
    assertError(irqFixture(patch), 'invocation-mismatch');
  }
  assertError(irqFixture({}, true), 'invocation-mismatch');
});

test('unmarked exception context changes and returning a suspended callback inside IRQ fail', () => {
  assertError(run(state(), [event({ bank: 'irq', context: 'irq' })]), 'invocation-mismatch');
  const a = anchor(1, 'refresh', 'enter'); const b = anchor(2, 'refresh', 'return');
  assertError(run(at(a), [instruction(at(b)), event(at(b, { bank: 'irq', context: 'irq' }), { irq: 'enter' }),
    instruction(state({ pc: 0x802 }))], [a, b]), 'invocation-mismatch');
});

test('actual fake exception-return instruction restores the suspended boundary; unmarked context changes fail', () => {
  const a = anchor(1, 'refresh', 'enter'); const b = anchor(2, 'refresh', 'return');
  const interrupted = at(b);
  const irq = state({ pc: 0x302, bank: 'irq', context: 'irq', sp: 0x4000 });
  const result = run(at(a), [instruction(interrupted), event(irq, { irq: 'enter' }),
    instruction(interrupted, { irq: 'return' }), instruction(state({ pc: 0x802 }))], [a, b]);
  finished(result); assert.deepEqual(result.facts.map(f => f.edge), ['enter', 'return']);
  assertError(run(state(), [instruction({ bank: 'irq', context: 'irq' })]), 'invocation-mismatch');
  assertError(run(state(), [instruction({ frame: 1 })]), 'step-uncertain');
});

test('depth eight and independently lowered invocation identity limits fail explicitly', () => {
  const a = anchor(1, 'refresh', 'enter');
  assertError(sequence(Array.from({ length: 9 }, () => ({ a }))), 'invocation-budget');
  const b = anchor(2, 'refresh', 'return');
  const specs = Array.from({ length: 3 }, () => [{ a, state: { lr: 0x101 } }, { a: b }]).flat();
  assertError(sequence(specs, at(a), { limits: { invocations: 2 } }), 'invocation-budget');
});

test('constructor linkage precedes immediate callback, before any spawn return', () => {
  const parent = ref(0); const child = ref(1);
  const create = anchor(1, 'spawn-linked'); const entry = anchor(2, 'poison-init', 'enter'); const ret = anchor(3, 'poison-init', 'return');
  const result = sequence([{ a: create, effects: [{ kind: 'create', ref: child, parent: { kind: 'process', ref: parent } }] },
    { a: entry, process: child }, { a: ret, process: child }], undefined, { census: census(parent) });
  finished(result);
  assert.deepEqual(result.facts.map(f => f.kind), ['process-origin', 'process-origin', 'invoke', 'invoke']);
  assert.deepEqual(result.facts[1].parent, { kind: 'process', token: 1 });
  assert.equal(result.facts[1].origin, 'witnessed');
  const bad = sequence([{ a: anchor(1, 'spawn'), effects: [{ kind: 'create', ref: child, parent: root }] }]);
  assertError(bad, 'source-anchor');
});

test('late relevance preserves witnessed birth order and deterministic tokens, not recognition order', () => {
  const a = anchor(1, 'spawn-linked'); const b = anchor(2, 'poison-init');
  const first = ref(3, 1); const second = ref(0, 2);
  const result = run(at(a), [instruction(at(a), { effects: [{ kind: 'create', ref: first, parent: root }] }),
    event({ frame: 1 }), instruction(at(b, { frame: 1 }), { effects: [{ kind: 'create', ref: second, parent: root }] }),
    instruction(at(b, { frame: 1 }), { effects: [{ kind: 'classify', ref: second, classification: 'poison' }] }),
    instruction({}, { effects: [{ kind: 'classify', ref: first, classification: 'poison' }] })], [a, b]);
  finished(result);
  assert.deepEqual(result.facts.map(f => [f.sequence, f.frame, f.token, f.origin]), [[1, 0, 1, 'witnessed'], [2, 1, 2, 'witnessed']]);
});

test('initial census is positively observed, slot ordered, and distinct from unresolved late discovery', () => {
  const a = anchor(1, 'poison-init');
  const known = sequence([{ a, effects: [{ kind: 'classify', ref: ref(4), classification: 'poison' }] }], undefined,
    { census: census(ref(4), ref(1)) });
  finished(known); assert.equal(known.facts[0].token, 2); assert.equal(known.facts[0].origin, 'initial-census');
  const late = sequence([{ a, effects: [{ kind: 'classify', ref: ref(4), classification: 'poison' }] }]);
  assertError(late, 'origin-unresolved'); assert.equal(late.facts[0].origin, 'unresolved');
  assert.deepEqual(late.facts[0].parent, { kind: 'unresolved' });
});

test('false/cyclic ancestry, tree confusion and unaligned/out-of-pool locations fail', () => {
  const a = ref(0); const b = ref(1);
  assertError(run(state(), [], [], { census: [{ ref: a, parent: { kind: 'process', ref: b } },
    { ref: b, parent: { kind: 'process', ref: a } }] }), 'origin-unresolved');
  assertError(run(state(), [], [], { census: [{ ref: a, parent: { kind: 'process', ref: b } }] }), 'origin-unresolved');
  assertError(run(state(), [], [], { census: [{ ref: a, parent: { kind: 'root-tree', tree: 8 } }] }), 'origin-unresolved');
  for (const address of [0x1001, 0xfff, 0x1000 + 64 * 0x6c]) {
    assertError(run(state(), [], [], { census: census({ address, identity: 1 }) }), 'invalid-read');
  }
});

test('simultaneous census with parent in a later pool slot exports ancestry in deterministic parent-first order', () => {
  const child = ref(0); const parent = ref(5); const a = anchor(1, 'poison-init');
  const result = sequence([{ a, effects: [{ kind: 'classify', ref: child, classification: 'poison' }] }], undefined,
    { census: [{ ref: child, parent: { kind: 'process', ref: parent } }, { ref: parent, parent: root }] });
  finished(result);
  assert.deepEqual(result.facts.map(f => [f.token, f.parent]), [[1, root], [2, { kind: 'process', token: 1 }]]);
});

test('slot reuse requires observed teardown and gets a fresh lifetime, never recycled tokens', () => {
  const old = ref(0, 1); const next = ref(0, 2);
  const a = anchor(1, 'teardown'); const b = anchor(2, 'spawn-linked'); const c = anchor(3, 'poison-init');
  const result = sequence([{ a, effects: [{ kind: 'process-change', ref: old, change: 'ended' }] },
    { a: b, effects: [{ kind: 'create', ref: next, parent: root }] },
    { a: c, effects: [{ kind: 'classify', ref: next, classification: 'poison' }] }], undefined, { census: census(old) });
  finished(result); assert.deepEqual(result.facts.filter(f => f.kind === 'process-origin').map(f => f.token), [1, 2]);
  assertError(sequence([{ a: b, effects: [{ kind: 'create', ref: next, parent: root }] }], undefined, { census: census(old) }), 'origin-unresolved');
  assertError(sequence([{ a: c, effects: [{ kind: 'classify', ref: next, classification: 'poison' }] }], undefined, { census: census(old) }), 'origin-unresolved');
});

test('teardown cannot relabel an open invocation as normal completion', () => {
  const r = ref(0); const entry = anchor(1, 'proc-repeat', 'enter'); const end = anchor(2, 'teardown');
  assertError(sequence([{ a: entry, process: r }, { a: end, effects: [{ kind: 'process-change', ref: r, change: 'ended' }] }],
    undefined, { census: census(r) }), 'invocation-mismatch');
  const abnormal = anchor(3, 'proc-repeat', 'abnormal-exit');
  finished(sequence([{ a: entry, process: r }, { a: abnormal, process: r },
    { a: end, effects: [{ kind: 'process-change', ref: r, change: 'ended' }] }], undefined, { census: census(r) }));
});

test('retained lifetime cap64 and relevant instance cap16 are independent', () => {
  const refs = Array.from({ length: 64 }, (_, i) => ref(i));
  const a = anchor(1, 'teardown'); const b = anchor(2, 'spawn-linked');
  assertError(sequence([{ a, effects: [{ kind: 'process-change', ref: refs[0], change: 'ended' }] },
    { a: b, effects: [{ kind: 'create', ref: ref(0, 65), parent: root }] }], undefined, { census: census(...refs) }), 'process-budget');
  const c = anchor(3, 'poison-init');
  const result = sequence(refs.slice(0, 17).map(r => ({ a: c, effects: [{ kind: 'classify', ref: r, classification: 'poison' }] })),
    undefined, { census: census(...refs) });
  assertError(result, 'process-budget'); assert.equal(result.counters.relevant, 16); assert.equal(result.counters.lifetimes, 64);
});

test('lock and sleep deltas must be continuous; resume needs an executed active callback with cleared blockers', () => {
  const r = ref(0); const a = anchor(1, 'proc-repeat', 'enter'); const b = anchor(2, 'proc-repeat', 'return');
  const lock = (before, after) => ({ kind: 'process-change', ref: r, change: 'lock', before, after });
  const sleep = (before, after) => ({ kind: 'process-change', ref: r, change: 'sleep', before, after });
  const resume = { kind: 'process-change', ref: r, change: 'resumed', hook: 'proc-repeat' };
  const options = { census: census(r) };
  finished(sequence([{ a, process: r, effects: [lock(1, 0), sleep(1, 0), resume] }, { a: b, process: r }], undefined, options));
  for (const effects of [[lock(1, 0), lock(1, 0)], [sleep(1, 0), sleep(2, 0)], [resume], [lock(1, 1), resume],
    [lock(1, 0), sleep(0, 1), resume]]) {
    assertError(sequence([{ a, process: r, effects }, { a: b, process: r }], undefined, options), 'unknown-blocker');
  }
  assertError(sequence([{ a: { ...a, edge: 'observe' }, effects: [lock(1, 0), resume] }], undefined, options), 'unknown-blocker');
});

test('repeated no-change callbacks are lossless and the 257th fact fails rather than coalescing', () => {
  const a = anchor(1, 'proc-repeat', 'enter'); const b = anchor(2, 'proc-repeat', 'return');
  const specs = Array.from({ length: 128 }, () => [{ a, state: { lr: 0x101 } }, { a: b }]).flat();
  const exact = sequence(specs, at(a)); finished(exact); assert.equal(exact.facts.length, 256);
  assert.deepEqual(exact.facts.map(f => f.sequence), Array.from({ length: 256 }, (_, i) => i + 1));
  assert.equal(new Set(exact.facts.map(f => f.invocation)).size, 128);
  const overflow = sequence([...specs, { a }]); assertError(overflow, 'fact-budget');
  assert.equal(overflow.facts.length, 256); assert.equal(overflow.counters.invocations, 128);
});

test('one physical queue invalidates every prior owner even if old bytes/generation remain', () => {
  const r = ref(0); const build = anchor(1, 'poison-build'); const other = anchor(2, 'terrain-build'); const cursor = anchor(3, 'poison-commit');
  const result = sequence([
    { a: build, effects: [{ kind: 'classify', ref: r, classification: 'poison' },
      { kind: 'queue-built', owner: 'poison', entries: [{ slot: 1, kind: 'poison', amount: 3 }] }] },
    { a: other, effects: [{ kind: 'queue-built', owner: 'terrain', entries: [] }] },
    { a: cursor, effects: [{ kind: 'queue-cursor', owner: 'poison', generation: 1, ref: r, index: 0 }] },
  ], undefined, { census: census(r) });
  assertError(result, 'queue-mismatch');
  assert.equal(result.facts.filter(f => f.kind === 'queue-cursor').length, 0);
});

test('builder entry invalidates the physical queue BEFORE queue-built output exists', () => {
  const r = ref(0); const a = anchor(1, 'poison-build'); const b = anchor(2, 'terrain-build', 'enter');
  const c = anchor(3, 'poison-commit');
  const result = sequence([{ a, effects: [{ kind: 'classify', ref: r, classification: 'poison' },
    { kind: 'queue-built', owner: 'poison', entries: [{ slot: 1, kind: 'poison', amount: 1 }] }] },
  { a: b }, { a: c, effects: [{ kind: 'queue-cursor', owner: 'poison', generation: 1, ref: r, index: 0 }] }],
  undefined, { census: census(r) });
  assertError(result, 'queue-mismatch');
  assert.equal(result.facts.filter(f => f.kind === 'queue-built').length, 1);
  assert.equal(result.facts.filter(f => f.kind === 'queue-cursor').length, 0);
});

test('private reset advances generation once without extending the public fact union; unfinished builds fail', () => {
  const a = anchor(1, 'terrain-build');
  const reset = { kind: 'queue-reset', owner: 'terrain' };
  const build = { kind: 'queue-built', owner: 'terrain', entries: [] };
  const result = sequence([{ a, effects: [reset] }, { a, effects: [build] }]);
  finished(result); assert.deepEqual(result.facts.map(f => [f.kind, f.generation]), [['queue-built', 1]]);
  assertError(sequence([{ a, effects: [reset] }]), 'queue-mismatch');
  const entry = anchor(1, 'terrain-build', 'enter'); const ret = anchor(2, 'terrain-build', 'return');
  assertError(sequence([{ a: entry }, { a: ret }]), 'queue-mismatch');
  const successful = sequence([{ a: entry, effects: [build] }, { a: ret }]); finished(successful);
  assert.deepEqual(successful.facts.filter(f => f.kind === 'queue-built').map(f => f.generation), [1]);
});

test('same-owner reset invalidates old cursor before replacement output is known', () => {
  const r = ref(0); const a = anchor(1, 'poison-build'); const b = anchor(2, 'poison-commit');
  const result = sequence([{ a, effects: [{ kind: 'classify', ref: r, classification: 'poison' },
    { kind: 'queue-built', owner: 'poison', entries: [{ slot: 1, kind: 'poison', amount: 1 }] }] },
  { a, effects: [{ kind: 'queue-reset', owner: 'poison' }] },
  { a: b, effects: [{ kind: 'queue-cursor', owner: 'poison', generation: 1, ref: r, index: 0 }] }],
  undefined, { census: census(r) });
  assertError(result, 'queue-mismatch');
});

test('generation resets are witnessed, owner-local, bounded1..8 and cursor never exceeds count', () => {
  const r = ref(0); const a = anchor(1, 'poison-build'); const c = anchor(2, 'poison-commit');
  const build = { a, effects: [{ kind: 'classify', ref: r, classification: 'poison' },
    { kind: 'queue-built', owner: 'poison', entries: [{ slot: 1, kind: 'poison', amount: 3 }] }] };
  const cursor = index => ({ a: c, effects: [{ kind: 'queue-cursor', owner: 'poison', generation: 1, ref: r, index }] });
  finished(sequence([build, cursor(0), cursor(1), cursor(1)], undefined, { census: census(r) }));
  for (const indices of [[0, 2], [1], [0, 1, 0]]) {
    assertError(sequence([build, ...indices.map(cursor)], undefined, { census: census(r) }), 'queue-mismatch');
  }
  const resets = Array.from({ length: 8 }, () => ({ a, effects: [{ kind: 'queue-built', owner: 'poison', entries: [] }] }));
  const exact = sequence(resets); finished(exact); assert.deepEqual(exact.facts.map(f => f.generation), [1, 2, 3, 4, 5, 6, 7, 8]);
  assertError(sequence([...resets, resets[0]]), 'queue-mismatch');
  assertError(sequence([build, build, cursor(0)], undefined, { census: census(r) }), 'queue-mismatch');
});

test('shared generation cannot switch consumer process in the middle of a queue', () => {
  const first = ref(0); const second = ref(1); const a = anchor(1, 'poison-build'); const b = anchor(2, 'poison-commit');
  const result = sequence([{ a, effects: [
    { kind: 'classify', ref: first, classification: 'poison' }, { kind: 'classify', ref: second, classification: 'poison' },
    { kind: 'queue-built', owner: 'poison', entries: [{ slot: 1, kind: 'poison', amount: 1 }] },
  ] }, { a: b, effects: [{ kind: 'queue-cursor', owner: 'poison', generation: 1, ref: first, index: 0 }] },
  { a: b, effects: [{ kind: 'queue-cursor', owner: 'poison', generation: 1, ref: second, index: 1 }] }], undefined,
  { census: census(first, second) });
  assertError(result, 'queue-mismatch');
});

test('queue entries have exact bounded typed payloads; no arbitrary raw fields escape', () => {
  const a = anchor(1, 'poison-build');
  for (const entry of [{ slot: 1, kind: 'poison', amount: 4 }, { slot: 1, kind: 'heal', amount: 3 },
    { slot: 5, kind: 'poison', amount: 3 }, { slot: 1, kind: 'poison', amount: 3, address: 0x1234 }]) {
    assertError(sequence([{ a, effects: [{ kind: 'queue-built', owner: 'poison', entries: [entry] }] }]), 'queue-mismatch');
  }
  assertError(sequence([{ a, effects: [{ kind: 'queue-built', owner: 'poison', entries: Array.from({ length: 9 }, () => ({ slot: 1, kind: 'poison', amount: 3 })) }] }]), 'queue-mismatch');
  assertError(sequence([{ a, effects: [{ kind: 'arbitrary', error: 'private bytes' }] }]), 'schema-invalid');
});

test('public serialization contains symbolic facts and finite codes, never machine details or exception text', () => {
  const a = anchor(1, 'refresh', 'enter'); const b = anchor(2, 'refresh', 'return');
  const result = sequence([{ a }, { a: b }]); finished(result);
  const serialized = JSON.stringify(result);
  for (const forbidden of ['address', 'opcode', 'cpsr', 'bank', 'context', '"pc"', '"sp"', '"lr"', 'private bytes']) assert.equal(serialized.includes(forbidden), false);
  const core = new FakeConditionCore({ state: state(), operations: [instruction({})] });
  core.execute = () => { throw new Error('private bytes /secret/path 0x1234'); };
  const failed = runFakeConditionWitness({ core, anchors: [] }); assertError(failed, 'step-uncertain');
  assert.equal(JSON.stringify(failed).includes('private bytes'), false);
  result.facts[0].hook = 'tampered';
  const kernel = new ConditionScheduleKernel({ core: new FakeConditionCore({ state: at(a), operations: [instruction(at(b)), instruction(state({ pc: 0x802 }))] }), anchors: [a, b] });
  kernel.runFrame(); const first = kernel.finish(); first.facts[0].hook = 'tampered';
  assert.equal(kernel.result().facts[0].hook, 'refresh');
});

// Integration boundary: these are bounded kernel-produced FACT STREAMS, not
// five-case complete report fixtures, a full producer, or runtime evidence.
// complete:true here checks closed stream scopes and positively known origins;
// mandatory case/endpoint/equivalence validation belongs to the report layer.
test('stream integration accepts initial census plus a balanced normal invocation', () => {
  const process = ref(0);
  const enter = anchor(1, 'proc-repeat', 'enter');
  const leave = anchor(2, 'proc-repeat', 'return');
  const result = sequence([{ a: enter, process }, { a: leave, process }], undefined,
    { census: census(process), expectedAnchors: [1, 2] });
  finished(result);
  const model = validateFactStream(result.facts, { complete: true });
  assert.equal(model.processes.size, 1);
  assert.equal(model.processes.get(1).origin, 'initial-census');
  assert.deepEqual(model.stack, []);
  assert.deepEqual(model.completed.map(i => [i.hook, i.process, i.invocation]), [['proc-repeat', 1, 1]]);
});

test('stream integration accepts witnessed linked construction with immediate nested callback before spawn return', () => {
  const parent = ref(0); const child = ref(1);
  const spawnEnter = anchor(1, 'spawn-linked', 'enter');
  const childEnter = anchor(2, 'proc-call', 'enter');
  const childReturn = anchor(3, 'proc-call', 'return');
  const spawnReturn = anchor(4, 'spawn-linked', 'return', { address: 0x900 });
  const result = sequence([
    { a: spawnEnter, process: parent, effects: [{ kind: 'create', ref: child, parent: { kind: 'process', ref: parent } }] },
    { a: childEnter, process: child, state: { sp: 0x1ff0, lr: 0x901 } },
    { a: childReturn, process: child, state: { sp: 0x1ff0 } },
    { a: spawnReturn, process: parent, state: { sp: 0x1ff0 } },
  ], state({ pc: 0x802, sp: 0x2000 }), { census: census(parent), expectedAnchors: [1, 2, 3, 4] });
  finished(result);
  const model = validateFactStream(result.facts, { complete: true });
  assert.equal(model.processes.get(2).origin, 'witnessed');
  assert.deepEqual(model.processes.get(2).parent, { kind: 'process', token: 1 });
  assert.deepEqual(result.facts.map(f => f.kind), ['process-origin', 'invoke', 'process-origin', 'invoke', 'invoke', 'invoke']);
  assert.deepEqual(model.completed.map(i => [i.hook, i.invocation]), [['proc-call', 2], ['spawn-linked', 1]]);
  assert.deepEqual(model.stack, []);
});

test('stream integration accepts balanced terrain builder and classified empty-queue consumer', () => {
  const process = ref(0);
  const buildEnter = anchor(1, 'terrain-build', 'enter');
  const buildReturn = anchor(2, 'terrain-build', 'return');
  const consumeEnter = anchor(3, 'terrain-init', 'enter', { address: 0x900 });
  const consumeReturn = anchor(4, 'terrain-init', 'return');
  const result = sequence([
    { a: buildEnter, process, state: { lr: 0x901 }, effects: [
      { kind: 'classify', ref: process, classification: 'terrain' },
      { kind: 'queue-built', owner: 'terrain', entries: [] },
    ] },
    { a: buildReturn, process },
    { a: consumeEnter, process, effects: [{ kind: 'queue-cursor', owner: 'terrain', generation: 1, ref: process, index: 0 }] },
    { a: consumeReturn, process },
  ], state({ pc: 0x802, sp: 0x2000 }), { census: census(process), expectedAnchors: [1, 2, 3, 4] });
  finished(result);
  const model = validateFactStream(result.facts, { complete: true });
  assert.deepEqual(model.completed.map(i => i.hook), ['terrain-build', 'terrain-init']);
  assert.equal(model.built.length, 1);
  assert.equal(model.activeQueue.owner, 'terrain');
  assert.equal(model.activeQueue.generation, 1);
  assert.equal(model.activeQueue.process, 1);
  assert.equal(model.activeQueue.index, 0);
  assert.equal(model.activeQueue.drained, true);
  assert.deepEqual(model.stack, []);
});

test('stream integration rejects observe-only construction without an executed spawn invocation context', () => {
  const parent = ref(0); const child = ref(1);
  const birth = anchor(1, 'spawn-linked');
  const enter = anchor(2, 'proc-call', 'enter'); const leave = anchor(3, 'proc-call', 'return');
  const result = sequence([
    { a: birth, effects: [{ kind: 'create', ref: child, parent: { kind: 'process', ref: parent } }] },
    { a: enter, process: child }, { a: leave, process: child },
  ], undefined, { census: census(parent) });
  finished(result);
  for (const complete of [false, true]) {
    assert.throws(() => validateFactStream(result.facts, { complete }), error => error.code === 'origin-unresolved');
  }
});

test('stream integration rejects observe-only queue output without an executed builder invocation context', () => {
  const process = ref(0); const build = anchor(1, 'terrain-build');
  const enter = anchor(2, 'terrain-init', 'enter'); const leave = anchor(3, 'terrain-init', 'return');
  const result = sequence([
    { a: build, effects: [
      { kind: 'classify', ref: process, classification: 'terrain' },
      { kind: 'queue-built', owner: 'terrain', entries: [] },
    ] },
    { a: enter, process, effects: [{ kind: 'queue-cursor', owner: 'terrain', generation: 1, ref: process, index: 0 }] },
    { a: leave, process },
  ], undefined, { census: census(process) });
  finished(result);
  for (const complete of [false, true]) {
    assert.throws(() => validateFactStream(result.facts, { complete }), error => error.code === 'queue-mismatch');
  }
});

// Package A fixtures are synthetic identity/unwind tapes, never real allocator,
// exception, flag-store or machine-anchor evidence. Distinct continuations
// make every normal return independently match its retained invocation.
function lifetimeProgram(steps, initialCensus) {
  const specs = steps.map((s, n) => ({ ...s, a: anchor(n + 1, s.hook, s.edge ?? 'observe') }));
  const open = [];
  specs.forEach((s, n) => {
    if (s.a.edge === 'enter') open.push(n);
    if (['return', 'abnormal-exit'].includes(s.a.edge)) {
      const entry = specs[open.pop()];
      if (entry) entry.state = { lr: (specs[n + 1]?.a.address ?? 0xf000) | 1 };
    }
  });
  return { specs, final: state({ pc: 0xf002 }), options: { census: initialCensus } };
}
const runLifetime = p => sequence(p.specs, p.final, p.options);
const endLifetime = r => ({ kind: 'process-change', ref: r, change: 'ended' });
const lockLifetime = (r, before, after) => ({ kind: 'process-change', ref: r, change: 'lock', before, after });
function selfEndProgram(hook = 'terrain-init') {
  const p = ref(0);
  return lifetimeProgram([
    { hook, edge: 'enter', process: p },
    { hook: 'teardown', edge: 'enter', process: p },
    { hook: 'teardown', process: p, effects: [endLifetime(p)] },
    { hook: 'teardown', edge: 'return', process: p },
    { hook, edge: 'return', process: p },
  ], census(p));
}
function assertClosedLifetime(result) {
  finished(result);
  const model = validateFactStream(result.facts, { complete: true });
  assert.deepEqual(model.stack, []);
  assert.equal(model.invocationCount, result.counters.invocations);
  for (let n = 0; n <= result.facts.length; n++) validateFactStream(result.facts.slice(0, n));
  return model;
}
for (const hook of ['terrain-init', 'poison-init', 'expiry-init']) test(`Package A: empty ${hook} ends before matched teardown and initializer returns`, () => {
  const result = runLifetime(selfEndProgram(hook)); const model = assertClosedLifetime(result);
  assert.deepEqual(result.facts.map(f => f.kind === 'invoke' ? `${f.hook}:${f.edge}` : f.kind === 'process-change' ? f.change : f.kind),
    ['process-origin', `${hook}:enter`, 'teardown:enter', 'ended', 'teardown:return', `${hook}:return`]);
  assert.equal(model.processes.get(1).ended, true);
  assert.deepEqual(result.counters, { events: 0, instructions: 5, frames: 0, invocations: 2, lifetimes: 1, relevant: 1 });
  assert.equal(model.activeQueue, null);
});

test('Package A: immediate child self-end unwinds callbacks and interpreter before private constructor bookkeeping', () => {
  const parent = ref(0), child = ref(1);
  const p = lifetimeProgram([
    { hook: 'spawn-locking', edge: 'enter', process: parent },
    { hook: 'spawn-linked', effects: [{ kind: 'create', ref: child, parent: { kind: 'process', ref: parent } }] },
    { hook: 'proc-dispatch', edge: 'enter', process: child },
    { hook: 'poison-init', edge: 'enter', process: child },
    { hook: 'teardown', edge: 'enter', process: child, effects: [endLifetime(child)] },
    { hook: 'teardown', edge: 'return', process: child },
    { hook: 'poison-init', edge: 'return', process: child },
    { hook: 'proc-dispatch', edge: 'return', process: child },
    // CPU-only bookkeeping is deliberately not a public flag or lock fact.
    { hook: 'spawn-linked', effects: [] },
    { hook: 'spawn-locking', edge: 'return', process: parent },
  ], census(parent));
  const result = runLifetime(p), model = assertClosedLifetime(result);
  assert.deepEqual(model.processes.get(2).parent, { kind: 'process', token: 1 });
  assert.equal(model.processes.get(2).origin, 'witnessed');
  assert.deepEqual(model.completed.map(i => [i.hook, i.process]), [['teardown', 2], ['poison-init', 2], ['proc-dispatch', 2], ['spawn-locking', 1]]);
  assert.deepEqual(result.facts.filter(f => f.kind === 'process-change').map(f => f.change), ['ended']);
  assert.equal(result.counters.lifetimes, 2); assert.equal(result.counters.invocations, 4);
});

function recursiveEndProgram(releaseOnReturn = false) {
  const parent = ref(0), child = ref(1), grandchild = ref(2);
  const steps = [
    { hook: 'proc-repeat', edge: 'enter', process: parent, effects: [lockLifetime(parent, 1, 1)] },
    { hook: 'teardown', edge: 'enter', process: child, effects: [lockLifetime(child, 1, 1)] },
    { hook: 'teardown', edge: 'enter', process: grandchild, effects: [endLifetime(grandchild)] },
    { hook: 'teardown', effects: [lockLifetime(child, 1, 0)] },
    { hook: 'teardown', edge: 'return', process: grandchild },
    { hook: 'teardown', process: child, effects: [endLifetime(child)] },
    { hook: 'teardown', effects: releaseOnReturn ? [] : [lockLifetime(parent, 1, 0)] },
    { hook: 'teardown', edge: 'return', process: child, effects: releaseOnReturn ? [lockLifetime(parent, 1, 0)] : [] },
    { hook: 'proc-repeat', process: parent, effects: [{ kind: 'process-change', ref: parent, change: 'resumed', hook: 'proc-repeat' }] },
    { hook: 'proc-repeat', edge: 'return', process: parent },
  ];
  return lifetimeProgram(steps, [{ ref: parent, parent: root }, { ref: child, parent: { kind: 'process', ref: parent } }, { ref: grandchild, parent: { kind: 'process', ref: child } }]);
}
for (const releaseOnReturn of [false, true]) test(`Package A: nested teardown releases only retained living parents, return receipt=${releaseOnReturn}`, () => {
  const result = runLifetime(recursiveEndProgram(releaseOnReturn)), model = assertClosedLifetime(result);
  assert.deepEqual(model.completed.map(i => i.process), [3, 2, 1]);
  assert.deepEqual(result.facts.filter(f => f.kind === 'process-change').map(f => [f.token, f.change, f.after]),
    [[1, 'lock', 1], [2, 'lock', 1], [3, 'ended', undefined], [2, 'lock', 0], [2, 'ended', undefined], [1, 'lock', 0], [1, 'resumed', undefined]]);
  assert.equal(model.processes.get(1).ended, false); assert.equal(model.processes.get(1).lock, 0);
});

test('Package A: ended lifetime still requires each original return and cannot lend effects its newly exposed outer frame', () => {
  const p = selfEndProgram(); p.specs.pop();
  const partial = runLifetime(p); assertError(partial, 'invocation-mismatch');
  assert(partial.facts.some(f => f.change === 'ended'));
  const outer = ref(1), ended = ref(0);
  for (const effect of [lockLifetime(outer, 0, 1), { kind: 'classify', ref: outer, classification: 'terrain' }]) {
    const fixture = lifetimeProgram([
      { hook: 'terrain-init', edge: 'enter', process: outer },
      { hook: 'terrain-init', edge: 'enter', process: ended },
      { hook: 'teardown', effects: [endLifetime(ended)] },
      { hook: 'terrain-init', edge: 'return', process: ended, effects: [effect] },
      { hook: 'terrain-init', edge: 'return', process: outer },
    ], census(ended, outer));
    const r = runLifetime(fixture); assertError(r, effect.change === 'lock' ? 'unknown-blocker' : 'origin-unresolved');
    assert.equal(r.facts.filter(f => f.edge === 'return').length, 0);
  }
});

function reusedUnwindProgram() {
  const old = ref(0), parent = ref(1), fresh = ref(0, 3);
  return lifetimeProgram([
    { hook: 'proc-call', edge: 'enter', process: old },
    // Open while old is alive. After teardown closes, this living frame may
    // supply a synthetic birth; this does not prove a real allocator path.
    { hook: 'spawn', edge: 'enter', process: parent },
    { hook: 'teardown', edge: 'enter', process: old, effects: [endLifetime(old)] },
    { hook: 'teardown', edge: 'return', process: old },
    { hook: 'spawn-linked', process: parent, effects: [{ kind: 'create', ref: fresh, parent: { kind: 'process', ref: parent } }] },
    { hook: 'proc-call', edge: 'enter', process: fresh },
    { hook: 'proc-call', edge: 'return', process: fresh },
    { hook: 'spawn', edge: 'return', process: parent },
    { hook: 'proc-call', edge: 'return', process: old },
  ], census(old, parent));
}
test('Package A: live nested birth may reuse a slot without changing the older matching return', () => {
  const r = runLifetime(reusedUnwindProgram()), m = assertClosedLifetime(r);
  assert.deepEqual(r.facts.filter(f => f.kind === 'process-origin').map(f => [f.token, f.origin]), [[1, 'initial-census'], [2, 'initial-census'], [3, 'witnessed']]);
  assert.deepEqual(m.processes.get(3).parent, { kind: 'process', token: 2 });
  assert.deepEqual(m.completed.map(f => [f.invocation, f.process]), [[3, 1], [4, 3], [2, 2], [1, 1]]);
  assert.equal(m.processes.get(1).ended, true); assert.equal(m.processes.get(3).ended, false);
  assert.equal(r.counters.lifetimes, 3); assert.equal(r.counters.invocations, 4);
});

test('Package A: reused occupant, stale old lookup and null attribution cannot replace a retained return', () => {
  for (const wrong of [ref(0, 3), ref(1), null]) {
    const p = reusedUnwindProgram(); p.specs.at(-1).process = wrong;
    assertError(runLifetime(p), 'invocation-mismatch');
  }
  for (const effect of [
    { kind: 'classify', ref: ref(0), classification: 'poison' },
    { kind: 'process-change', ref: ref(0), change: 'sleep', before: 0, after: 1 },
    { kind: 'create', ref: ref(2, 4), parent: { kind: 'process', ref: ref(0) } },
  ]) {
    const p = reusedUnwindProgram(); p.specs[4].effects.push(effect);
    if (effect.kind === 'classify') p.specs[4].a.hook = 'poison-init';
    // Keep the original creation independently before the stale read.
    if (effect.kind === 'classify') { p.specs[4].a.hook = 'spawn-linked'; p.specs[5].a.hook = 'poison-init'; p.specs[5].effects = [effect]; p.specs[4].effects.pop(); }
    assertError(runLifetime(p), 'origin-unresolved');
  }
});

test('Package A: ended normal returns preserve SP, bank, privilege, mode and exact continuation checks', () => {
  for (const patch of [{ sp: 0x2004 }, { bank: 'irq', context: 'irq' }, { context: 'user' },
    { mode: 'arm', cpsr: flags({ T: false }), pc: 0xf004, opcode: 0xe1a00000 }, { pc: 0xf012 }]) {
    const p = selfEndProgram(); Object.assign(p.final, patch);
    const r = runLifetime(p); assertError(r, 'invocation-mismatch');
    assert.equal(r.facts.at(-1).hook, 'teardown'); assert.equal(r.facts.at(-1).edge, 'return');
  }
  const p = selfEndProgram(); p.specs[3].process = ref(0, 19);
  assertError(runLifetime(p), 'invocation-mismatch');
});

test('Package A: missing, duplicated and reordered ended returns fail with end evidence retained', () => {
  for (const mutate of [p => p.specs.pop(), p => p.specs.splice(3, 1), p => p.specs.splice(4, 0, p.specs[3]),
    p => { [p.specs[3], p.specs[4]] = [p.specs[4], p.specs[3]]; }]) {
    const p = selfEndProgram(); mutate(p); const r = runLifetime(p);
    assertError(r, 'invocation-mismatch'); assert(r.facts.some(f => f.change === 'ended'));
  }
});

test('Package A: CPU-only unwind and explicit abnormal exit do not invent normal completion', () => {
  const p = selfEndProgram(); p.specs[3].a.edge = 'abnormal-exit';
  const r = runLifetime(p), m = assertClosedLifetime(r);
  assert.deepEqual(m.completed.map(f => f.hook), ['terrain-init']);
  assert.equal(r.facts.find(f => f.edge === 'abnormal-exit').hook, 'teardown');
  const cpu = selfEndProgram(); cpu.specs.splice(3, 0, { a: anchor(20, 'teardown'), effects: [] });
  const c = runLifetime(cpu); assertClosedLifetime(c); assert.equal(c.counters.instructions, 6);
  assert.deepEqual(c.facts, runLifetime(selfEndProgram()).facts);
});

test('Package A: new nested entries, null-process calls and tail transfers under ended frames fail', () => {
  for (const process of [ref(0), ref(1), null]) {
    const p = selfEndProgram(); p.options.census.push({ ref: ref(1), parent: root });
    p.specs.splice(3, 0, { a: anchor(20, 'proc-repeat', 'enter'), process });
    assertError(runLifetime(p), 'origin-unresolved');
  }
  const p = selfEndProgram(); p.specs[3].a = { ...p.specs[3].a, edge: 'tail-transfer', targetHook: 'terrain-init', targetAddress: p.specs[4].a.address, targetMode: 'thumb' };
  assertError(runLifetime(p), 'origin-unresolved');
});

test('Package A: every ordinary effect is forbidden under ended frames including null-process observations', () => {
  const effects = [
    ['spawn-linked', { kind: 'create', ref: ref(2), parent: root }],
    ['poison-init', { kind: 'classify', ref: ref(1), classification: 'poison' }],
    ['teardown', endLifetime(ref(0))],
    ['proc-repeat', { kind: 'process-change', ref: ref(1), change: 'sleep', before: 0, after: 0 }],
    ['proc-repeat', { kind: 'process-change', ref: ref(1), change: 'resumed', hook: 'proc-repeat' }],
    ['poison-build', { kind: 'queue-reset', owner: 'poison' }],
    ['poison-build', { kind: 'queue-built', owner: 'poison', entries: [] }],
    ['poison-init', { kind: 'queue-cursor', owner: 'poison', generation: 1, ref: ref(1), index: 0 }],
  ];
  for (const [hook, effect] of effects) for (const process of [null, ref(0)]) {
    const p = selfEndProgram(); p.options.census.push({ ref: ref(1), parent: root });
    p.specs.splice(3, 0, { a: anchor(20, hook), process, effects: [effect] });
    assertError(runLifetime(p), 'origin-unresolved');
  }
  // A same-receipt end takes effect before the next effect, not after the loop.
  const p = selfEndProgram(); p.specs[2].effects.push({ kind: 'classify', ref: ref(1), classification: 'poison' });
  assertError(runLifetime(p), 'origin-unresolved');
});

test('Package A: teardown cannot fabricate, duplicate, increase or redirect its post-end release', () => {
  const changes = [
    p => { p.specs[0].effects = []; }, // No known initial parent lock.
    p => { p.specs[6].effects = [lockLifetime(ref(0), 2, 1)]; },
    p => { p.specs[6].effects = [lockLifetime(ref(0), 1, 1)]; },
    p => { p.specs[6].effects = [lockLifetime(ref(0), 1, 2)]; },
    p => { p.specs[6].effects = [lockLifetime(ref(2), 1, 0)]; },
    p => { p.specs[6].effects = [lockLifetime(ref(0, 99), 1, 0)]; },
    p => { p.specs[6].effects.push(lockLifetime(ref(0), 0, 0)); },
    p => { p.specs[6].a.hook = 'proc-call'; },
  ];
  for (const mutate of changes) { const p = recursiveEndProgram(); mutate(p); assertError(runLifetime(p), 'unknown-blocker'); }
  // Even a continuous second decrement is forbidden, including on return.
  const p = recursiveEndProgram(); p.specs[0].effects = [lockLifetime(ref(0), 2, 2)];
  p.specs[6].effects = [lockLifetime(ref(0), 2, 1)]; p.specs[7].effects = [lockLifetime(ref(0), 1, 0)];
  assertError(runLifetime(p), 'unknown-blocker');
});

test('Package A: ended tombstones never free retained or relevant lifetime budgets', () => {
  const create = anchor(1, 'spawn-linked'), end = anchor(2, 'teardown');
  const records = Array.from({ length: 16 }, (_, n) => ref(0, n + 1));
  const specs = records.flatMap(r => [{ a: create, effects: [{ kind: 'create', ref: r, parent: root }] }, { a: end, effects: [endLifetime(r)] }]);
  const r = sequence(specs); finished(r); assert.equal(r.counters.relevant, 16); assert.equal(r.counters.lifetimes, 16);
  const overflow = sequence([...specs, { a: create, effects: [{ kind: 'create', ref: ref(0, 17), parent: root }] }, { a: end, effects: [endLifetime(ref(0, 17))] }]);
  assertError(overflow, 'process-budget'); assert.equal(overflow.counters.relevant, 16);
  const refs = Array.from({ length: 64 }, (_, n) => ref(n));
  const atCap = sequence([{ a: end, effects: [endLifetime(refs[0])] }], undefined, { census: census(...refs) });
  finished(atCap); assert.equal(atCap.counters.lifetimes, 64);
  assertError(sequence([{ a: end, effects: [endLifetime(refs[0])] }, { a: create, effects: [{ kind: 'create', ref: ref(0, 65), parent: root }] }], undefined, { census: census(...refs) }), 'process-budget');
});

test('Package A: every effect on an ended closing receipt is checked before popping its responsible frame', () => {
  const old = ref(0), live = ref(1);
  const attempts = [
    ['spawn-linked', { kind: 'create', ref: ref(2), parent: { kind: 'process', ref: live } }],
    ['poison-init', { kind: 'classify', ref: live, classification: 'poison' }],
    ['teardown', endLifetime(old)],
    ['proc-repeat', { kind: 'process-change', ref: live, change: 'sleep', before: 0, after: 0 }],
    ['proc-repeat', { kind: 'process-change', ref: live, change: 'resumed', hook: 'proc-repeat' }],
    ['poison-build', { kind: 'queue-reset', owner: 'poison' }],
    ['poison-build', { kind: 'queue-built', owner: 'poison', entries: [] }],
    ['poison-init', { kind: 'queue-cursor', owner: 'poison', generation: 1, ref: live, index: 0 }],
  ];
  for (const [hook, effect] of attempts) {
    const p = lifetimeProgram([
      { hook: 'proc-repeat', edge: 'enter', process: live },
      { hook, edge: 'enter', process: old, effects: hook === 'poison-build' ? [{ kind: 'queue-built', owner: 'poison', entries: [] }] : [] },
      { hook: 'teardown', process: old, effects: [endLifetime(old)] },
      { hook, edge: 'return', process: old, effects: [effect] },
      { hook: 'proc-repeat', edge: 'return', process: live },
    ], census(old, live));
    const r = runLifetime(p); assertError(r, 'origin-unresolved');
    assert.equal(r.facts.filter(f => f.edge === 'return').length, 0);
  }
});

test('Package A: ending in a tail-transfer receipt cannot turn into a post-end tail', () => {
  const p = selfEndProgram('teardown');
  // Only the outer call is needed; its tail receipt first ends the process.
  p.specs = [p.specs[0], { a: anchor(20, 'teardown', 'tail-transfer', { targetHook: 'proc-call', targetAddress: 0x400, targetMode: 'thumb' }), process: ref(0), effects: [endLifetime(ref(0))] },
    { a: anchor(21, 'proc-call', 'return', { address: 0x400 }), process: ref(0) }];
  const r = runLifetime(p); assertError(r, 'origin-unresolved');
  assert.equal(r.facts.filter(f => f.edge === 'tail-transfer').length, 0);
});

function rejectedEndReceiptProgram(withRelease = false) {
  const parent = ref(0), child = withRelease ? ref(1) : parent;
  return lifetimeProgram([
    { hook: 'teardown', edge: 'enter', process: child, effects: withRelease ? [lockLifetime(parent, 1, 1)] : [] },
    { hook: 'teardown', process: child, effects: [endLifetime(child)] },
    { hook: 'teardown', edge: 'return', process: child, receipt: { irq: 'return' }, effects: withRelease ? [lockLifetime(parent, 1, 0)] : [] },
  ], withRelease ? [{ ref: parent, parent: root }, { ref: child, parent: { kind: 'process', ref: parent } }] : census(child));
}
for (const withRelease of [false, true]) test(`Package A review: rejected IRQ return publishes neither ended-frame close nor parent release=${withRelease}`, () => {
  const r = runLifetime(rejectedEndReceiptProgram(withRelease)); assertError(r, 'invocation-mismatch');
  const prefix = validateFactStream(r.facts);
  assert.equal(prefix.completed.length, 0);
  assert.deepEqual(prefix.stack, [1]);
  assert.equal(r.facts.at(-1).change, 'ended');
  if (withRelease) assert.equal(prefix.processes.get(1).lock, 1);
  assert.throws(() => validateFactStream(r.facts, { complete: true }), e => e.code === 'invocation-mismatch');
});

test('Package A review: malformed or unmarked exception receipts cannot publish closing evidence', () => {
  for (const irq of ['bogus', 7]) {
    const p = rejectedEndReceiptProgram(); p.specs.at(-1).receipt = { irq };
    const r = runLifetime(p); assertError(r, 'invocation-mismatch');
    assert.deepEqual(validateFactStream(r.facts).stack, [1]);
  }
  const p = rejectedEndReceiptProgram(); p.specs.at(-1).a.edge = 'abnormal-exit'; p.specs.at(-1).receipt = {};
  Object.assign(p.final, { bank: 'irq', context: 'irq' });
  const r = runLifetime(p); assertError(r, 'invocation-mismatch');
  assert.equal(r.facts.at(-1).change, 'ended');
  assert.deepEqual(validateFactStream(r.facts).stack, [1]);
});

test('Package A review: invalid IRQ attribution on entry or observe cannot publish that receipt effects', () => {
  for (const index of [0, 1]) {
    const p = rejectedEndReceiptProgram(true); p.specs.at(-1).receipt = {}; p.specs[index].receipt = { irq: 'return' };
    const r = runLifetime(p); assertError(r, 'invocation-mismatch');
    assert.equal(r.facts.some(f => f.change === 'ended'), false);
    if (index === 0) {
      assert.equal(r.facts.some(f => f.kind === 'invoke' || f.kind === 'process-change'), false);
    } else {
      const m = validateFactStream(r.facts); assert.equal(m.processes.get(1).lock, 1); assert.deepEqual(m.stack, [1]);
    }
  }
});

function combinedAbnormalIrqExit(edge = 'abnormal-exit', restoredPatch = {}) {
  const parent = ref(0), child = ref(1);
  const enter = anchor(1, 'proc-repeat', 'enter'), leave = anchor(2, 'proc-repeat', 'return');
  const childEnter = anchor(3, 'teardown', 'enter'), end = anchor(4, 'teardown'), childLeave = anchor(5, 'teardown', edge);
  const interrupted = at(leave), irq = { bank: 'irq', context: 'irq', sp: 0x4000, lr: 0x501 };
  return run(at(enter), [
    instruction(interrupted, { process: parent, effects: [lockLifetime(parent, 1, 1)] }),
    event(at(childEnter, irq), { irq: 'enter' }),
    instruction(at(end, irq), { process: child }),
    instruction(at(childLeave, irq), { process: child, effects: [endLifetime(child)] }),
    instruction({ ...interrupted, ...restoredPatch }, { process: child, irq: 'return', effects: [lockLifetime(parent, 1, 0)] }),
    instruction(state({ pc: 0x802 }), { process: parent }),
  ], [enter, leave, childEnter, end, childLeave], { census: [{ ref: parent, parent: root }, { ref: child, parent: { kind: 'process', ref: parent } }] });
}

test('Package A review: IRQ preflight preserves projected-depth abnormal unwind without claiming normal child completion', () => {
  // Already-supported fake annotations only, not a real exception manifest.
  const r = combinedAbnormalIrqExit(), m = assertClosedLifetime(r);
  assert.deepEqual(m.completed.map(f => [f.hook, f.process]), [['proc-repeat', 1]]);
  assert.equal(m.processes.get(1).lock, 0); assert.equal(m.processes.get(2).ended, true);
  assert.deepEqual(r.facts.filter(f => f.kind === 'invoke').map(f => f.edge), ['enter', 'enter', 'abnormal-exit', 'return']);
});

test('Package A review: projected-depth preflight cannot substitute for actual normal return or restored context', () => {
  for (const invalid of [combinedAbnormalIrqExit('return'), combinedAbnormalIrqExit('abnormal-exit', { sp: 0x2004 })]) {
    assertError(invalid, 'invocation-mismatch');
    assert.equal(invalid.facts.at(-1).change, 'ended');
    const prefix = validateFactStream(invalid.facts); assert.equal(prefix.processes.get(1).lock, 1); assert.deepEqual(prefix.stack, [1, 2]);
  }
});

// Package B failing-first contract. Existing fixtures migrate atomically with
// the implementation; these explicit timing states exercise the new contract.
const timedState = (patch = {}) => state({ timingClock: 0, ...patch });
const timingKernel = (operations, { initial = {}, ...options } = {}) => {
  const core = new FakeConditionCore({ state: timedState(initial), operations });
  return { core, kernel: new ConditionScheduleKernel({ core, anchors: [], ...options }) };
};

test('timing: raw signed cycles reset independently of elapsed clock and deadline time', () => {
  const { core, kernel } = timingKernel([
    event({ cycles: -0x80000000, timingClock: 103, time: 21 }),
    instruction({ cycles: 0x7fffffff, timingClock: 106, time: 22 }),
    event({ cycles: -7, timingClock: 110, time: 23 }),
    event({ frame: 1 }),
  ], { initial: { cycles: 0x7fffffff, timingClock: 100, time: 20 }, cycleWatchdog: 10 });
  const result = kernel.runFrame();
  assert.equal(result.error, null); assert.equal(result.status, 'running');
  assert.deepEqual(result.counters, { events: 2, instructions: 1, frames: 0, invocations: 0, lifetimes: 0, relevant: 0 });
  assert.equal(core.snapshot().cycles, -7); assert.equal(core.snapshot().time, 23); assert.equal(core.done(), false);
  assert.equal(kernel.runFrame().counters.frames, 1); finished(kernel.finish());
});

test('timing: elapsed watchdog uses unsigned subtraction across uint32 wrap', () => {
  const { core, kernel } = timingKernel([
    event({ timingClock: 0xfffffffc }), event({ timingClock: 1 }),
    event({ timingClock: 3 }), instruction({}),
  ], { initial: { timingClock: 0xfffffff9 }, cycleWatchdog: 10 });
  const result = kernel.runFrame();
  assert.equal(result.error, null); assert.equal(result.counters.events, 3);
  assert.equal(result.counters.instructions, 0); assert.equal(result.counters.frames, 0);
  assert.equal(core.snapshot().timingClock, 3); assert.equal(core.done(), false);
});

test('timing: consecutive services stop at the first elapsed endpoint before later service or instruction', () => {
  const { core, kernel } = timingKernel([
    event({ timingClock: 4 }), event({ timingClock: 9 }), event({ timingClock: 10 }),
    event({ timingClock: 11, frame: 1 }), instruction({}),
  ], { cycleWatchdog: 10 });
  const result = kernel.runFrame();
  assert.equal(result.error, null); assert.equal(result.counters.events, 3);
  assert.equal(result.counters.instructions, 0); assert.equal(result.counters.frames, 0);
  assert.equal(core.snapshot().timingClock, 10); assert.equal(core.done(), false);
  assert.equal(kernel.runFrame().counters.events, 4); assert.equal(kernel.result().counters.instructions, 0);
});

test('timing: transient earlyExit at event entry clears without creating an endpoint', () => {
  const { kernel } = timingKernel([
    event({ earlyExit: false }), instruction({ timingClock: 2 }),
    event({ timingClock: 3 }), instruction({ timingClock: 4 }), event({ frame: 1 }),
  ], { initial: { earlyExit: true }, cycleWatchdog: 10 });
  const result = kernel.runFrame();
  assert.equal(result.error, null); assert.equal(result.counters.events, 3);
  assert.equal(result.counters.instructions, 2); assert.equal(result.counters.frames, 1);
});

test('timing: instruction watchdog crossing waits for later service return, preserving next operations', () => {
  const { core, kernel } = timingKernel([
    instruction({ cycles: 10, timingClock: 10 }), instruction({ cycles: 11, timingClock: 11 }),
    event({ cycles: 0, timingClock: 12 }), event({ frame: 1 }), instruction({}),
  ], { cycleWatchdog: 10 });
  const result = kernel.runFrame();
  assert.equal(result.error, null); assert.equal(result.counters.instructions, 2);
  assert.equal(result.counters.events, 1); assert.equal(result.counters.frames, 0);
  assert.equal(core.snapshot().timingClock, 12); assert.equal(core.done(), false);
});

test('timing: instruction crossing can reach a real grouped-command video endpoint', () => {
  const { core, kernel } = timingKernel([
    instruction({ cycles: 10, timingClock: 10 }), instruction({ cycles: 11, timingClock: 11 }),
    event({ cycles: -2, timingClock: 12, frame: 1 }), event({ frame: 2 }),
  ], { cycleWatchdog: 10 });
  const result = kernel.runCommands([{ keys: ['A', 'RIGHT'], frames: 1 }]);
  assert.equal(result.error, null); assert.equal(result.counters.instructions, 2);
  assert.equal(result.counters.events, 1); assert.equal(result.counters.frames, 1);
  assert.equal(core.done(), false);
  assert.deepEqual(core.keyHistory(), [{ frame: 0, keys: ['A', 'RIGHT'] }, { frame: 1, keys: [] }]);
});

test('timing: large raw cycle movement alone never ends a frame attempt', () => {
  const { kernel } = timingKernel([
    instruction({ cycles: 0x7fffffff, timingClock: 1 }),
    event({ cycles: 0, timingClock: 2 }), instruction({ cycles: 10, timingClock: 3 }),
    event({ frame: 1, timingClock: 4 }),
  ], { cycleWatchdog: 10 });
  const result = kernel.runFrame();
  assert.equal(result.error, null); assert.equal(result.counters.instructions, 2);
  assert.equal(result.counters.events, 2); assert.equal(result.counters.frames, 1);
});

test('timing: private clock and raw CPU counters require exact scalar domains with no fallback', () => {
  const legacy = state(); delete legacy.timingClock;
  assert.throws(() => new FakeConditionCore({ state: legacy, operations: [] }), /invalid-read/);
  for (const field of ['timingClock', 'cycles']) {
    const invalid = field === 'timingClock' ? [-1, 0x100000000, 1.5, NaN, Infinity, undefined] :
      [-0x80000001, 0x80000000, 1.5, NaN, Infinity, undefined];
    for (const value of invalid) {
      assert.throws(() => new FakeConditionCore({ state: timedState({ [field]: value }), operations: [] }), /invalid-read/);
      assertError(run(timedState(), [event({ [field]: value })]), 'invalid-read');
    }
  }
  for (const cycles of [-0x80000000, -1, 0, 0x7fffffff]) {
    for (const timingClock of [0, 0xffffffff]) finished(run(timedState({ cycles, timingClock }), []));
  }
});

test('timing: cycleWatchdog remains a bounded uint32 elapsed threshold', () => {
  for (const cycleWatchdog of [0, -1, 1.5, 0x100000000, Number.MAX_SAFE_INTEGER]) {
    assertError(run(timedState(), [], [], { cycleWatchdog }), 'schema-invalid');
  }
  for (const cycleWatchdog of [1, 0xffffffff]) finished(run(timedState(), [], [], { cycleWatchdog }));
});

test('timing: earlyExit left true at a returning service cannot claim frame or watchdog success', () => {
  for (const after of [{ earlyExit: true }, { earlyExit: true, frame: 1 }, { earlyExit: true, timingClock: 10 }]) {
    const { core, kernel } = timingKernel([event(after), instruction({})], { cycleWatchdog: 10 });
    const result = kernel.runFrame(); assertError(result, 'step-uncertain');
    assert.equal(result.counters.events, 1); assert.equal(result.counters.instructions, 0); assert.equal(core.done(), false);
  }
});

test('timing: an instruction cannot publish a closing fact from a transient earlyExit boundary', () => {
  const enter = anchor(1, 'refresh', 'enter'), leave = anchor(2, 'refresh', 'return');
  const result = run(timedState(at(enter)), [instruction(timedState(at(leave))),
    instruction(timedState({ pc: 0x802, earlyExit: true }))], [enter, leave]);
  assertError(result, 'step-uncertain');
  assert.deepEqual(result.facts.map(f => f.edge), ['enter']);
  assert.throws(() => validateFactStream(result.facts, { complete: true }), /invocation-mismatch/);
});

test('timing: earlyExit without a clearing due service fails at instruction or empty tape boundary', () => {
  for (const operations of [[], [instruction({})]]) {
    assertError(run(timedState({ earlyExit: true }), operations), 'step-uncertain');
  }
});

test('timing: tape exhaustion after an instruction crossing cannot substitute for service return', () => {
  const result = run(timedState(), [instruction({ cycles: 10, timingClock: 10 })], [], { cycleWatchdog: 10 });
  assertError(result, 'step-uncertain'); assert.equal(result.counters.instructions, 1); assert.equal(result.counters.frames, 0);
  const { kernel } = timingKernel([instruction({ timingClock: 9 })], { cycleWatchdog: 10 });
  assert.equal(kernel.runFrame().status, 'running'); finished(kernel.finish());
});

test('timing: requested video frame without a service endpoint fails and releases keys', () => {
  for (const operations of [[], [instruction({ timingClock: 9 })], [instruction({ timingClock: 10 })]]) {
    const { core, kernel } = timingKernel(operations, { cycleWatchdog: 10 });
    assertError(kernel.runCommands([{ keys: ['A'], frames: 1 }]), 'step-uncertain');
    assert.equal(kernel.result().counters.frames, 0);
    assert.deepEqual(core.keyHistory(), [{ frame: 0, keys: ['A'] }, { frame: 0, keys: [] }]);
  }
});

test('timing: watchdog-only grouped commands never consume a later frame as the requested frame', () => {
  const { core, kernel } = timingKernel([
    instruction({ timingClock: 10 }), event({ timingClock: 11 }), event({ frame: 1 }),
  ], { cycleWatchdog: 10 });
  const result = kernel.runCommands([{ keys: ['A'], frames: 1 }]);
  assertError(result, 'step-uncertain'); assert.equal(result.counters.instructions, 1);
  assert.equal(result.counters.events, 1); assert.equal(result.counters.frames, 0);
  assert.equal(core.snapshot().timingClock, 11); assert.equal(core.done(), false);
  assert.deepEqual(core.keyHistory(), [{ frame: 0, keys: ['A'] }, { frame: 0, keys: [] }]);
});

test('timing: independent safety limits still fail after an instruction watchdog crossing', () => {
  const cases = [
    { operations: [instruction({ timingClock: 10 }), instruction({}), event({ frame: 1 })], options: { limits: { instructions: 1 } }, error: 'instruction-budget', events: 0 },
    { operations: [instruction({ timingClock: 10 }), event({ frame: 1 })], options: { limits: { events: 0 } }, error: 'event-budget', events: 0 },
    { operations: [instruction({ timingClock: 10 }), event({ frame: 1 })], options: { limits: { frames: 0 } }, error: 'frame-budget', events: 1 },
    { operations: [instruction({ timingClock: 10, time: 4 }), instruction({ time: 5 }), event({ frame: 1 })], options: { deadline: 5 }, error: 'deadline', events: 0 },
    { operations: [instruction({ timingClock: 10 }), event({ time: 5, frame: 1 })], options: { deadline: 5 }, error: 'deadline', events: 1 },
    { operations: [instruction({ timingClock: 10 }), event({ frame: 1 }, { returns: false })], options: {}, error: 'deadline', events: 1 },
  ];
  for (const c of cases) {
    const { kernel } = timingKernel(c.operations, { cycleWatchdog: 10, ...c.options });
    const result = kernel.runFrame(); assertError(result, c.error); assert.equal(result.counters.events, c.events);
  }
});

test('timing: synthetic deadline clock is independently monotonic and cannot use raw cycles', () => {
  assertError(run(timedState({ time: 5 }), [event({ cycles: -3, timingClock: 0xffffffff, time: 4 })]), 'step-uncertain');
  for (const time of [-1, 0.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => new FakeConditionCore({ state: timedState({ time }), operations: [] }), /invalid-read/);
    assertError(run(timedState(), [instruction({ time })]), 'invalid-read');
  }
  assertError(run(timedState(), [event({ cycles: -10, timingClock: 0, time: 5 })], [], { deadline: 5 }), 'deadline');
});

test('timing: instruction video changes and service video jumps never become valid endpoints', () => {
  for (const operations of [[instruction({ frame: 1, timingClock: 10 })], [event({ frame: 2, timingClock: 10 })]]) {
    assertError(run(timedState(), operations, [], { cycleWatchdog: 10 }), 'step-uncertain');
  }
});

test('timing: invalidated candidates still service events after the instruction budget is reached', () => {
  const stale = anchor(1, 'refresh', 'enter', { opcode: 0xd000, requiresTaken: true });
  const core = new FakeConditionCore({ state: timedState(at(stale)), operations: [
    { type: 'interpose' }, event({ frame: 1, timingClock: 10 }), instruction({}),
  ] });
  const kernel = new ConditionScheduleKernel({ core, anchors: [stale], limits: { instructions: 0 }, cycleWatchdog: 10 });
  const result = kernel.runFrame(); assert.equal(result.error, null); assert.deepEqual(result.facts, []);
  assert.equal(result.counters.events, 1); assert.equal(result.counters.instructions, 0); assert.equal(core.done(), false);
});

test('timing: unsupported exception receipt cannot become a watchdog endpoint', () => {
  const { kernel } = timingKernel([event({ timingClock: 10, bank: 'irq', context: 'irq' })], { cycleWatchdog: 10 });
  assertError(kernel.runFrame(), 'invocation-mismatch');
});

test('timing: public result and fact fields never expose private timing, flags or machine scalars', () => {
  const result = run(timedState({ cycles: 0x1234567, timingClock: 0xfffffffe }), [
    instruction({ cycles: 0x1234568, timingClock: 0 }), event({ cycles: -123, timingClock: 2, frame: 1 }),
  ]);
  finished(result);
  assert.deepEqual(Object.keys(result).sort(), ['counters', 'error', 'facts', 'status']);
  assert.deepEqual(Object.keys(result.counters).sort(), ['events', 'frames', 'instructions', 'invocations', 'lifetimes', 'relevant']);
  const serialized = JSON.stringify(result);
  for (const forbidden of ['cycles', 'timingClock', 'time', 'earlyExit', 'halted', 'dma', 'address', 'opcode', 'cpsr', '"pc"', '"sp"', '"lr"']) {
    assert.equal(serialized.includes(`"${forbidden}"`), false);
  }
});
