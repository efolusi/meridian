import assert from 'node:assert/strict';
import test from 'node:test';
import { requireSuccessfulChecks, selectExactRun } from './require_successful_checks.mjs';

const SHA = 'a'.repeat(40);

test('selects only the newest exact-SHA push attempt', () => {
  const selected = selectExactRun([
    { id: 1, head_sha: SHA, event: 'pull_request', run_attempt: 9 },
    { id: 2, head_sha: 'b'.repeat(40), event: 'push', run_attempt: 9 },
    { id: 3, head_sha: SHA, event: 'push', run_attempt: 1 },
    { id: 4, head_sha: SHA, event: 'push', run_attempt: 2 },
  ], SHA);
  assert.equal(selected.id, 4);
});

test('waits for the exact run and accepts success', async () => {
  const payloads = [
    { workflow_runs: [] },
    { workflow_runs: [{ id: 7, head_sha: SHA, event: 'push', status: 'in_progress', conclusion: null }] },
    { workflow_runs: [{ id: 7, head_sha: SHA, event: 'push', status: 'completed', conclusion: 'success' }] },
  ];
  const run = await requireSuccessfulChecks({
    repository: 'efolusi/meridian', sha: SHA, token: 'test', intervalMs: 0,
    fetchImpl: async () => ({ ok: true, json: async () => payloads.shift() }),
    sleep: async () => {},
  });
  assert.equal(run.id, 7);
});

test('fails closed when exact-SHA checks are terminal red', async () => {
  await assert.rejects(requireSuccessfulChecks({
    repository: 'efolusi/meridian', sha: SHA, token: 'test', intervalMs: 0,
    fetchImpl: async () => ({ ok: true, json: async () => ({ workflow_runs: [
      { id: 8, head_sha: SHA, event: 'push', status: 'completed', conclusion: 'failure' },
    ] }) }),
    sleep: async () => {},
  }), /concluded failure/);
});

// MD254: without head_sha the lookup sees only the newest 100 main push runs, so a deploy of an older tag never finds its run.
// The fake answers like GitHub: 100 runs of other commits, unless the query filters by head_sha.
test('asks GitHub for the exact SHA, so an old tag is found beyond the newest 100 runs', async () => {
  const urls = [];
  const other = Array.from({ length: 100 }, (_, i) => ({
    id: 1000 + i, head_sha: 'c'.repeat(40), event: 'push', status: 'completed', conclusion: 'success',
  }));
  const run = await requireSuccessfulChecks({
    repository: 'efolusi/meridian', sha: SHA, token: 'test', intervalMs: 0, timeoutMs: 1_000,
    fetchImpl: async url => {
      urls.push(url);
      const filtered = new URL(url).searchParams.get('head_sha') === SHA;
      return { ok: true, json: async () => ({ workflow_runs: filtered
        ? [{ id: 5, head_sha: SHA, event: 'push', status: 'completed', conclusion: 'success' }]
        : other }) };
    },
    sleep: async () => {},
    now: (() => { let t = 0; return () => (t += 1); })(),
  });
  assert.equal(run.id, 5);
  const query = new URL(urls[0]).searchParams;
  assert.equal(query.get('head_sha'), SHA);
  assert.equal(query.get('branch'), 'main');
  assert.equal(query.get('event'), 'push');
});

// MD258: the SHA check accepts upper case, so the lookup and the comparison must too.
test('an upper-case SHA is lower-cased before the lookup and the comparison', async () => {
  const urls = [];
  const run = await requireSuccessfulChecks({
    repository: 'efolusi/meridian', sha: SHA.toUpperCase(), token: 'test', intervalMs: 0, timeoutMs: 1_000,
    fetchImpl: async url => {
      urls.push(url);
      return { ok: true, json: async () => ({ workflow_runs: [
        { id: 6, head_sha: SHA, event: 'push', status: 'completed', conclusion: 'success' },
      ] }) };
    },
    sleep: async () => {},
    now: (() => { let t = 0; return () => (t += 1); })(),
  });
  assert.equal(run.id, 6);
  assert.equal(new URL(urls[0]).searchParams.get('head_sha'), SHA);
});

const GREEN = { workflow_runs: [{ id: 9, head_sha: SHA, event: 'push', status: 'completed', conclusion: 'success' }] };
const ok = payload => ({ ok: true, status: 200, json: async () => payload });
const bad = status => ({ ok: false, status, json: async () => ({}) });

