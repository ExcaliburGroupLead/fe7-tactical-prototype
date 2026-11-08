import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {chmodSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {BASELINE_PATH, FORCE_PATH, documentationPath, observationDecision, safeDiff} from './ci-observation-gate.mjs';

const repo = 'Example/private-game';
const sha = 'a'.repeat(40);
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'reference-ci-gate-'));
  t.after(() => rmSync(cwd, {recursive: true, force: true}));
  const git = (...args) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args],
    {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
  git('init', '-b', 'main');
  git('config', 'user.name', 'CI gate fixture');
  git('config', 'user.email', 'ci-gate@example.invalid');
  const put = (path, value = 'fixture\n') => { mkdirSync(dirname(join(cwd, path)), {recursive: true}); writeFileSync(join(cwd, path), value); };
  const commit = (path, value) => {
    put(path, value); git('add', '--', path); git('commit', '-m', 'fixture'); return git('rev-parse', 'HEAD');
  };
  const base = commit('README.md', 'base\n');
  commit(FORCE_PATH, 'initial full request\n');
  const acceptedHead = commit('src/engine.ts', 'accepted implementation\n');
  const baseline = {schemaVersion: 1, acceptedHead, acceptedBase: base, acceptedRun: '12345'};
  const before = commit(BASELINE_PATH, JSON.stringify(baseline));
  const head = commit('docs/status.md', 'docs update\n');
  function eventAt(target = git('rev-parse', 'HEAD'), options = {}) {
    const checkoutSha = git('commit-tree', `${target}^{tree}`, '-p', base, '-p', target, '-m', 'synthetic merge');
    git('checkout', '--detach', checkoutSha);
    const event = {action: 'synchronize', before, after: target, repository: {full_name: repo, private: true},
      pull_request: {head: {sha: target, repo: {full_name: repo}}, base: {sha: base, repo: {full_name: repo}}}};
    return {eventName: 'pull_request', event, repository: repo, checkoutSha, runAttempt: '1', baseline, cwd, ...options};
  }
  return {cwd, git, put, commit, base, acceptedHead, before, head, baseline, eventAt};
}

const isFull = args => assert.equal(observationDecision(args).runObservations, true);
const isSkip = args => assert.deepEqual(observationDecision(args), {
  runObservations: false, reason: 'documentation-only-no-new-reference-acceptance',
});

