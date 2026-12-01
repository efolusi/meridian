import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIMEOUT_MS,
  EXPECTED_ROWS,
  NPM_TIMEOUT_MS,
  parsePackages,
  registryReader,
  waitForRegistry,
} from '../scripts/wait_for_registry.mjs';

// MD260: npm accepts a publish and the version can show on the registry minutes later (v2.9.6: the mcp package
// took about 5 minutes). The release waits for every version to be readable, and a version that never shows
// fails with a message that says the registry may be slow.

const MIN = 60_000;
// The six rows the build job writes, in its order.
const ROWS = [
  ['efolusi-meridian-2.9.7.tgz', '@efolusi/meridian', '2.9.7'],
  ['efolusi-meridian-tokens-2.9.7.tgz', '@efolusi/meridian-tokens', '2.9.7'],
  ['efolusi-meridian-icons-2.9.7.tgz', '@efolusi/meridian-icons', '2.9.7'],
  ['efolusi-meridian-guard-2.9.7.tgz', '@efolusi/meridian-guard', '2.9.7'],
  ['efolusi-meridian-mcp-0.1.7.tgz', '@efolusi/meridian-mcp', '0.1.7'],
  ['efolusi-meridian-cli-2.9.7.tgz', '@efolusi/meridian-cli', '2.9.7'],
];
const tsv = (rows) => rows.map((row) => row.join('\t')).join('\n') + '\n';
const TSV = tsv(ROWS);
const toPackage = ([file, name, version]) => ({ file, name, version });
// The poll tests need two packages only; they do not go through the parser.
const PACKAGES = [toPackage(ROWS[0]), toPackage(ROWS[4])];

// A fake clock: sleeping advances it, so a 15 minute wait costs no real time.
function fakeClock() {
  const clock = { t: 0, slept: [] };
  clock.now = () => clock.t;
  clock.sleep = async (ms) => {
    clock.slept.push(ms);
    clock.t += ms;
  };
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
    expect(parsePackages(TSV)).toEqual(ROWS.map(toPackage));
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
    expect(calls.filter((c) => c.startsWith('@efolusi/meridian@'))).toHaveLength(1);
  });

  it('fails when a version stays absent, naming the package, the wait and the slow registry', async () => {
    const clock = fakeClock();
    const { view } = registry(clock, { '@efolusi/meridian-mcp@0.1.7': Infinity });
    const error = await run(clock, view).then(
      () => null,
      (e) => e,
    );
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toContain('@efolusi/meridian-mcp@0.1.7');
    expect(error.message).toContain('15 minutes');
    expect(error.message).toMatch(/registry may be slow/);
    expect(error.message).toMatch(/publish job skipped the version: see RELEASING\.md/);
    expect(error.message).not.toContain('@efolusi/meridian@2.9.7');
  });

  it('names every package that is still absent', async () => {
    const clock = fakeClock();
    const { view } = registry(clock, { '@efolusi/meridian@2.9.7': Infinity, '@efolusi/meridian-mcp@0.1.7': Infinity });
    const error = await run(clock, view).then(
      () => null,
      (e) => e,
    );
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
    await run(clock, view, { skip: async (name) => name === '@efolusi/meridian-mcp' });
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
    const code = src
      .split('\n')
      .filter((line) => !line.trim().startsWith('#'))
      .join('\n');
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
});

