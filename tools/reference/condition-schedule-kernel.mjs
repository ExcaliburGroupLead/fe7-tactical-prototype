/**
 * SYNTHETIC MODEL ONLY. No emulator, ROM reader, real anchor manifest, or driver.
 * `finished` means only that a finite fake tape satisfied its model contract.
 * It is not FE7 coverage, driver equivalence, or acceptance evidence.
 *
 * A fake core starts at a pre-instruction boundary. Event operations run first.
 * `interpose` models an event arriving after capture but before execution; the
 * candidate is discarded. Each instruction supplies a counted execution receipt.
 * All machine state stays private. Only the closed symbolic facts below escape.
 */

export const CONDITION_KERNEL_LIMITS = Object.freeze({
  events: 10_000_000, instructions: 500_000_000, frames: 10_000,
  facts: 256, depth: 8, invocations: 256, lifetimes: 64, relevant: 16,
});

export const CONDITION_KERNEL_HOOKS = Object.freeze([
  'phase-finalize', 'refresh', 'phase-transition', 'phase-dispatch', 'countdown',
  'expiry-init', 'expiry-clear', 'expiry-advance', 'terrain-init', 'terrain-build',
  'terrain-commit', 'poison-init', 'poison-build', 'death-predict', 'poison-commit',
  'next-rn', 'condition-hp', 'kill-unit', 'death-event', 'set-loss-flag', 'loss-check',
  'loss-trigger', 'request-event', 'spawn', 'spawn-linked', 'spawn-locking',
  'teardown', 'proc-traverse', 'proc-dispatch', 'proc-call', 'proc-repeat',
  'proc-child-block', 'proc-wait-existing', 'proc-sleep',
]);

const HOOKS = new Set(CONDITION_KERNEL_HOOKS);
const MODES = new Set(['arm', 'thumb']);
const BANKS = new Set(['user', 'irq', 'fiq', 'svc', 'abort', 'undefined']);
const CONTEXTS = new Set(['user', 'system', 'irq', 'fiq', 'svc', 'abort', 'undefined']);
const OWNERS = new Set(['expiry', 'terrain', 'poison']);
const BUILDER_OWNERS = Object.freeze({ countdown: 'expiry', 'terrain-build': 'terrain', 'poison-build': 'poison' });
const PREDICATES = new Set(['always', 'eq', 'ne', 'cs', 'cc', 'mi', 'pl', 'vs', 'vc', 'hi', 'ls', 'ge', 'lt', 'gt', 'le']);
const CLASS_HOOKS = {
  expiry: new Set(['countdown', 'expiry-init', 'expiry-clear', 'expiry-advance']),
  terrain: new Set(['terrain-init', 'terrain-build', 'terrain-commit']),
  poison: new Set(['poison-init', 'poison-build', 'poison-commit']),
  recovery: new Set(['proc-call', 'proc-repeat', 'proc-dispatch']),
  'map-animation': new Set(['proc-call', 'proc-repeat', 'proc-dispatch']),
  blue: new Set(['proc-call', 'proc-repeat', 'proc-dispatch']),
  'non-blue': new Set(['proc-call', 'proc-repeat', 'proc-dispatch']),
  opaque: new Set(['proc-call', 'proc-repeat', 'proc-dispatch', 'proc-child-block']),
};
const ERROR_CODES = new Set([
  'source-anchor', 'anchor-condition', 'step-uncertain', 'invocation-mismatch',
  'origin-unresolved', 'unknown-blocker', 'invalid-read', 'queue-mismatch',
  'event-budget', 'instruction-budget', 'frame-budget', 'fact-budget',
  'process-budget', 'invocation-budget', 'deadline', 'schema-invalid',
]);
class ModelFailure extends Error {
  constructor(code) { super(code); this.code = code; }
}
const fail = (code) => { throw new ModelFailure(code); };
const check = (value, code = 'schema-invalid') => { if (!value) fail(code); };
const integer = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
const u32 = (v) => integer(v, 0, 0xffffffff);
const exact = (v, keys, code = 'schema-invalid') => {
  check(v !== null && typeof v === 'object' && !Array.isArray(v), code);
  check(Object.keys(v).sort().join('|') === [...keys].sort().join('|'), code);
};
const copy = (v) => structuredClone(v);
const boolean = (v) => typeof v === 'boolean';
const width = (s) => s.mode === 'thumb' ? 2 : 4;
const address = (s) => (s.pc - width(s)) >>> 0;

