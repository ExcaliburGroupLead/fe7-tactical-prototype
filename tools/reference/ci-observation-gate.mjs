// A skip saves observation work; it never establishes acceptance for a new head.
import {spawnSync} from 'node:child_process';
import {appendFileSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export const BASELINE_PATH = 'tools/reference/ci-observation-baseline.json';
export const FORCE_PATH = 'tools/reference/ci-force-full.txt';
const SHA = /^[0-9a-f]{40}$/;
const MAX_COMMITS = 100;
const MAX_DIFF_BYTES = 4 * 1024 * 1024;
const full = reason => ({runObservations: true, reason});

function validSha(value) {
  return typeof value === 'string' && SHA.test(value) && !/^0+$/.test(value);
}

export function documentationPath(path) {
  if (typeof path !== 'string' || !/^[A-Za-z0-9_.\/-]+$/.test(path)) return false;
  if (path.split('/').some(part => !part || part === '.' || part === '..')) return false;
  return ['README.md', 'MEMORY.md', 'AGENTS.md'].includes(path)
    || (path.startsWith('docs/') && !path.startsWith('docs/release/') && path.endsWith('.md'));
}

// --raw --no-renames -z emits metadata NUL path NUL, without quoted filenames.
// Also reject symlinks, executable documents, submodules, unknown status and modes.
export function safeDiff(bytes, {allowBaseline = false} = {}) {
  if (!Buffer.isBuffer(bytes) || bytes.length > MAX_DIFF_BYTES) return false;
  if (bytes.length === 0) return true;
  if (bytes.at(-1) !== 0) return false;
  const decoder = new TextDecoder('utf-8', {fatal: true});
  let fields;
  try { fields = decoder.decode(bytes).split('\0'); } catch { return false; }
  fields.pop();
  if (fields.length % 2 !== 0) return false;
  for (let i = 0; i < fields.length; i += 2) {
    const match = /^:(000000|100644) (000000|100644) ([0-9a-f]{40}) ([0-9a-f]{40}) ([AMD])$/.exec(fields[i]);
    if (!match || (match[1] === '000000' && match[2] === '000000')) return false;
    const path = fields[i + 1];
    if (!documentationPath(path) && !(allowBaseline && path === BASELINE_PATH && match[2] === '100644')) return false;
  }
  return true;
}

function validBaseline(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).sort().join(',') === 'acceptedBase,acceptedHead,acceptedRun,schemaVersion'
    && value.schemaVersion === 1 && validSha(value.acceptedHead) && validSha(value.acceptedBase)
    && typeof value.acceptedRun === 'string' && /^[1-9][0-9]{0,19}$/.test(value.acceptedRun);
}

function makeGit(cwd) {
  return (...args) => {
    const result = spawnSync('git', ['--no-replace-objects', ...args], {
      cwd, encoding: 'buffer', maxBuffer: MAX_DIFF_BYTES, timeout: 15000,
      env: {...process.env, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0'},
    });
    if (result.error || result.status !== 0) throw new Error('Git history unavailable');
    return result.stdout;
  };
}

export function observationDecision({eventName, event, repository, checkoutSha, runAttempt, baseline, cwd = process.cwd()}) {
  // Never interpolate event values into a shell command. All Git revisions below
  // are validated full SHA-1 strings, and paths are parsed as NUL-delimited data.
  if (eventName !== 'pull_request' || !event || typeof event !== 'object' || Array.isArray(event)
      || event.action !== 'synchronize' || runAttempt !== '1') return full('event-or-rerun-requires-full');
  const pr = event.pull_request;
  if (typeof repository !== 'string' || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)
      || event.repository?.private !== true || event.repository?.full_name !== repository
      || pr?.head?.repo?.full_name !== repository || pr?.base?.repo?.full_name !== repository)
    return full('repository-context-not-proven');
  const before = event.before, head = pr?.head?.sha, base = pr?.base?.sha;
  if (![before, head, base, checkoutSha].every(validSha)
      || (event.after !== undefined && event.after !== head) || before === head)
    return full('event-revisions-not-proven');
  if (!validBaseline(baseline)) return full('accepted-baseline-not-configured');
  if (base !== baseline.acceptedBase) return full('base-changed-since-accepted-run');
  try {
    const git = makeGit(cwd);
    const line = (...args) => git(...args).toString('utf8').trim();
    for (const sha of [before, head, base, baseline.acceptedHead, checkoutSha])
      if (line('cat-file', '-t', sha) !== 'commit') return full('revision-is-not-a-commit');
    if (line('rev-parse', 'HEAD') !== checkoutSha
        || line('show', '-s', '--format=%P', checkoutSha) !== `${base} ${head}`)
      return full('checkout-does-not-match-event-merge');
    git('merge-base', '--is-ancestor', baseline.acceptedHead, before);
    git('merge-base', '--is-ancestor', before, head);
    // Compare the entire input tree, not just reference scripts: any code,
    // dependencies, tests, workflow, JSON evidence, ROM or force-marker change
    // since the verified run requires new observations. Baseline bookkeeping is
    // the sole extra exception here, never in the per-event comparisons below.
    const diff = (from, to) => git('diff', '--raw', '--no-abbrev', '--no-renames', '--no-ext-diff', '--no-textconv', '-z', from, to, '--');
    if (!safeDiff(diff(baseline.acceptedHead, head), {allowBaseline: true}))
      return full('inputs-changed-since-accepted-run');
    const commits = line('rev-list', '--reverse', '--topo-order', `${before}..${head}`).split('\n');
    if (commits.length > MAX_COMMITS || !commits.every(validSha)) return full('event-history-not-bounded');
    let previous = before;
    for (const commit of commits) {
      // A merge/force push or an intermediate non-doc change (even if reverted)
      // fails toward full observations instead of relying on a net endpoint diff.
      if (line('show', '-s', '--format=%P', commit) !== previous) return full('nonlinear-event-history');
      const changed = diff(previous, commit);
      if (changed.length === 0 || !safeDiff(changed)) return full('event-is-not-documentation-only');
      previous = commit;
    }
    if (previous !== head) return full('incomplete-event-history');
    return {runObservations: false, reason: 'documentation-only-no-new-reference-acceptance'};
  } catch {
    return full('history-or-diff-unavailable');
  }
}

export function runGate(env = process.env) {
  let result;
  try {
    const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
    const baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
    result = observationDecision({eventName: env.GITHUB_EVENT_NAME, event, repository: env.GITHUB_REPOSITORY,
      checkoutSha: env.GITHUB_SHA, runAttempt: env.GITHUB_RUN_ATTEMPT, baseline});
  } catch { result = full('event-or-baseline-unreadable'); }
  const output = `run-observations=${result.runObservations}\nreason=${result.reason}\n`;
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, output);
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY,
    `Reference observations: **${result.runObservations ? 'FULL required' : 'SKIPPED: documentation only'}** (${result.reason}).\n\n`
    + 'A skip is not reference acceptance for this head. Final acceptance requires all eight observation jobs to run successfully on the final target head.\n');
  console.log(output.trim());
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) runGate();