describe('parsePackages checks the rows of packages.tsv (MD263)', () => {
  const parse = (rows) => () => parsePackages(tsv(rows));
  const replaceRow = (index, row) => ROWS.map((r, i) => (i === index ? row : r));

  it('accepts the six rows the build job writes, and ignores blank lines', () => {
    expect(parsePackages(`\n${TSV}\n`)).toHaveLength(6);
  });

  it('rejects an empty list: an empty packages.tsv must not pass the read-back', () => {
    expect(() => parsePackages('')).toThrow(/packages\.tsv.*6 rows.*0/);
    expect(() => parsePackages('\n\n')).toThrow(/6 rows/);
  });

  it('rejects a list with fewer or more than six rows', () => {
    expect(parse(ROWS.slice(0, 5))).toThrow(/6 rows.*5/);
    expect(parse([...ROWS, ['extra.tgz', '@efolusi/extra', '1.0.0']])).toThrow(/6 rows.*7/);
  });

  it('rejects a name that does not start with @efolusi/, so none can reach npm view as an option', () => {
    for (const name of ['--registry=http://example.test', '-x', 'meridian', 'lodash', '@other/meridian', '@efolusi/']) {
      expect(parse(replaceRow(1, ['a.tgz', name, '2.9.7'])), name).toThrow(/name/);
    }
  });

  it('rejects a version that is not a semver version', () => {
    for (const version of ['', 'latest', '2.9', 'v2.9.7', '2.9.7 ', '^2.9.7', '2.9.7;x']) {
      expect(parse(replaceRow(2, ['a.tgz', '@efolusi/meridian-icons', version])), version).toThrow(/version/);
    }
  });

  it('accepts a pre-release version', () => {
    expect(parse(replaceRow(2, ['a.tgz', '@efolusi/meridian-icons', '2.10.0-beta.1']))).not.toThrow();
  });

  it('rejects an empty file name and a row without three fields', () => {
    expect(parse(replaceRow(3, ['', '@efolusi/meridian-guard', '2.9.7']))).toThrow(/file/);
    expect(() => parsePackages(TSV.replace('\t2.9.7\n', '\n'))).toThrow(/3 fields/);
    expect(() => parsePackages(TSV.replace('\t2.9.7\n', '\t2.9.7\textra\n'))).toThrow(/3 fields/);
  });

  it('names the line that is wrong', () => {
    expect(parse(replaceRow(4, ['a.tgz', 'nope', '0.1.7']))).toThrow(/line 5/);
  });
});

describe('the six rows follow the workflow (MD263)', () => {
  const src = readFileSync('.github/workflows/publish.yml', 'utf8');
  // The package directories a step loops over: `for d in a b c; do` inside the step of that name.
  const loopOf = (stepName) => {
    const start = src.indexOf(`- name: ${stepName}\n`);
    expect(start, stepName).toBeGreaterThan(-1);
    const step = src.slice(start, src.indexOf('\n      - ', start + 1));
    return step
      .match(/for (?:d|dir) in ([^;\n]+); do/)?.[1]
      .trim()
      .split(/\s+/);
  };

  it('lists as many package directories in the pack step as parsePackages expects rows', () => {
    expect(loopOf('Pack the verified packages')).toHaveLength(EXPECTED_ROWS);
  });

  it('lists the same directories in the step that checks a version still needs publishing', () => {
    expect(loopOf('At least one package must still need publishing')).toEqual(loopOf('Pack the verified packages'));
  });
});