// A fake clock: sleeping advances it, so a time limit runs out without real waiting.
function fakeClock() {
  const clock = { t: 0, slept: [] };
  clock.now = () => clock.t;
  clock.sleep = async ms => { clock.slept.push(ms); clock.t += ms; };
  return clock;
}

function gate(fetchImpl, clock, extra = {}) {
  return requireSuccessfulChecks({
    repository: 'efolusi/meridian', sha: SHA, token: 'test',
    timeoutMs: 60_000, intervalMs: 10, retryBaseMs: 100, retryMaxMs: 1_000,
    fetchImpl, sleep: clock.sleep, now: clock.now, ...extra,
  });
}

test('retries a 502 and passes when the next answer is green', async () => {
  const clock = fakeClock();
  const answers = [bad(502), ok(GREEN)];
  const run = await gate(async () => answers.shift(), clock);
  assert.equal(run.id, 9);
  assert.equal(answers.length, 0);
});

test('retries every 5xx status, not only 502', async () => {
  for (const status of [500, 503, 504, 599]) {
    const clock = fakeClock();
    const answers = [bad(status), ok(GREEN)];
    const run = await gate(async () => answers.shift(), clock);
    assert.equal(run.id, 9, `HTTP ${status}`);
  }
});

test('retries a network error (fetch throws) and passes on the next green answer', async () => {
  const clock = fakeClock();
  let calls = 0;
  const run = await gate(async () => {
    calls += 1;
    if (calls === 1) throw new TypeError('fetch failed');
    return ok(GREEN);
  }, clock);
  assert.equal(run.id, 9);
  assert.equal(calls, 2);
});

test('backs off exponentially up to the cap while the lookup keeps failing', async () => {
  const clock = fakeClock();
  const answers = [bad(502), bad(502), bad(502), bad(502), bad(502), ok(GREEN)];
  await gate(async () => answers.shift(), clock);
  assert.deepEqual(clock.slept, [100, 200, 400, 800, 1_000]);
});

test('a good answer resets the backoff', async () => {
  const clock = fakeClock();
  const answers = [bad(502), bad(502), ok({ workflow_runs: [] }), bad(502), ok(GREEN)];
  await gate(async () => answers.shift(), clock);
  assert.deepEqual(clock.slept, [100, 200, 10, 100]);
});

test('502 forever fails closed when the time limit runs out, and names the last error', async () => {
  const clock = fakeClock();
  let calls = 0;
  await assert.rejects(
    gate(async () => { calls += 1; return bad(502); }, clock, { timeoutMs: 5_000 }),
    /timed out waiting for successful checks\.yml at a{40}.*HTTP 502/s,
  );
  assert.ok(calls > 1, 'it retried before giving up');
  assert.ok(clock.t <= 5_000, 'it never slept past the limit');
});

test('network errors forever fail closed at the limit, and name the last error', async () => {
  const clock = fakeClock();
  await assert.rejects(
    gate(async () => { throw new TypeError('fetch failed'); }, clock, { timeoutMs: 3_000 }),
    /timed out waiting for successful checks\.yml.*fetch failed/s,
  );
});

test('a 4xx fails at once without retry', async () => {
  for (const status of [400, 401, 403, 404, 422, 429]) {
    const clock = fakeClock();
    let calls = 0;
    await assert.rejects(
      gate(async () => { calls += 1; return bad(status); }, clock),
      new RegExp(`checks lookup failed with HTTP ${status}`),
    );
    assert.equal(calls, 1, `HTTP ${status} called once`);
    assert.deepEqual(clock.slept, []);
  }
});

test('a red run after a transient failure still fails closed', async () => {
  const clock = fakeClock();
  const answers = [bad(502), ok({ workflow_runs: [
    { id: 8, head_sha: SHA, event: 'push', status: 'completed', conclusion: 'failure' },
  ] })];
  await assert.rejects(gate(async () => answers.shift(), clock), /concluded failure/);
});

test('a non-success terminal conclusion fails closed, not only failure', async () => {
  for (const conclusion of ['cancelled', 'skipped', 'timed_out', null]) {
    const clock = fakeClock();
    await assert.rejects(
      gate(async () => ok({ workflow_runs: [
        { id: 8, head_sha: SHA, event: 'push', status: 'completed', conclusion },
      ] }), clock),
      /concluded/,
    );
  }
});
