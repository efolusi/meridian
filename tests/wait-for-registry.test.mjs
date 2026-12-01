import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_TIMEOUT_MS, parsePackages, waitForRegistry } from '../scripts/wait_for_registry.mjs';

// MD260: npm accepts a publish and the version can show on the registry minutes later (v2.9.6: the mcp package
// took about 5 minutes). The release waits for every version to be readable, and a version that never shows
// fails with a message that says the registry may be slow.

const MIN = 60_000;
const TSV = [
  'meridian-2.9.7.tgz\t@efolusi/meridian\t2.9.7',
  'efolusi-meridian-mcp-0.1.7.tgz\t@efolusi/meridian-mcp\t0.1.7',
  '',
].join('\n');
const PACKAGES = parsePackages(TSV);

// A fake clock: sleeping advances it, so a 15 minute wait costs no real time.
function fakeClock() {
  const clock = { t: 0, slept: [] };
  clock.now = () => clock.t;
  clock.sleep = async ms => { clock.slept.push(ms); clock.t += ms; };
  return clock;
}

// The registry shows a version once the clock passes its time; `showAt` maps name@version to milliseconds.
function registry(clock, showAt) {
  const calls = [];
  const view = async (name, version) => {
    calls.push(`${name}@${version}`);
    return clock.t >= (showAt[`${name}@${version}`] ?? 0);
  };
  return { view, calls };
}

function run(clock, view, extra = {}) {
  return waitForRegistry({
    packages: PACKAGES,
    view,
    sleep: clock.sleep,
    now: clock.now,
    log: () => {},
    ...extra,
  });
}

describe('registry read-back (MD260)', () => {
  it('reads the tab-separated packages list written by the build job', () => {
    expect(PACKAGES).toEqual([
      { file: 'meridian-2.9.7.tgz', name: '@efolusi/meridian', version: '2.9.7' },
      { file: 'efolusi-meridian-mcp-0.1.7.tgz', name: '@efolusi/meridian-mcp', version: '0.1.7' },
    ]);
  });

  it('passes at once when every version is already on the registry', async () => {
    const clock = fakeClock();
    const { view, calls } = registry(clock, {});
    await run(clock, view);
    expect(calls).toEqual(['@efolusi/meridian@2.9.7', '@efolusi/meridian-mcp@0.1.7']);
    expect(clock.slept).toEqual([]);
  });

  it('waits for a version that shows about 5 minutes late, as the v2.9.6 mcp package did', async () => {
    const clock = fakeClock();
    const { view } = registry(clock, { '@efolusi/meridian-mcp@0.1.7': 5 * MIN + 9_000 });
    await run(clock, view);
    expect(clock.t).toBeGreaterThanOrEqual(5 * MIN + 9_000);
    expect(clock.t).toBeLessThan(6 * MIN);
  });

  it('stops asking about a version once it has shown', async () => {
    const clock = fakeClock();
    const { view, calls } = registry(clock, { '@efolusi/meridian-mcp@0.1.7': 2 * MIN });
    await run(clock, view);
    expect(calls.filter(c => c.startsWith('@efolusi/meridian@'))).toHaveLength(1);
  });

  it('fails when a version stays absent, naming the package, the wait and the slow registry', async () => {
    const clock = fakeClock();
    const { view } = registry(clock, { '@efolusi/meridian-mcp@0.1.7': Infinity });
    const error = await run(clock, view).then(() => null, e => e);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toContain('@efolusi/meridian-mcp@0.1.7');
    expect(error.message).toContain('15 minutes');
    expect(error.message).toMatch(/registry may be slow/);
    expect(error.message).toMatch(/before a rerun/);
    expect(error.message).not.toContain('@efolusi/meridian@2.9.7');
  });

  it('names every package that is still absent', async () => {
    const clock = fakeClock();
    const { view } = registry(clock, { '@efolusi/meridian@2.9.7': Infinity, '@efolusi/meridian-mcp@0.1.7': Infinity });
    const error = await run(clock, view).then(() => null, e => e);
    expect(error.message).toContain('@efolusi/meridian@2.9.7');
    expect(error.message).toContain('@efolusi/meridian-mcp@0.1.7');
  });

  it('gives up after 15 minutes in all, not 15 per package, and never sleeps past the limit', async () => {
    expect(DEFAULT_TIMEOUT_MS).toBe(15 * MIN);
    const clock = fakeClock();
    const { view } = registry(clock, { '@efolusi/meridian@2.9.7': Infinity, '@efolusi/meridian-mcp@0.1.7': Infinity });
    await run(clock, view).catch(() => {});
    expect(clock.t).toBe(15 * MIN);
  });

  it('treats a failed read (the registry answering 404 or an error) as "not yet" and keeps polling', async () => {
    const clock = fakeClock();
    let calls = 0;
    const view = async () => {
      calls += 1;
      if (calls <= 3) throw new Error('E404');
      return true;
    };
    await run(clock, view);
    expect(calls).toBeGreaterThan(3);
  });

  it('skips a package the way Publish does, and never reads it', async () => {
    const clock = fakeClock();
    const { view, calls } = registry(clock, { '@efolusi/meridian-mcp@0.1.7': Infinity });
    await run(clock, view, { skip: async name => name === '@efolusi/meridian-mcp' });
    expect(calls).toEqual(['@efolusi/meridian@2.9.7']);
  });
});

describe('publish.yml read-back job (MD260)', () => {
  const src = readFileSync('.github/workflows/publish.yml', 'utf8');
  // One job: from `  <id>:` to the next job id.
  function jobBlock(id) {
    const jobs = src.slice(src.search(/^jobs:\n/m));
    const body = jobs.slice(jobs.indexOf(`\n  ${id}:\n`) + 1);
    return body.slice(0, body.slice(1).search(/\n {2}[A-Za-z0-9_-]+:\n/) + 1 || undefined);
  }
  const job = jobBlock('read-back');

  it('runs after publish, reads packages.tsv from the build artifact and runs the poll script', () => {
    expect(job).toMatch(/\n {4}needs: publish\n/);
    expect(job).toContain('name: npm-packages');
    expect(job).toContain('node scripts/wait_for_registry.mjs');
    expect(job).toContain('packages.tsv');
  });

  it('holds no npm credential and no OIDC identity: it only reads the registry', () => {
    expect(job).not.toMatch(/id-token/);
    const code = src.split('\n').filter(line => !line.trim().startsWith('#')).join('\n');
    expect(code).not.toMatch(/NODE_AUTH_TOKEN|NPM_TOKEN/);
    expect(job).toMatch(/contents: read/);
  });

  it('has a timeout longer than the wait', () => {
    const minutes = Number(job.match(/\n {4}timeout-minutes: (\d+)\n/)?.[1]);
    expect(minutes).toBeGreaterThan(DEFAULT_TIMEOUT_MS / MIN);
  });

  it('is required by the release job, so no tag is cut before every version is readable', () => {
    expect(jobBlock('release')).toMatch(/\n {4}needs: \[build, publish, read-back\]\n/);
  });

  it('skips the CLI package when it is not on npm, the way Publish does', () => {
    const script = readFileSync('scripts/wait_for_registry.mjs', 'utf8');
    expect(script).toContain('@efolusi/meridian-cli');
  });
});