test('docs-only synchronize skips only against a pinned accepted head and base', t => {
  const f = fixture(t); isSkip(f.eventAt());
});
test('multiple consecutive documentation commits are eligible', t => {
  const f = fixture(t); f.commit('docs/reference/facts.md', 'notes\n'); f.commit('MEMORY.md', 'checkpoint\n'); isSkip(f.eventAt());
});
test('a new baseline is permitted in cumulative parity, but its own event runs full', t => {
  const f = fixture(t); const a = f.eventAt(); a.event.before = f.acceptedHead; isFull(a);
});
for (const path of ['src/engine.ts', 'tests/rules/engine.test.ts', '.github/workflows/reference-mechanics.yml',
  'tools/reference/observe-fe7.mjs', 'tools/reference/ci-observation-gate.mjs', 'tools/reference/ci-observation-gate.test.mjs',
  'tools/reference/build.mjs', 'tools/reference/mgba-driver.c',
  'tools/reference/promotion-reference.mjs', 'tools/reference/promotion-report.mjs',
  'tools/reference/promotion-report.test.mjs', 'tools/reference/observe-fe7-promotion.mjs', 'tools/reference/give-report.mjs', 'tools/reference/observe-fe7-give.mjs', 'reference-roms/fe7-us.gba',
  'package-lock.json', 'package.json', 'docs/reference/observations.json', 'docs/release/README.md',
  'assets/NOTICE.md', '.gitattributes', FORCE_PATH]) {
  test(`any change to ${path} requires full observations`, t => {
    const f = fixture(t); f.commit(path, 'changed\n'); isFull(f.eventAt());
  });
}
test('cumulative baseline parity catches relevant changes before this docs-only event', t => {
  const f = fixture(t); const changed = f.commit('src/engine.ts', 'new engine\n');
  f.commit('docs/status.md', 'later docs\n'); const a = f.eventAt(); a.event.before = changed; isFull(a);
});
test('an intermediate code edit and revert in a multi-commit push still run full', t => {
  const f = fixture(t); f.commit('src/engine.ts', 'temporary\n'); f.commit('src/engine.ts', 'accepted implementation\n');
  f.commit('docs/status.md', 'later docs\n'); isFull(f.eventAt());
});
test('intermediate force-marker edit and revert still require full', t => {
  const f = fixture(t); f.commit(FORCE_PATH, 'force exact-head final\n'); f.commit(FORCE_PATH, 'initial full request\n'); isFull(f.eventAt());
});
test('baseline edit in the current event requires full even though cumulative parity permits it', t => {
  const f = fixture(t); f.commit(BASELINE_PATH, JSON.stringify({...f.baseline, acceptedRun: '99999'})); isFull(f.eventAt());
});
test('base movement or retargeting cannot be hidden by head-only documentation changes', t => {
  const f = fixture(t); const a = f.eventAt(); a.event.pull_request.base.sha = f.before; isFull(a);
});
for (const [name, patch] of [
  ['missing before', a => delete a.event.before],
  ['zero before', a => a.event.before = '0'.repeat(40)],
  ['malformed before', a => a.event.before = '--help'],
  ['unknown before object', a => a.event.before = sha],
  ['missing accepted history', a => a.baseline = {...a.baseline, acceptedHead: sha}],
  ['future accepted head', a => a.baseline = {...a.baseline, acceptedHead: a.event.pull_request.head.sha}],
  ['missing pull request', a => delete a.event.pull_request],
  ['mismatched after', a => a.event.after = sha],
  ['unknown event', a => a.eventName = 'push'],
  ['reopened PR', a => a.event.action = 'reopened'],
  ['opened PR', a => a.event.action = 'opened'],
  ['ready-for-review final request', a => a.event.action = 'ready_for_review'],
  ['edited or retargeted PR', a => a.event.action = 'edited'],
  ['manual dispatch', a => a.eventName = 'workflow_dispatch'],
  ['manual rerun', a => a.runAttempt = '2'],
  ['missing run attempt', a => delete a.runAttempt],
  ['disabled baseline', a => a.baseline = {...a.baseline, acceptedHead: null}],
  ['unknown baseline schema', a => a.baseline = {...a.baseline, schemaVersion: 2}],
  ['unknown baseline field', a => a.baseline = {...a.baseline, skipEverything: true}],
  ['missing run evidence', a => a.baseline = {...a.baseline, acceptedRun: null}],
  ['public repository', a => a.event.repository.private = false],
  ['fork head', a => a.event.pull_request.head.repo.full_name = 'Someone/fork'],
  ['unproved base repository', a => delete a.event.pull_request.base.repo],
  ['checkout mismatch', a => a.checkoutSha = a.event.pull_request.head.sha],
]) {
  test(`${name} fails toward full observations`, t => { const f = fixture(t); const a = f.eventAt(); patch(a); isFull(a); });
}
test('before can be absent from a shallow checkout without failing open', t => {
  const f = fixture(t); const a = f.eventAt();
  writeFileSync(join(f.cwd, '.git/shallow'), `${a.checkoutSha}\n${f.head}\n`); isFull(a);
});
test('force pushes from a non-ancestor and nonlinear merge histories run full', t => {
  const f = fixture(t); const other = f.git('commit-tree', `${f.base}^{tree}`, '-p', f.base, '-m', 'other branch');
  const a = f.eventAt(); a.event.before = other; isFull(a);
  const merged = f.git('commit-tree', `${f.head}^{tree}`, '-p', f.head, '-p', other, '-m', 'merge'); isFull(f.eventAt(merged));
});
test('docs symlinks and executable files cannot enter the safe path class', t => {
  const f = fixture(t); symlinkSync('../src/engine.ts', join(f.cwd, 'docs/linked.md'));
  f.git('add', '--', 'docs/linked.md'); f.git('commit', '-m', 'link'); isFull(f.eventAt());
});
test('executable Markdown documents require full', t => {
  const f = fixture(t); chmodSync(join(f.cwd, 'docs/status.md'), 0o755);
  f.git('add', '--', 'docs/status.md'); f.git('commit', '-m', 'executable'); isFull(f.eventAt());
});
test('blob revisions are not accepted as event history', t => {
  const f = fixture(t); const a = f.eventAt(); a.event.before = f.git('rev-parse', `${f.head}:README.md`); isFull(a);
});
test('a chain beyond the explicit event limit requires full', t => {
  const f = fixture(t); let current = f.head;
  for (let i = 0; i < 101; i++) current = f.git('commit-tree', `${f.head}^{tree}`, '-p', current, '-m', `bounded ${i}`);
  isFull(f.eventAt(current));
});
test('a verified new baseline can include an earlier force marker without self-reference', t => {
  const f = fixture(t); const acceptedHead = f.commit(FORCE_PATH, 'verified full final run\n');
  const baseline = {...f.baseline, acceptedHead, acceptedRun: '54321'};
  const before = f.commit(BASELINE_PATH, JSON.stringify(baseline));
  f.commit('docs/status.md', 'later notes\n');
  const a = f.eventAt(undefined, {baseline}); a.event.before = before; isSkip(a);
});
test('empty commits are not presumed to be docs-only final requests', t => {
  const f = fixture(t); f.git('commit', '--allow-empty', '-m', 'final'); isFull(f.eventAt());
});
test('an event missing after remains safe with proven head, history and merge parents', t => {
  const f = fixture(t); const a = f.eventAt(); delete a.event.after; isSkip(a);
});
test('renaming a code file to documentation still requires full', t => {
  const f = fixture(t); f.git('mv', 'src/engine.ts', 'docs/engine.md'); f.git('commit', '-m', 'rename'); isFull(f.eventAt());
});
test('documentation allowlist excludes evidence, packaged docs, strange paths and executable inputs', () => {
  for (const path of ['README.md', 'MEMORY.md', 'AGENTS.md', 'docs/status.md', 'docs/reference/a-b_1.md']) assert(documentationPath(path), path);
  for (const path of ['', 'docs/../src/engine.md', '/docs/file.md', 'docs//file.md', 'docs/file.md\ncode.js',
    'docs/file name.md', 'docs/é.md', 'docs/release/file.md', 'docs/README.MD', 'tools/reference/readme.md',
    'docs/facts.json', 'assets/notice.md', 'src/help.md', 'docs/a\\b.md']) assert(!documentationPath(path), path);
});
test('NUL parsing rejects malformed data, unsafe modes, unknown statuses and invalid UTF-8', () => {
  const raw = (path, meta = `:100644 100644 ${sha} ${sha} M`) => Buffer.from(`${meta}\0${path}\0`);
  assert(safeDiff(raw('docs/ok.md')));
  for (const bytes of [Buffer.from('not a diff'), raw('docs/bad\nfile.md'), raw('docs/a.md', `:120000 100644 ${sha} ${sha} T`),
    raw('docs/a.md', `:100755 100644 ${sha} ${sha} M`), raw('docs/a.md', `:160000 160000 ${sha} ${sha} M`),
    raw('docs/a.md', `:100644 100644 ${sha} ${sha} R100`), raw('docs/a.md', `:000000 000000 ${sha} ${sha} M`),
    Buffer.from([0xff, 0]), Buffer.alloc(4 * 1024 * 1024 + 1), Buffer.from('metadata\0path\0extra\0')]) assert(!safeDiff(bytes));
  assert(!safeDiff(raw(BASELINE_PATH)));
  assert(safeDiff(raw(BASELINE_PATH), {allowBaseline: true}));
  assert(!safeDiff(raw(FORCE_PATH), {allowBaseline: true}));
});
test('unreadable events and disabled baseline emit a visible full decision, not a skip', t => {
  const f = fixture(t); const output = join(f.cwd, 'output'), summary = join(f.cwd, 'summary');
  const script = resolve('tools/reference/ci-observation-gate.mjs');
  execFileSync(process.execPath, [script], {cwd: f.cwd, env: {...process.env, GITHUB_EVENT_PATH: join(f.cwd, 'missing'),
    GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary}});
  assert.match(readFileSync(output, 'utf8'), /^run-observations=true\nreason=event-or-baseline-unreadable\n$/);
  assert.match(readFileSync(summary, 'utf8'), /A skip is not reference acceptance/);
  assert.match(readFileSync(summary, 'utf8'), /requires all nine observation jobs/);
});
test('workflow keeps nine independent private jobs, read-only contents and active-run preservation', () => {
  const workflow = readFileSync('.github/workflows/reference-mechanics.yml', 'utf8');
  assert.match(workflow, /permissions:\n  contents: read\n/);
  assert.match(workflow, /cancel-in-progress: false/);
  assert.match(workflow, /types: \[opened, synchronize, reopened, ready_for_review\]/);
  assert.doesNotMatch(workflow.split('permissions:')[0], /paths:/);
  assert.equal((workflow.match(/    needs: validate-reports/g) ?? []).length, 9);
  assert.equal((workflow.match(/needs\.validate-reports\.outputs\.run-observations != 'false'/g) ?? []).length, 9);
  assert.equal((workflow.match(/github\.event\.repository\.private == true/g) ?? []).length, 10);
  assert.equal((workflow.match(/persist-credentials: false/g) ?? []).length, 10);
  assert.equal((workflow.match(/uses: actions\/upload-artifact@v4/g) ?? []).length, 9);
  assert.equal((workflow.match(/if-no-files-found: error/g) ?? []).length, 9);
  assert.equal((workflow.match(/retention-days: 3/g) ?? []).length, 9);
  assert.equal((workflow.match(/run: rm -rf \.local-reference\/fe7-us/g) ?? []).length, 9);
  assert.equal((workflow.match(/c735fdbb9e8abe19e0c6a44708df19acc962e204/g) ?? []).length, 9);
});
test('Give runs the documented pinned route and sanitizes only one bounded report, including partial output', async () => {
  const workflow = readFileSync('.github/workflows/reference-mechanics.yml', 'utf8');
  const give = workflow.split('  observe-give:\n')[1]?.split(/(?=^  [a-z][a-z-]+:\n)/m)[0];
  assert(give);
  for (const command of [
    'node --test tools/reference/give-report.test.mjs',
    'run: node tools/reference/build.mjs',
    'run: node tools/reference/observe-fe7.mjs reference-roms/fe7-us.gba',
    'run: node tools/reference/observe-fe7-give.mjs reference-roms/fe7-us.gba',
    'run: node tools/reference/give-report.mjs .local-reference/fe7-us/give-observations.json give-report/fe7-give-observations.json',
    "if: always() && hashFiles('.local-reference/fe7-us/give-observations.json') != ''",
    "if: always() && steps.sanitize-give.outcome == 'success'",
    'if: always()\n        run: rm -rf .local-reference/fe7-us give-report',
  ]) assert(give.includes(command), command);
  const {GIVE_MAX_REPORT_BYTES} = await import('./give-report.mjs');
  assert.equal(GIVE_MAX_REPORT_BYTES, 1024 * 1024);
  assert.match(readFileSync(FORCE_PATH, 'utf8'), /all nine observations/);
});

