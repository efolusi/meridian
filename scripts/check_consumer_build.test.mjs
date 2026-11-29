// Tests for scripts/check_consumer_build.mjs (MD155).
//
// They use a tiny fake workspace and a tiny fake consumer, installed with npm and
// no network, so they run the same on every machine and in CI. What they prove is
// the behaviour the real gate relies on: the consumer builds against the PACKED
// tarballs (never the registry version it pins), a faulty release candidate fails
// the build, and the consumer's own directory is never written to.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  PACKAGE_DIRS,
  detectPackageManager,
  prepareConsumerCopy,
  runConsumerCheck,
  summaryLine,
} from './check_consumer_build.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'check_consumer_build.mjs');
const RC_VERSION = '9.9.9';
const NAMES = {
  dist: '@efolusi/meridian',
  'packages/tokens/dist': '@efolusi/meridian-tokens',
  'packages/icons/dist': '@efolusi/meridian-icons',
  'packages/guard/dist': '@efolusi/meridian-guard',
  'packages/cli/dist': '@efolusi/meridian-cli',
};

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'consumer-build-test-'));
after(() => fs.rmSync(scratch, { recursive: true, force: true }));

let counter = 0;
const fresh = (label) => {
  const dir = path.join(scratch, `${label}-${counter++}`);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

// A workspace root whose five dist folders hold a package each. `umbrellaSource`
// is what the umbrella's index.js contains, so a test can seed a fault there.
function fakeRoot({ umbrellaSource = 'export function Button() {}\n' } = {}) {
  const root = fresh('root');
  for (const [dir, name] of Object.entries(NAMES)) {
    write(
      path.join(root, dir, 'package.json'),
      JSON.stringify({
        name,
        version: RC_VERSION,
        type: 'module',
        main: './index.js',
        exports: { '.': './index.js', './package.json': './package.json' },
      }),
    );
    write(path.join(root, dir, 'index.js'), dir === 'dist' ? umbrellaSource : 'export const ok = true;\n');
  }
  return root;
}

// A consumer that pins a registry version no tarball has, with a build step that
// imports `Button` from the design system and fails the way a real build does.
function fakeConsumer() {
  const dir = fresh('consumer');
  write(
    path.join(dir, 'package.json'),
    JSON.stringify(
      {
        name: 'fake-consumer',
        version: '0.0.1',
        private: true,
        dependencies: { '@efolusi/meridian': '1.0.0' },
        scripts: { build: 'node build.mjs' },
      },
      null,
      2,
    ),
  );
  write(
    path.join(dir, 'build.mjs'),
    "import { Button } from '@efolusi/meridian';\nif (typeof Button !== 'function') process.exit(1);\n",
  );
  write(path.join(dir, 'node_modules', 'stale', 'index.js'), 'stale\n');
  write(path.join(dir, '.env.local'), 'SECRET=1\n');
  return dir;
}

// A fingerprint of every file under a directory, to prove it was not written to.
function fingerprint(dir) {
  const hash = crypto.createHash('sha256');
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(d, entry.name);
      hash.update(path.relative(dir, full));
      if (entry.isDirectory()) walk(full);
      else hash.update(fs.readFileSync(full));
    }
  };
  walk(dir);
  return hash.digest('hex');
}

const quiet = () => {};

describe('detectPackageManager', () => {
  it('reads pnpm from its lockfile, npm from its own, and defaults to npm', () => {
    const pnpmDir = fresh('pm');
    write(path.join(pnpmDir, 'pnpm-lock.yaml'), '');
    assert.equal(detectPackageManager(pnpmDir), 'pnpm');

    const npmDir = fresh('pm');
    write(path.join(npmDir, 'package-lock.json'), '{}');
    assert.equal(detectPackageManager(npmDir), 'npm');

    assert.equal(detectPackageManager(fresh('pm')), 'npm');
  });

  it('reads the packageManager field when there is no lockfile', () => {
    const dir = fresh('pm');
    write(path.join(dir, 'package.json'), JSON.stringify({ packageManager: 'pnpm@11.24.0' }));
    assert.equal(detectPackageManager(dir), 'pnpm');
  });
});

describe('PACKAGE_DIRS', () => {
  it('lists the five lockstep packages of publish.yml, not the independently versioned MCP server', () => {
    assert.deepEqual(PACKAGE_DIRS, Object.keys(NAMES));
  });
});