// MD261: the step runs in the publish job, which holds no repository code, so its rule for the CLI package is
// shell. It runs here against a fake npm on PATH.
describe('publish.yml Publish step skips the CLI package only on E404 (MD261)', () => {
  const src = readFileSync('.github/workflows/publish.yml', 'utf8');
  const stepScript = (text) => {
    const body = text.match(/ {6}- name: Publish\n {8}working-directory: .*\n {8}run: \|\n((?: {10}.*\n|\n)+)/)?.[1];
    return body?.replace(/^ {10}/gm, '');
  };
  const script = stepScript(src);

  // The step before MD261: any failure of `npm view NAME name` skips the CLI package.
  const ANY_ERROR_SKIP = `while IFS="$(printf '\\t')" read -r file name ver; do
  if [ "$name" = @efolusi/meridian-cli ] && ! npm view "$name" name >/dev/null 2>&1; then
    echo "::warning::$name is not on npm yet, so it is skipped. Do the first publish in RELEASING.md."
    continue
  fi
  if npm view "$name@$ver" version >/dev/null 2>&1; then
    echo "$name@$ver already published - skipping"
  else
    echo "publishing $name@$ver from $file"
    npm publish "./$file" --access public --provenance
  fi
done < packages.tsv
`;

  // What `npm view @efolusi/meridian-cli name` does, per mode. Every other `npm view` says "not published".
  const FAKE_NPM = `#!/bin/sh
echo "$*" >> "$CALLS"
if [ "$1 $2 $3" = "view @efolusi/meridian-cli name" ]; then
  case "$CLI" in
    present) echo @efolusi/meridian-cli; exit 0 ;;
    e404) printf 'npm error code E404\\nnpm error 404 Not Found\\n' >&2; exit 1 ;;
    e503) printf 'npm error code E503\\nnpm error 503 Service Unavailable\\n' >&2; exit 1 ;;
    reset) printf 'npm error code ECONNRESET\\nnpm error network request failed\\n' >&2; exit 1 ;;
    silent) exit 1 ;;
  esac
fi
[ "$1" = publish ] && exit 0
[ "$1" = view ] && exit 1
exit 2
`;

  function observe(text, cli) {
    const dir = mkdtempSync(join(tmpdir(), 'publish-step-'));
    try {
      mkdirSync(join(dir, 'bin'));
      writeFileSync(join(dir, 'bin', 'npm'), FAKE_NPM);
      chmodSync(join(dir, 'bin', 'npm'), 0o755);
      writeFileSync(join(dir, 'packages.tsv'), tsv([ROWS[0], ROWS[4], ROWS[5]]));
      const run = spawnSync('bash', ['-e', '-c', text], {
        cwd: dir,
        encoding: 'utf8',
        env: { PATH: `${join(dir, 'bin')}:${process.env.PATH}`, CALLS: join(dir, 'calls'), CLI: cli },
      });
      const calls = readFileSync(join(dir, 'calls'), 'utf8').split('\n');
      return {
        ok: run.status === 0,
        publishedUmbrella: calls.includes('publish ./efolusi-meridian-2.9.7.tgz --access public --provenance'),
        publishedCli: calls.includes('publish ./efolusi-meridian-cli-2.9.7.tgz --access public --provenance'),
        warned: run.stdout.includes('::warning::@efolusi/meridian-cli is not on npm yet'),
        errored: run.stdout.includes('::error::'),
      };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  const PUBLISHES = { ok: true, publishedUmbrella: true, publishedCli: true, warned: false, errored: false };
  const SKIPS = { ok: true, publishedUmbrella: true, publishedCli: false, warned: true, errored: false };
  const FAILS = { ok: false, publishedUmbrella: true, publishedCli: false, warned: false, errored: true };

  it('finds the step in the workflow', () => {
    expect(script).toContain('npm publish "./$file" --access public --provenance');
  });

  it('publishes the CLI package when it is on npm', () => {
    expect(observe(script, 'present')).toEqual(PUBLISHES);
  });

  it('skips the CLI package with a warning when npm answers E404 for its name', () => {
    expect(observe(script, 'e404')).toEqual(SKIPS);
  });

  it('fails the step, closed and with an error, on a 5xx, a network error or a silent failure', () => {
    for (const cli of ['e503', 'reset', 'silent']) {
      expect(observe(script, cli), cli).toEqual(FAILS);
    }
  });

  it('goes red against the old rule that skipped the CLI package on any error', () => {
    expect(observe(ANY_ERROR_SKIP, 'present')).toEqual(PUBLISHES);
    expect(observe(ANY_ERROR_SKIP, 'e404')).toEqual({ ...SKIPS, warned: true });
    for (const cli of ['e503', 'reset', 'silent']) {
      expect(observe(ANY_ERROR_SKIP, cli), cli).not.toEqual(FAILS);
      expect(observe(ANY_ERROR_SKIP, cli).publishedCli, cli).toBe(false);
    }
  });

  it('goes red against a rule that matches no E404 at all', () => {
    const neverSkip = script.replace(/grep -Eqw E404/, 'false');
    expect(neverSkip).not.toBe(script);
    expect(observe(neverSkip, 'e404')).not.toEqual(SKIPS);
  });
});

// What `npm view` does, as execFile reports it: a resolved { stdout }, or a rejected error that carries stderr.
function npmFake({ stdout = '', error } = {}) {
  const calls = [];
  const exec = async (file, args, options) => {
    calls.push({ file, args, options });
    if (error) throw error;
    return { stdout, stderr: '' };
  };
  return { exec, calls };
}
const notFound = () =>
  Object.assign(new Error('Command failed: npm view'), {
    code: 1,
    stderr:
      'npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/@efolusi%2fmeridian-cli - Not found\n',
  });
const serverError = () =>
  Object.assign(new Error('Command failed: npm view'), {
    code: 1,
    stderr:
      'npm error code E503\nnpm error 503 Service Unavailable - GET https://registry.npmjs.org/@efolusi%2fmeridian-cli\n',
  });
const networkError = () =>
  Object.assign(new Error('Command failed: npm view'), {
    code: 1,
    stderr: 'npm error code ECONNRESET\nnpm error network request failed\n',
  });
const timedOut = () =>
  Object.assign(new Error('Command failed: npm view'), { killed: true, signal: 'SIGTERM', stderr: '' });

describe('npm adapter (MD260)', () => {
  it('asks npm for the field of name@version, with a timeout so a hung npm cannot stall the job', async () => {
    const { exec, calls } = npmFake({ stdout: '2.9.7\n' });
    await registryReader(exec).view('@efolusi/meridian', '2.9.7');
    expect(calls).toEqual([
      { file: 'npm', args: ['view', '@efolusi/meridian@2.9.7', 'version'], options: { timeout: NPM_TIMEOUT_MS } },
    ]);
    expect(NPM_TIMEOUT_MS).toBe(60_000);
  });

  describe('view', () => {
    it('sees a version when npm prints exactly that version', async () => {
      expect(await registryReader(npmFake({ stdout: '2.9.7\n' }).exec).view('@efolusi/meridian', '2.9.7')).toBe(true);
    });

    it('does not see a version when npm prints something else, such as a range or another version', async () => {
      for (const stdout of ['2.9.6\n', '2.9.7-beta.1\n', '2.9.7\n2.9.8\n', "version = '2.9.7'\n"]) {
        expect(await registryReader(npmFake({ stdout }).exec).view('@efolusi/meridian', '2.9.7'), stdout).toBe(false);
      }
    });

    it('does not see a version when npm prints nothing', async () => {
      expect(await registryReader(npmFake({ stdout: '' }).exec).view('@efolusi/meridian', '2.9.7')).toBe(false);
      expect(await registryReader(npmFake({ stdout: '\n' }).exec).view('@efolusi/meridian', '2.9.7')).toBe(false);
    });

    it('does not see a version on E404, and the poll keeps going on any other failure', async () => {
      expect(await registryReader(npmFake({ error: notFound() }).exec).view('@efolusi/meridian', '2.9.7')).toBe(false);
      for (const error of [networkError(), serverError(), timedOut()]) {
        const seen = await registryReader(npmFake({ error }).exec)
          .view('@efolusi/meridian', '2.9.7')
          .catch(() => false);
        expect(seen).toBe(false);
      }
    });
  });

  describe('skip (the CLI package that is not on npm yet)', () => {
    const CLI = '@efolusi/meridian-cli';

    it('skips the CLI package only when npm answers E404 for its name', async () => {
      const { exec, calls } = npmFake({ error: notFound() });
      expect(await registryReader(exec).skip(CLI)).toBe(true);
      expect(calls[0].args).toEqual(['view', CLI, 'name']);
    });

    it('does not skip the CLI package when it is on npm', async () => {
      expect(await registryReader(npmFake({ stdout: `${CLI}\n` }).exec).skip(CLI)).toBe(false);
    });

    it('does not skip the CLI package on a network error, a 5xx or a timeout: it stays polled', async () => {
      for (const error of [networkError(), serverError(), timedOut()]) {
        expect(await registryReader(npmFake({ error }).exec).skip(CLI)).toBe(false);
      }
    });

    it('does not skip the CLI package when npm prints nothing and no error', async () => {
      expect(await registryReader(npmFake({ stdout: '' }).exec).skip(CLI)).toBe(false);
    });

    it('never skips another package, and does not ask npm about it', async () => {
      const { exec, calls } = npmFake({ error: notFound() });
      expect(await registryReader(exec).skip('@efolusi/meridian')).toBe(false);
      expect(calls).toEqual([]);
    });
  });
});