function validateState(s) {
  exact(s, ['mode', 'cpsr', 'pc', 'opcode', 'sp', 'lr', 'bank', 'context',
    'frame', 'cycles', 'timingClock', 'time', 'halted', 'dma', 'earlyExit'], 'invalid-read');
  exact(s.cpsr, ['T', 'N', 'Z', 'C', 'V'], 'invalid-read');
  check(MODES.has(s.mode) && Object.values(s.cpsr).every(boolean), 'invalid-read');
  check((s.mode === 'thumb') === s.cpsr.T, 'source-anchor');
  check(u32(s.pc) && u32(s.sp) && u32(s.lr) && u32(s.opcode), 'invalid-read');
  check(s.mode !== 'thumb' || s.opcode <= 0xffff, 'invalid-read');
  check(address(s) % width(s) === 0, 'source-anchor');
  check(BANKS.has(s.bank) && CONTEXTS.has(s.context), 'invalid-read');
  check(s.bank === (s.context === 'system' ? 'user' : s.context), 'invalid-read');
  check(['frame', 'time'].every(k => integer(s[k], 0, Number.MAX_SAFE_INTEGER)), 'invalid-read');
  check(integer(s.cycles, -0x80000000, 0x7fffffff) && u32(s.timingClock), 'invalid-read');
  check(['halted', 'dma', 'earlyExit'].every(k => boolean(s[k])), 'invalid-read');
}

function condition(code, f) {
  const { N, Z, C, V } = f;
  return [Z, !Z, C, !C, N, !N, V, !V, C && !Z, !C || Z,
    N === V, N !== V, !Z && N === V, Z || N !== V, true, false][code];
}
const conditionNames = ['eq', 'ne', 'cs', 'cc', 'mi', 'pl', 'vs', 'vc', 'hi', 'ls', 'ge', 'lt', 'gt', 'le', 'always'];