describe('prepareConsumerCopy', () => {
  it('copies the source, leaves out installs, build output and secrets, and points all five packages at tarballs', () => {
    const consumer = fakeConsumer();
    write(path.join(consumer, '.next', 'cache', 'x'), 'x');
    write(path.join(consumer, '.npmrc'), 'token=secret');
    write(path.join(consumer, 'app', 'page.js'), 'export default 1;\n');
    const tarballs = Object.values(NAMES).map((name) => ({
      name,
      version: RC_VERSION,
      file: `/packed/${name.split('/')[1]}.tgz`,
    }));

    const copy = prepareConsumerCopy({ consumerDir: consumer, workDir: fresh('copy'), tarballs });

    assert.ok(fs.existsSync(path.join(copy, 'app', 'page.js')));
    for (const skipped of ['node_modules', '.next', '.env.local', '.npmrc']) {
      assert.ok(!fs.existsSync(path.join(copy, skipped)), `${skipped} must not be copied`);
    }
    const { dependencies } = JSON.parse(fs.readFileSync(path.join(copy, 'package.json'), 'utf8'));
    for (const t of tarballs) assert.equal(dependencies[t.name], `file:${t.file}`);
    const original = JSON.parse(fs.readFileSync(path.join(consumer, 'package.json'), 'utf8'));
    assert.equal(original.dependencies['@efolusi/meridian'], '1.0.0', 'the consumer repository keeps its own pin');
  });
});

describe('runConsumerCheck', () => {
  it('passes when the consumer builds on the packed release candidate, and the install is the candidate, not the registry pin', () => {
    const consumer = fakeConsumer();
    const before = fingerprint(consumer);
    const result = runConsumerCheck({ root: fakeRoot(), consumerDir: consumer, log: quiet });

    assert.equal(result.ok, true, result.output);
    assert.equal(result.stage, 'build');
    assert.equal(result.packageManager, 'npm');
    assert.equal(result.version, RC_VERSION);
    assert.equal(result.packages.length, 5);
    assert.equal(fingerprint(consumer), before, 'the consumer repository must not change');
  });

  it('fails at the build step when the release candidate lost an export the consumer imports (seeded fault)', () => {
    const consumer = fakeConsumer();
    const before = fingerprint(consumer);
    const faulty = fakeRoot({ umbrellaSource: 'export const NotButton = 1;\n' });
    const result = runConsumerCheck({ root: faulty, consumerDir: consumer, log: quiet });

    assert.equal(result.ok, false);
    assert.equal(result.stage, 'build');
    assert.match(summaryLine(result), /^consumer build FAIL: .*failed at build$/);
    assert.match(result.output, /Button/, 'the report carries the build error, not just the stage');
    assert.equal(fingerprint(consumer), before, 'a failing run must not change the consumer repository either');
  });

  it('fails at the pack step, naming the missing folder, when a package has not been built', () => {
    const root = fakeRoot();
    fs.rmSync(path.join(root, 'packages', 'guard', 'dist'), { recursive: true });
    const result = runConsumerCheck({ root, consumerDir: fakeConsumer(), log: quiet });

    assert.equal(result.ok, false);
    assert.equal(result.stage, 'pack');
    assert.match(result.output, /packages\/guard\/dist/);
  });

  it('fails at the pack step when the five packages are not at one version', () => {
    const root = fakeRoot();
    const manifest = path.join(root, 'packages', 'icons', 'dist', 'package.json');
    write(manifest, JSON.stringify({ ...JSON.parse(fs.readFileSync(manifest, 'utf8')), version: '9.9.8' }));
    const result = runConsumerCheck({ root, consumerDir: fakeConsumer(), log: quiet });

    assert.equal(result.ok, false);
    assert.equal(result.stage, 'pack');
    assert.match(result.output, /lockstep.*9\.9\.8.*9\.9\.9|9\.9\.9.*9\.9\.8/s);
  });

  it('keeps tarball paths out of the report', () => {
    const result = runConsumerCheck({ root: fakeRoot(), consumerDir: fakeConsumer(), log: quiet });
    assert.equal(result.ok, true, result.output);
    assert.deepEqual(Object.keys(result.packages[0]).sort(), ['name', 'version']);
  });

  it('removes its temporary copy when it is done', () => {
    const tmp = fresh('tmp');
    const result = runConsumerCheck({ root: fakeRoot(), consumerDir: fakeConsumer(), log: quiet, tmpRoot: tmp });
    assert.equal(result.ok, true, result.output);
    assert.deepEqual(fs.readdirSync(tmp), []);
  });
});

describe('command line', () => {
  it('exits 2 with a usage message when no consumer is given', () => {
    const run = spawnSync(process.execPath, [SCRIPT], {
      encoding: 'utf8',
      env: { ...process.env, MERIDIAN_CONSUMER_DIR: '' },
    });
    assert.equal(run.status, 2);
    assert.match(run.stderr, /MERIDIAN_CONSUMER_DIR|--consumer/);
  });
});