const OBSERVER_JOBS = ['observe', 'observe-progression', 'observe-conditions', 'observe-trade',
  'observe-progression-growth', 'observe-poison-boundaries', 'observe-staff', 'observe-give', 'observe-promotion'];
function assertPromotionWorkflow(workflow) {
  const jobs = workflow.split('\njobs:\n')[1]; assert(jobs);
  assert.deepEqual([...jobs.matchAll(/^  ([a-z][a-z-]*):$/gm)].map(m => m[1]), ['validate-reports', ...OBSERVER_JOBS]);
  assert.equal(workflow.split('\npermissions:\n')[1]?.split('\nconcurrency:')[0], '  contents: read');
  assert.equal((workflow.match(/permissions:/g) ?? []).length, 1);
  const promotion = jobs.split('  observe-promotion:\n')[1]; assert(promotion);
  // Exact executable/configuration allowlist. Only human-readable step labels
  // are ignored; any permission, command, condition, path or extra key fails.
  const executable = promotion.replace(/^      - name: [^\n]*\n/gm, '').trimEnd();
  assert.equal(executable, String.raw`    needs: validate-reports
    if: always() && github.event.repository.private == true && (github.event_name == 'workflow_dispatch' || github.event.pull_request.head.repo.full_name == github.repository) && needs.validate-reports.outputs.run-observations != 'false'
    runs-on: ubuntu-24.04
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
        run: |
          node --test tools/reference/promotion-report.test.mjs
          printf '%s  %s\n' c735fdbb9e8abe19e0c6a44708df19acc962e204 reference-roms/fe7-us.gba | sha1sum --check --strict
        run: node tools/reference/build.mjs
        run: node tools/reference/observe-fe7.mjs reference-roms/fe7-us.gba
        run: node tools/reference/observe-fe7-promotion.mjs reference-roms/fe7-us.gba
        id: sanitize-promotion
        if: always() && hashFiles('.local-reference/fe7-us/promotion-observations.json') != ''
        run: node tools/reference/promotion-report.mjs .local-reference/fe7-us/promotion-observations.json promotion-report/fe7-promotion-observations.json
        if: always() && steps.sanitize-promotion.outcome == 'success'
        uses: actions/upload-artifact@v4
        with:
          name: fe7-promotion-sanitized-observations
          path: promotion-report/fe7-promotion-observations.json
          retention-days: 3
          if-no-files-found: error
        if: always()
        run: rm -rf .local-reference/fe7-us promotion-report`);
}
test('promotion ninth job exactly allowlists its private pinned route, partial sanitizer, one artifact and cleanup', async () => {
  assertPromotionWorkflow(readFileSync('.github/workflows/reference-mechanics.yml', 'utf8'));
  const {PROMOTION_MAX_REPORT_BYTES, PROMOTION_REPORT_NAME} = await import('./promotion-report.mjs');
  assert.equal(PROMOTION_MAX_REPORT_BYTES, 262144);
  assert.equal(PROMOTION_REPORT_NAME, 'fe7-promotion-observations.json');
  assert.match(readFileSync('tools/reference/build.mjs', 'utf8'), /26b7884bc25a5933960f3cdcd98bac1ae14d42e2/);
});
test('promotion workflow contract rejects expanded access, unchecked outputs and partial-success masking', () => {
  const workflow = readFileSync('.github/workflows/reference-mechanics.yml', 'utf8');
  const marker = '  observe-promotion:\n', [prefix, job] = workflow.split(marker);
  for (const [before, after] of [
    ['needs: validate-reports', 'needs: observe-give'],
    ['github.event.repository.private == true', 'true'],
    ['github.event.pull_request.head.repo.full_name == github.repository', 'true'],
    ['persist-credentials: false', 'persist-credentials: true'],
    ["node-version: '22'", "node-version: '24'"],
    ["hashFiles('.local-reference/fe7-us/promotion-observations.json') != ''", 'true'],
    ["steps.sanitize-promotion.outcome == 'success'", "steps.sanitize-promotion.outcome != 'skipped'"],
    ['path: promotion-report/fe7-promotion-observations.json', 'path: promotion-report/**'],
    ['path: promotion-report/fe7-promotion-observations.json', 'path: |\n            promotion-report/fe7-promotion-observations.json\n            .local-reference/fe7-us'],
    ['retention-days: 3', 'retention-days: 90'],
    ['if-no-files-found: error', 'if-no-files-found: ignore'],
    ['timeout-minutes: 30', 'timeout-minutes: 30\n    continue-on-error: true'],
    ['steps:', 'permissions:\n      contents: write\n    steps:'],
    ['steps:', 'env:\n      RAW_SOURCE: secret\n    steps:'],
    ['steps:', 'steps:\n      - uses: actions/cache@v4'],
    ['if: always()\n        run: rm -rf', 'if: success()\n        run: rm -rf'],
    ['run: node tools/reference/observe-fe7-promotion.mjs reference-roms/fe7-us.gba', 'run: node tools/reference/observe-fe7-promotion.mjs reference-roms/fe7-us.gba || true'],
  ]) {
    assert(job.includes(before)); assert.throws(() => assertPromotionWorkflow(prefix + marker + job.replace(before, after)));
  }
  assert.throws(() => assertPromotionWorkflow(workflow.replace('contents: read', 'contents: write')));
});
test('resetting every accepted baseline field forces a full run even for otherwise proven docs', t => {
  const f = fixture(t), a = f.eventAt(); a.baseline = {schemaVersion: 1, acceptedHead: null, acceptedBase: null, acceptedRun: null};
  assert.deepEqual(observationDecision(a), {runObservations: true, reason: 'accepted-baseline-not-configured'});
});