/** A private scripted CPU, deliberately incapable of loading or stepping a ROM. */
export class FakeConditionCore {
  #state; #operations; #revision = 0; #nonreturning = false;
  #keys = []; #keyHistory = [];
  constructor({ state, operations }) {
    validateState(state);
    check(Array.isArray(operations), 'schema-invalid');
    this.#state = copy(state);
    this.#operations = copy(operations);
  }
  snapshot() { return copy(this.#state); }
  done() { return this.#operations.length === 0; }
  dueEvent() { return this.#operations[0]?.type === 'event'; }
  interposedEvent() { return this.#operations[0]?.type === 'interpose'; }
  capture() { return { state: this.snapshot(), revision: this.#revision }; }
  setKeys(keys) {
    check(Array.isArray(keys) && keys.length <= 10 && new Set(keys).size === keys.length);
    check(keys.every(key => ['A', 'B', 'SELECT', 'START', 'RIGHT', 'LEFT', 'UP', 'DOWN', 'R', 'L'].includes(key)));
    this.#keys = [...keys];
    this.#keyHistory.push({ frame: this.#state.frame, keys: [...keys] });
  }
  keyHistory() { return copy(this.#keyHistory); }
  #apply(after = {}) {
    check(after && typeof after === 'object' && !Array.isArray(after), 'invalid-read');
    const next = { ...this.#state, ...copy(after) };
    validateState(next);
    check(next.frame >= this.#state.frame && next.time >= this.#state.time, 'step-uncertain');
    this.#state = next;
    this.#revision += 1;
  }
  serviceEvent() {
    const operation = this.#operations.shift();
    check(operation?.type === 'event', 'step-uncertain');
    const before = this.snapshot();
    if (operation.returns === false) {
      // The fake records a non-returning call; it never invokes unbounded code.
      this.#nonreturning = true;
      return { returned: false };
    }
    check(operation.returns === undefined || operation.returns === true, 'step-uncertain');
    this.#apply(operation.after);
    return { returned: true, before, after: this.snapshot(), irq: operation.irq ?? null };
  }
  execute(ticket) {
    check(!this.#nonreturning && ticket.revision === this.#revision, 'step-uncertain');
    const operation = this.#operations.shift();
    if (operation?.type === 'interpose') {
      check(this.dueEvent(), 'step-uncertain');
      this.#revision += 1;
      return { invalidated: true };
    }
    check(operation?.type === 'instruction', 'step-uncertain');
    const before = this.snapshot();
    this.#apply(operation.after);
    return { invalidated: false, before, after: this.snapshot(),
      executions: operation.executions ?? 1, effects: operation.effects ?? [],
      process: operation.process ?? null, irq: operation.irq ?? null };
  }
}

/**
 * Stateful synthetic witness. Public results have no private machine fields.
 * Limits may be LOWERED for fast negative tests; reviewed caps cannot be raised.
 * poolBase/poolStride are synthetic alignment fixtures, not game addresses.
 */
export class ConditionScheduleKernel {
  #core; #anchors; #limits; #deadline; #watchdog; #initial;
  #counts = { events: 0, instructions: 0, frames: 0, invocations: 0, lifetimes: 0, relevant: 0 };
  #timeline = []; #factCount = 0; #stack = []; #exceptions = [];
  #records = []; #live = new Map(); #identities = new Set(); #poolBase; #poolStride;
  #queue = null; #pendingBuild = null; #generations = { expiry: 0, terrain: 0, poison: 0 };
  #expected; #expectedIndex = 0; #error = null; #finished = false;
  constructor({ core, anchors, census = [], limits = {}, deadline = 1_800_000,
    cycleWatchdog = 0x10000000, poolBase = 0x1000, poolStride = 0x6c,
    expectedAnchors = null }) {
    check(core instanceof FakeConditionCore);
    this.#core = core;
    this.#initial = core.snapshot();
    this.#limits = { ...CONDITION_KERNEL_LIMITS };
    for (const [key, value] of Object.entries(limits)) {
      check(Object.hasOwn(this.#limits, key) && integer(value, 0, this.#limits[key]));
      this.#limits[key] = value;
    }
    check(integer(deadline, 1, Number.MAX_SAFE_INTEGER));
    check(integer(cycleWatchdog, 1, 0xffffffff));
    check(u32(poolBase) && integer(poolStride, 1, 0x10000) && poolBase + poolStride * 64 <= 0xffffffff);
    this.#deadline = deadline; this.#watchdog = cycleWatchdog;
    this.#poolBase = poolBase; this.#poolStride = poolStride;
    check(Array.isArray(anchors) && anchors.length <= 256, 'source-anchor');
    this.#anchors = new Map();
    const ids = new Set();
    for (const a of anchors) {
      const keys = ['id', 'hook', 'edge', 'mode', 'address', 'opcode', 'predicate', 'requiresTaken'];
      if (a.edge === 'tail-transfer') keys.push('targetHook', 'targetAddress', 'targetMode');
      exact(a, keys, 'source-anchor');
      check(integer(a.id, 1, 256) && !ids.has(a.id) && HOOKS.has(a.hook), 'source-anchor');
      check(['observe', 'enter', 'return', 'tail-transfer', 'abnormal-exit'].includes(a.edge), 'source-anchor');
      check(MODES.has(a.mode) && u32(a.address) && a.address % (a.mode === 'thumb' ? 2 : 4) === 0, 'source-anchor');
      check(u32(a.opcode) && (a.mode !== 'thumb' || a.opcode <= 0xffff), 'source-anchor');
      check(PREDICATES.has(a.predicate) && boolean(a.requiresTaken), 'source-anchor');
      if (a.edge === 'tail-transfer') check(HOOKS.has(a.targetHook) && MODES.has(a.targetMode) && u32(a.targetAddress), 'source-anchor');
      const key = `${a.mode}:${a.address}`;
      check(!this.#anchors.has(key), 'source-anchor');
      this.#anchors.set(key, copy(a)); ids.add(a.id);
    }
    check(expectedAnchors === null || (Array.isArray(expectedAnchors) && expectedAnchors.every(id => ids.has(id))), 'source-anchor');
    this.#expected = expectedAnchors === null ? null : [...expectedAnchors];
    this.#census(census);
  }
  #frame() { return this.#core.snapshot().frame - this.#initial.frame; }
  #emit(payload, frame = this.#frame()) {
    check(this.#factCount < this.#limits.facts, 'fact-budget');
    this.#timeline.push({ frame, payload: copy(payload) });
    this.#factCount += 1;
  }
  #slot(location) {
    check(u32(location) && location >= this.#poolBase, 'invalid-read');
    const offset = location - this.#poolBase;
    check(offset % this.#poolStride === 0 && offset / this.#poolStride < 64, 'invalid-read');
    return offset / this.#poolStride;
  }
  #reference(ref) {
    exact(ref, ['address', 'identity'], 'origin-unresolved');
    check(integer(ref.identity, 1, Number.MAX_SAFE_INTEGER), 'origin-unresolved');
    return this.#slot(ref.address);
  }
  #newRecord(ref, origin, parent, frame) {
    const slot = this.#reference(ref);
    check(!this.#live.has(slot) && !this.#identities.has(ref.identity), 'origin-unresolved');
    check(this.#records.length < this.#limits.lifetimes, 'process-budget');
    const record = { token: this.#records.length + 1, identity: ref.identity,
      slot, origin, parent, frame, relevant: false, ended: false, classification: null, lock: null, sleep: null, parentReleased: false };
    this.#records.push(record); this.#live.set(slot, record); this.#identities.add(ref.identity);
    this.#counts.lifetimes += 1;
    this.#timeline.push({ origin: record });
    return record;
  }
  #parent(parent, allowUnresolved = false) {
    check(parent && typeof parent === 'object', 'origin-unresolved');
    if (parent.kind === 'root-tree') {
      exact(parent, ['kind', 'tree'], 'origin-unresolved');
      check(integer(parent.tree, 0, 7), 'origin-unresolved');
      return copy(parent);
    }
    if (parent.kind === 'process') {
      exact(parent, ['kind', 'ref'], 'origin-unresolved');
      const record = this.#lookup(parent.ref, false);
      return { kind: 'process', record };
    }
    check(allowUnresolved && parent.kind === 'unresolved', 'origin-unresolved');
    exact(parent, ['kind'], 'origin-unresolved');
    return { kind: 'unresolved' };
  }
  #census(census) {
    check(Array.isArray(census) && census.length <= 64, 'process-budget');
    const ordered = [...census].sort((a, b) => a.ref.address - b.ref.address);
    const items = new Map();
    for (const item of ordered) {
      exact(item, ['ref', 'parent']);
      const slot = this.#reference(item.ref);
      check(!items.has(slot), 'origin-unresolved'); items.set(slot, item);
    }
    const visiting = new Set(); const visited = new Set();
    const visit = (item) => {
      const slot = this.#reference(item.ref);
      if (visited.has(slot)) return;
      check(!visiting.has(slot), 'origin-unresolved'); visiting.add(slot);
      if (item.parent?.kind === 'process') {
        exact(item.parent, ['kind', 'ref'], 'origin-unresolved');
        const parent = items.get(this.#reference(item.parent.ref));
        check(parent && parent.ref.identity === item.parent.ref.identity, 'origin-unresolved');
        visit(parent);
      }
      // A census is simultaneous, not a fabricated birth chronology. Assign
      // deterministic parent-first tokens, using pool order among peers.
      this.#newRecord(item.ref, 'initial-census', this.#parent(item.parent), 0);
      visiting.delete(slot); visited.add(slot);
    };
    for (const item of ordered) visit(item);
  }
  #lookup(ref, unresolved = true) {
    const slot = this.#reference(ref);
    const record = this.#live.get(slot);
    if (record) {
      check(record.identity === ref.identity, 'origin-unresolved');
      return record;
    }
    check(unresolved, 'origin-unresolved');
    return this.#newRecord(ref, 'unresolved', { kind: 'unresolved' }, this.#frame());
  }
  #ancestry(record) {
    const seen = new Set(); const result = [];
    let current = record;
    while (current) {
      check(!seen.has(current.token) && seen.size < 64, 'origin-unresolved');
      seen.add(current.token); result.push(current);
      check(current.parent !== null, 'origin-unresolved');
      current = current.parent.kind === 'process' ? current.parent.record : null;
    }
    return result;
  }
  #relevant(record) {
    const ancestry = this.#ancestry(record);
    const added = ancestry.filter(r => !r.relevant);
    check(this.#counts.relevant + added.length <= this.#limits.relevant, 'process-budget');
    check(this.#factCount + added.length <= this.#limits.facts, 'fact-budget');
    for (const r of added) { r.relevant = true; this.#counts.relevant += 1; this.#factCount += 1; }
    check(ancestry.every(r => r.origin !== 'unresolved' && r.parent.kind !== 'unresolved'), 'origin-unresolved');
  }
  #process(ref) {
    if (ref === null) return null;
    const r = this.#lookup(ref); this.#relevant(r); return r;
  }
  #boundary(s) {
    const a = this.#anchors.get(`${s.mode}:${address(s)}`);
    if (!a) {
      check(![...this.#anchors.values()].some(anchor => anchor.address === address(s)), 'source-anchor');
      return null;
    }
    check(s.opcode === a.opcode, 'source-anchor');
    const thumbBranch = s.mode === 'thumb' && (s.opcode & 0xf000) === 0xd000 && ((s.opcode >>> 8) & 15) < 14;
    const armCondition = s.mode === 'arm' ? s.opcode >>> 28 : 14;
    check(condition(armCondition, s.cpsr), 'anchor-condition');
    const branchTaken = thumbBranch ? condition((s.opcode >>> 8) & 15, s.cpsr) : true;
    check(!a.requiresTaken || branchTaken, 'anchor-condition');
    check(condition(conditionNames.indexOf(a.predicate), s.cpsr), 'anchor-condition');
    return a;
  }
  #context(s) { return { bank: s.bank, context: s.context, sp: s.sp, mode: s.mode, address: address(s) }; }
  #sameContext(actual, expected) { return Object.keys(expected).every(k => actual[k] === expected[k]); }
  #prepareIrq(event, depth = this.#stack.length) {
    const { before, after, irq } = event;
    if (irq === 'enter') {
      check(after.context === 'irq' && after.bank === 'irq' && before.context !== 'irq', 'invocation-mismatch');
      check(this.#exceptions.length < this.#limits.depth, 'invocation-budget');
      return () => this.#exceptions.push({ context: this.#context(before), depth });
    } else if (irq === 'return') {
      const saved = this.#exceptions.at(-1);
      check(saved && before.context === 'irq' && depth === saved.depth, 'invocation-mismatch');
      check(this.#sameContext(this.#context(after), saved.context), 'invocation-mismatch');
      return () => this.#exceptions.pop();
    } else {
      check(irq === null && before.bank === after.bank && before.context === after.context, 'invocation-mismatch');
    }
  }
  #matchesTailEntry(a) {
    const top = this.#stack.at(-1), minimum = this.#exceptions.at(-1)?.depth ?? 0;
    return this.#stack.length > minimum && top?.tailEntry && top.hook === a.hook &&
      top.tailEntry.address === a.address && top.tailEntry.mode === a.mode;
  }
  #invoke(a, receipt) {
    if (a.edge === 'observe') return;
    const current = this.#stack.at(-1);
    const closing = ['return', 'abnormal-exit'].includes(a.edge);
    // Closing edges belong to the retained invocation, never a reused slot.
    let record;
    if (closing) {
      record = current?.record ?? null;
      if (record) {
        check(receipt.process !== null, 'invocation-mismatch');
        check(this.#reference(receipt.process) === record.slot && receipt.process.identity === record.identity, 'invocation-mismatch');
      } else check(receipt.process === null, 'invocation-mismatch');
    } else {
      check(!current?.record?.ended, 'origin-unresolved');
      record = this.#process(receipt.process);
    }
    const process = record?.token ?? null;
    const minimum = this.#exceptions.at(-1)?.depth ?? 0;
    if (a.edge === 'enter') {
      const transferred = this.#stack.at(-1);
      if (this.#matchesTailEntry(a)) {
        check(transferred.process === process, 'invocation-mismatch');
        // The target's entry instruction still executes and may have effects,
        // but the reviewed transfer already named this same invocation.
        transferred.tailEntry = null;
        if (Object.hasOwn(BUILDER_OWNERS, a.hook)) transferred.build = this.#startBuild(BUILDER_OWNERS[a.hook]);
        return;
      }
      check(this.#stack.length < this.#limits.depth && this.#counts.invocations < this.#limits.invocations, 'invocation-budget');
      const s = receipt.before;
      const target = { bank: s.bank, context: s.context, sp: s.sp,
        mode: (s.lr & 1) ? 'thumb' : 'arm', address: (s.lr & ~1) >>> 0 };
      check(target.address % (target.mode === 'thumb' ? 2 : 4) === 0, 'invocation-mismatch');
      const token = this.#counts.invocations + 1;
      this.#emit({ kind: 'invoke', hook: a.hook, invocation: token, process, edge: a.edge });
      const invocation = { token, hook: a.hook, process, record, target };
      this.#stack.push(invocation);
      this.#counts.invocations += 1;
      if (Object.hasOwn(BUILDER_OWNERS, a.hook)) invocation.build = this.#startBuild(BUILDER_OWNERS[a.hook]);
      return;
    }
    const top = this.#stack.at(-1);
    check(this.#stack.length > minimum && top?.hook === a.hook && top.process === process, 'invocation-mismatch');
    check(!top.tailEntry, 'invocation-mismatch');
    check(!top.build || top.build.built, 'queue-mismatch');
    if (a.edge === 'return') {
      const context = this.#context(receipt.after);
      const candidates = this.#stack.slice(minimum).filter(item => this.#sameContext(context, item.target));
      check(candidates.length === 1 && candidates[0] === top, 'invocation-mismatch');
    }
    if (a.edge === 'tail-transfer') {
      check(!top.record?.ended, 'origin-unresolved');
      check(receipt.after.mode === a.targetMode && address(receipt.after) === a.targetAddress, 'invocation-mismatch');
      check(receipt.before.bank === receipt.after.bank && receipt.before.context === receipt.after.context, 'invocation-mismatch');
      const target = [...this.#anchors.values()].find(target => target.hook === a.targetHook && target.mode === a.targetMode && target.address === a.targetAddress);
      check(target, 'source-anchor');
      return () => {
        check(!top.record?.ended, 'origin-unresolved');
        this.#emit({ kind: 'invoke', hook: a.hook, invocation: top.token, process, edge: a.edge, targetHook: a.targetHook });
        top.hook = a.targetHook;
        top.tailEntry = target.edge === 'enter' ? { address: target.address, mode: target.mode } : null;
      };
    } else {
      // Effects on the executed closing instruction still belong to this
      // frame. Publish them before its closing edge and only then expose outer.
      return () => {
        this.#emit({ kind: 'invoke', hook: a.hook, invocation: top.token, process, edge: a.edge });
        this.#stack.pop();
      };
    }
  }
  #startBuild(owner) {
    check(OWNERS.has(owner) && this.#pendingBuild === null && this.#generations[owner] < 8, 'queue-mismatch');
    const generation = this.#generations[owner] + 1;
    this.#generations[owner] = generation;
    // Invalidate at reset/start, not only when the eventual output is sampled.
    // No new public fact kind is introduced by this private boundary state.
    this.#queue = null;
    this.#pendingBuild = { owner, generation, built: false };
    return this.#pendingBuild;
  }
  #effect(a, effect) {
    check(effect && typeof effect === 'object' && !Array.isArray(effect));
    const actor = this.#stack.at(-1);
    const ended = actor?.record?.ended ? actor.record : null;
    if (ended) {
      // Only this ended child's existing teardown may release its living
      // parent's already-known lock. Nothing here infers a lock or resume.
      check(effect.kind === 'process-change' && effect.change === 'lock', 'origin-unresolved');
      const parent = ended.parent.kind === 'process' ? ended.parent.record : null;
      check(actor.hook === 'teardown' && a.hook === 'teardown' && parent && !parent.ended &&
        !ended.parentReleased && this.#reference(effect.ref) === parent.slot && effect.ref.identity === parent.identity &&
        parent.lock !== null && parent.lock === effect.before && effect.before > 0 && effect.after === effect.before - 1, 'unknown-blocker');
    }
    if (effect.kind === 'create') {
      exact(effect, ['kind', 'ref', 'parent']);
      check(a.hook === 'spawn-linked', 'source-anchor');
      this.#newRecord(effect.ref, 'witnessed', this.#parent(effect.parent), this.#frame());
    } else if (effect.kind === 'classify') {
      exact(effect, ['kind', 'ref', 'classification']);
      check(CLASS_HOOKS[effect.classification]?.has(a.hook), 'source-anchor');
      const record = this.#process(effect.ref);
      check(record.classification === null || record.classification === effect.classification, 'origin-unresolved');
      record.classification = effect.classification;
    } else if (effect.kind === 'process-change') {
      const keys = ['kind', 'ref', 'change'];
      if (['lock', 'sleep'].includes(effect.change)) keys.push('before', 'after');
      if (effect.change === 'resumed') keys.push('hook');
      exact(effect, keys);
      const record = this.#process(effect.ref);
      let payload = { kind: effect.kind, token: record.token, change: effect.change };
      if (effect.change === 'ended') {
        check(a.hook === 'teardown', 'source-anchor');
        record.ended = true;
        check(this.#live.get(record.slot) === record, 'origin-unresolved');
        this.#live.delete(record.slot);
      } else if (effect.change === 'lock' || effect.change === 'sleep') {
        const range = effect.change === 'lock' ? [0, 255] : [-32768, 32767];
        check(integer(effect.before, ...range) && integer(effect.after, ...range), 'invalid-read');
        check(record[effect.change] === null || record[effect.change] === effect.before, 'unknown-blocker');
        payload = { ...payload, before: effect.before, after: effect.after };
      } else if (effect.change === 'resumed') {
        check(effect.hook === a.hook && HOOKS.has(effect.hook), 'source-anchor');
        const invocation = this.#stack.at(-1);
        check(record.lock === 0 && (record.sleep === null || record.sleep <= 0) &&
          invocation?.hook === effect.hook && invocation.process === record.token, 'unknown-blocker');
        payload.hook = effect.hook;
      } else fail('schema-invalid');
      this.#emit(payload);
      if (effect.change === 'lock' || effect.change === 'sleep') record[effect.change] = effect.after;
      if (ended) ended.parentReleased = true;
    } else if (effect.kind === 'queue-reset') {
      exact(effect, ['kind', 'owner']);
      check(BUILDER_OWNERS[a.hook] === effect.owner || (effect.owner === 'expiry' && a.hook === 'expiry-init'), 'source-anchor');
      this.#startBuild(effect.owner);
    } else if (effect.kind === 'queue-built') {
      exact(effect, ['kind', 'owner', 'entries']);
      const { owner, entries } = effect;
      check(OWNERS.has(owner), 'queue-mismatch');
      const buildHooks = { expiry: ['countdown', 'expiry-init'], terrain: ['terrain-build'], poison: ['poison-build'] };
      check(buildHooks[owner].includes(a.hook), 'source-anchor');
      check(Array.isArray(entries) && entries.length <= 8, 'queue-mismatch');
      for (const entry of entries) {
        exact(entry, ['slot', 'kind', 'amount'], 'queue-mismatch');
        check(integer(entry.slot, 1, 4), 'queue-mismatch');
        const allowed = owner === 'terrain' ? ['heal', 'cure'] : [owner];
        check(allowed.includes(entry.kind), 'queue-mismatch');
        check(entry.kind === 'expiry' ? entry.amount === 0 : entry.kind === 'cure' ? entry.amount === -1 :
          entry.kind === 'heal' ? integer(entry.amount, 0, 127) : integer(entry.amount, 1, 3), 'queue-mismatch');
      }
      const pending = this.#pendingBuild ?? this.#startBuild(owner);
      check(pending.owner === owner, 'queue-mismatch');
      const generation = pending.generation;
      this.#emit({ kind: effect.kind, owner, generation, entries });
      pending.built = true; this.#pendingBuild = null;
      this.#queue = { owner, generation, entries: copy(entries), cursor: null, process: null };
    } else if (effect.kind === 'queue-cursor') {
      exact(effect, ['kind', 'owner', 'generation', 'ref', 'index']);
      const record = this.#process(effect.ref);
      const q = this.#queue;
      check(q && effect.owner === q.owner && effect.generation === q.generation, 'queue-mismatch');
      check(CLASS_HOOKS[effect.owner]?.has(a.hook), 'source-anchor');
      check(record.classification === effect.owner && integer(effect.index, 0, q.entries.length), 'queue-mismatch');
      check(q.cursor === null ? effect.index === 0 : effect.index >= q.cursor && effect.index <= q.cursor + 1, 'queue-mismatch');
      check(q.process === null || q.process === record.token, 'queue-mismatch');
      this.#emit({ kind: effect.kind, owner: q.owner, generation: q.generation, process: record.token, index: effect.index });
      q.cursor = effect.index; q.process = record.token;
    } else fail('schema-invalid');
  }
  #bounds() {
    const s = this.#core.snapshot();
    this.#counts.frames = s.frame - this.#initial.frame;
    check(this.#counts.frames <= this.#limits.frames, 'frame-budget');
    check(s.time - this.#initial.time < this.#deadline, 'deadline');
  }
  #watchdogCrossed(start) {
    // Raw CPU cycles may reset. Timing subtraction alone wraps as uint32;
    // synthetic deadline time remains separately monotonic in #bounds.
    return ((this.#core.snapshot().timingClock - start.timingClock) >>> 0) >= this.#watchdog;
  }
  #endpoint(start) {
    const s = this.#core.snapshot();
    check(s.frame <= start.frame + 1, 'step-uncertain');
    return s.frame !== start.frame || this.#watchdogCrossed(start);
  }
  /** Run one runFrame-like endpoint, checking after EVERY event service. */
  runFrame() {
    if (this.#error || this.#finished) return this.result();
    const start = this.#core.snapshot();
    let needsService = false;
    try {
      this.#bounds();
      check(!start.earlyExit || this.#core.dueEvent(), 'step-uncertain');
      while (!this.#core.done()) {
        if (this.#core.dueEvent()) {
          check(this.#counts.events < this.#limits.events, 'event-budget');
          this.#counts.events += 1;
          const event = this.#core.serviceEvent();
          check(event.returned, 'deadline');
          check(!event.after.earlyExit, 'step-uncertain');
          this.#prepareIrq(event)?.();
          this.#bounds();
          if (this.#endpoint(start)) return this.result();
          needsService = false;
          continue;
        }
        const ticket = this.#core.capture();
        check(!ticket.state.halted && !ticket.state.dma && !ticket.state.earlyExit, 'step-uncertain');
        // Capture the private boundary now, but do not fail or publish a stale
        // candidate if a newly due event prevents this instruction executing.
        check(this.#core.interposedEvent() || this.#counts.instructions < this.#limits.instructions, 'instruction-budget');
        const receipt = this.#core.execute(ticket);
        if (receipt.invalidated) continue;
        check(receipt.executions === 1, 'step-uncertain');
        this.#counts.instructions += 1;
        this.#bounds();
        // Video frame transitions are event-service effects, not fabricated
        // instruction progress. An exception return may be an instruction.
        check(receipt.after.frame === receipt.before.frame && !receipt.after.earlyExit, 'step-uncertain');
        check(receipt.irq !== 'enter', 'invocation-mismatch');
        const candidate = this.#boundary(ticket.state);
        check(Array.isArray(receipt.effects), 'schema-invalid');
        // Validate the entire receipt's exception transition before publishing
        // candidate facts or effects. Keep the old exception stack until normal
        // invocation checks finish, so suspended frames cannot return early.
        const depthChange = candidate?.edge === 'enter' ? (this.#matchesTailEntry(candidate) ? 0 : 1) :
          ['return', 'abnormal-exit'].includes(candidate?.edge) ? -1 : 0;
        const commitIrq = this.#prepareIrq(receipt, this.#stack.length + depthChange);
        if (candidate) {
          if (this.#expected !== null) {
            check(this.#expected[this.#expectedIndex] === candidate.id, 'source-anchor');
            this.#expectedIndex += 1;
          }
          const close = this.#invoke(candidate, receipt);
          if (candidate.edge === 'observe' && receipt.effects.length && receipt.process !== null) {
            const actor = this.#stack.at(-1)?.record;
            if (actor?.ended) check(this.#reference(receipt.process) === actor.slot && receipt.process.identity === actor.identity, 'invocation-mismatch');
            else this.#process(receipt.process);
          }
          for (const effect of receipt.effects) this.#effect(candidate, effect);
          close?.();
        } else check(receipt.effects.length === 0 && receipt.process === null, 'source-anchor');
        commitIrq?.();
        // An instruction-time crossing is not an original-style endpoint.
        // Reach a validated service return within the independent safety caps;
        // fake tape exhaustion cannot substitute for that returning boundary.
        needsService ||= this.#watchdogCrossed(start);
      }
      check(!needsService, 'step-uncertain');
    } catch (error) { this.#error = error instanceof ModelFailure && ERROR_CODES.has(error.code) ? error.code : 'step-uncertain'; }
    return this.result();
  }
  /** Fake input grouping only: keys once, exactly n frame calls, release once. */
  runCommands(commands) {
    if (this.#error || this.#finished) return this.result();
    try {
      check(Array.isArray(commands) && commands.length <= this.#limits.frames + 1);
      for (const command of commands) {
        exact(command, ['keys', 'frames']);
        check(integer(command.frames, 0, this.#limits.frames), 'frame-budget');
        this.#core.setKeys(command.keys);
        try {
          for (let i = 0; i < command.frames; i += 1) {
            const before = this.#core.snapshot();
            this.runFrame();
            if (this.#error) break;
            check(this.#core.snapshot().frame === before.frame + 1, 'step-uncertain');
          }
        } finally { this.#core.setKeys([]); }
        if (this.#error) break;
      }
    } catch (error) { this.#error = error instanceof ModelFailure && ERROR_CODES.has(error.code) ? error.code : 'step-uncertain'; }
    return this.result();
  }
  /** Finish only after the fake tape and all tracked execution scopes end. */
  finish() {
    if (!this.#error) {
      try {
        check(this.#core.done() && this.#stack.length === 0 && this.#exceptions.length === 0, 'invocation-mismatch');
        check(this.#pendingBuild === null, 'queue-mismatch');
        check(this.#expected === null || this.#expectedIndex === this.#expected.length, 'source-anchor');
        check(!this.#core.snapshot().earlyExit, 'step-uncertain');
        this.#bounds(); this.#finished = true;
      } catch (error) { this.#error = error instanceof ModelFailure ? error.code : 'step-uncertain'; }
    }
    return this.result();
  }
  result() {
    const facts = [];
    for (const item of this.#timeline) {
      if (item.origin) {
        const r = item.origin;
        if (!r.relevant) continue;
        const parent = r.parent.kind === 'process' ? { kind: 'process', token: r.parent.record.token } : copy(r.parent);
        facts.push({ sequence: facts.length + 1, frame: r.frame, kind: 'process-origin', token: r.token, origin: r.origin, parent });
      } else facts.push({ sequence: facts.length + 1, frame: item.frame, ...copy(item.payload) });
    }
    return { status: this.#error ? 'partial' : this.#finished ? 'finished' : 'running',
      error: this.#error, facts, counters: { ...this.#counts } };
  }
}

/** Convenience runner. Errors, including hostile exception messages, stay finite. */
export function runFakeConditionWitness(options) {
  let kernel;
  try {
    kernel = new ConditionScheduleKernel(options);
    while (!options.core.done() && kernel.result().status === 'running') kernel.runFrame();
    return kernel.finish();
  } catch (error) {
    return { status: 'partial', error: error instanceof ModelFailure && ERROR_CODES.has(error.code) ? error.code : 'step-uncertain',
      facts: [], counters: { events: 0, instructions: 0, frames: 0, invocations: 0, lifetimes: 0, relevant: 0 } };
  }
}
