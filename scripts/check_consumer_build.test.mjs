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
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  PACKAGE_DIRS,
  detectPackageManager,
  findWorkspaceDirs,
  lockedWorkspaceDirs,
  lockfileCopyProblems,
  pinnedPackages,
  prepareConsumerCopy,
  resolvedVersionProblems,
  runConsumerCheck,
  summaryLine,
  workspaceLockProblems,
} from './check_consumer_build.mjs';

// Fourteen cases run the real pnpm. A bare runner has none (Node 26 ships no corepack) and a test must not install one from the network, so
// they are skipped with a reason, and node:test counts the skipped cases in its summary. The checks workflow installs pnpm at the version
// sso pins and sets MERIDIAN_REQUIRE_PNPM=1; there a missing pnpm fails the test 'pnpm is present where it is required' below.
// Asked from the temp folder: pnpm refuses to run inside this repo, which is configured for npm.
const PNPM_PRESENT = spawnSync('pnpm', ['--version'], { stdio: 'ignore', cwd: os.tmpdir() }).status === 0;
const needsPnpm = PNPM_PRESENT ? {} : { skip: 'needs pnpm: runs in the checks workflow' };

describe('pnpm for the pnpm cases', () => {
  it('pnpm is present where it is required', () => {
    if (process.env.MERIDIAN_REQUIRE_PNPM === '1')
      assert.ok(PNPM_PRESENT, 'MERIDIAN_REQUIRE_PNPM=1 but pnpm is not on PATH');
  });
});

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

// A pnpm workspace like sso: the root names no Meridian package, `apps/web` pins an old
// one (a local stale copy, so no registry is needed) and the root build runs apps/web's.
// `forceStale` adds a pnpm override that makes every package resolve the old copy, as a
// consumer's own override would, whatever the gate wrote into the manifests.
function fakeWorkspaceConsumer({ forceStale = false } = {}) {
  const dir = fresh('workspace');
  const root = {
    name: 'fake-workspace',
    version: '0.0.1',
    private: true,
    scripts: { build: 'node apps/web/build.mjs' },
  };
  write(path.join(dir, 'package.json'), JSON.stringify(root, null, 2));
  write(
    path.join(dir, 'pnpm-workspace.yaml'),
    `packages:\n  - 'apps/*'\n  - '!apps/ignored'\n${forceStale ? "overrides:\n  '@efolusi/meridian': 'file:./vendor/stale'\n" : ''}`,
  );
  write(path.join(dir, 'pnpm-lock.yaml'), '');
  write(
    path.join(dir, 'vendor', 'stale', 'package.json'),
    JSON.stringify({ name: '@efolusi/meridian', version: '1.0.0', type: 'module', main: './index.js' }),
  );
  write(path.join(dir, 'vendor', 'stale', 'index.js'), 'export function Button() {}\n');
  write(
    path.join(dir, 'apps', 'web', 'package.json'),
    JSON.stringify(
      {
        name: 'fake-web',
        version: '0.0.1',
        private: true,
        dependencies: { '@efolusi/meridian': 'file:../../vendor/stale' },
      },
      null,
      2,
    ),
  );
  write(
    path.join(dir, 'apps', 'web', 'build.mjs'),
    "import { Button } from '@efolusi/meridian';\nif (typeof Button !== 'function') process.exit(1);\n",
  );
  // A package the workspace file excludes must be left alone and not be counted.
  write(
    path.join(dir, 'apps', 'ignored', 'package.json'),
    JSON.stringify({ name: 'fake-ignored', dependencies: { '@efolusi/meridian': '1.0.0' } }),
  );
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

// An npm workspace of the same shape: `packages/web` pins an old local copy, the root names no Meridian.
function fakeNpmWorkspaceConsumer() {
  const dir = fresh('npm-workspace');
  write(
    path.join(dir, 'package.json'),
    JSON.stringify({
      name: 'fake-npm-workspace',
      private: true,
      workspaces: ['packages/*'],
      scripts: { build: 'node packages/web/build.mjs' },
    }),
  );
  write(path.join(dir, 'package-lock.json'), '{}');
  write(
    path.join(dir, 'vendor', 'stale', 'package.json'),
    JSON.stringify({ name: '@efolusi/meridian', version: '1.0.0', type: 'module', main: './index.js' }),
  );
  write(path.join(dir, 'vendor', 'stale', 'index.js'), 'export function Button() {}\n');
  write(
    path.join(dir, 'packages', 'web', 'package.json'),
    JSON.stringify({
      name: 'fake-npm-web',
      version: '0.0.1',
      private: true,
      dependencies: { '@efolusi/meridian': 'file:../../vendor/stale' },
    }),
  );
  write(
    path.join(dir, 'packages', 'web', 'build.mjs'),
    "import { Button } from '@efolusi/meridian';\nif (typeof Button !== 'function') process.exit(1);\n",
  );
  return dir;
}

// A pnpm workspace whose pnpm-workspace.yaml is `yaml`: apps/web and libs/ui pin an old local copy,
// apps/ignored names no Meridian package. The layouts of MD222 finding 1 are all written here.
function layoutConsumer(yaml) {
  const dir = fresh('layout');
  write(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: 'fake-layout', private: true, scripts: { build: 'node apps/web/build.mjs' } }),
  );
  write(path.join(dir, 'pnpm-workspace.yaml'), yaml);
  write(path.join(dir, 'pnpm-lock.yaml'), '');
  addStale(dir);
  const stalePin = { '@efolusi/meridian': 'file:../../vendor/stale' };
  for (const [sub, name] of [
    ['apps/web', 'fake-web'],
    ['libs/ui', 'fake-ui'],
  ]) {
    write(
      path.join(dir, sub, 'package.json'),
      JSON.stringify({ name, version: '0.0.1', private: true, dependencies: stalePin }),
    );
  }
  write(path.join(dir, 'apps', 'ignored', 'package.json'), JSON.stringify({ name: 'fake-ignored' }));
  write(path.join(dir, 'apps', 'web', 'build.mjs'), BUTTON_BUILD);
  return dir;
}

const LAYOUTS = {
  'an unindented list': { yaml: 'packages:\n- apps/*\n- libs/*\n', members: ['apps/ignored', 'apps/web', 'libs/ui'] },
  'a flow list': { yaml: "packages: ['apps/*', 'libs/*']\n", members: ['apps/ignored', 'apps/web', 'libs/ui'] },
  'brace globs with an exclusion': {
    yaml: "packages:\n  - '{apps,libs}/*'\n  - '!apps/ignored'\n",
    members: ['apps/web', 'libs/ui'],
  },
  'a comment at column 0 inside the list': {
    yaml: "packages:\n  - 'apps/*'\n# the libraries\n  - 'libs/*'\n",
    members: ['apps/ignored', 'apps/web', 'libs/ui'],
  },
};

const BUTTON_BUILD =
  "import { Button } from '@efolusi/meridian';\nif (typeof Button !== 'function') process.exit(1);\n";

// The old local copy an application pins in place of the registry (no network needed).
function addStale(dir) {
  write(
    path.join(dir, 'vendor', 'stale', 'package.json'),
    JSON.stringify({ name: '@efolusi/meridian', version: '1.0.0', type: 'module', main: './index.js' }),
  );
  write(path.join(dir, 'vendor', 'stale', 'index.js'), 'export function Button() {}\n');
}

// MD222 finding 2: apps/web uses `depx`, and `depx` itself depends on an old Meridian (a registry
// dependency of a consumer that pins ^2.9.0 does the same). The build fails when depx sees it.
const DEPX_BUILD = `import { createRequire } from 'node:module';
const seen = createRequire(createRequire(import.meta.url).resolve('depx'))('@efolusi/meridian/package.json').version;
if (seen !== '${RC_VERSION}') {
  console.error('depx sees @efolusi/meridian@' + seen);
  process.exit(1);
}
`;
function addDepx(dir) {
  write(
    path.join(dir, 'vendor', 'depx', 'package.json'),
    JSON.stringify({
      name: 'depx',
      version: '1.0.0',
      main: 'index.js',
      dependencies: { '@efolusi/meridian': 'file:../stale' },
    }),
  );
  write(path.join(dir, 'vendor', 'depx', 'index.js'), 'module.exports = 1;\n');
  addStale(dir);
}
function transitiveWorkspace(packageManager) {
  const dir = fresh(`transitive-${packageManager}`);
  const member = packageManager === 'pnpm' ? 'apps/web' : 'packages/web';
  const root = { name: 'fake-transitive', private: true, scripts: { build: `node ${member}/build.mjs` } };
  if (packageManager === 'npm') root.workspaces = ['packages/*'];
  else write(path.join(dir, 'pnpm-workspace.yaml'), "packages:\n  - 'apps/*'\n");
  write(path.join(dir, 'package.json'), JSON.stringify(root));
  write(
    path.join(dir, packageManager === 'pnpm' ? 'pnpm-lock.yaml' : 'package-lock.json'),
    packageManager === 'pnpm' ? '' : '{}',
  );
  addDepx(dir);
  write(
    path.join(dir, member, 'package.json'),
    JSON.stringify({ name: 'fake-web', private: true, dependencies: { depx: 'file:../../vendor/depx' } }),
  );
  write(path.join(dir, member, 'build.mjs'), DEPX_BUILD);
  return dir;
}

// MD222 finding 3: a member that names Meridian only as a peer dependency. The package manager
// would install a registry copy for it, so the tests make the registry unreachable.
function peerWorkspace(packageManager) {
  const dir = fresh(`peer-${packageManager}`);
  const member = packageManager === 'pnpm' ? 'apps/web' : 'packages/web';
  const root = { name: 'fake-peer', private: true, scripts: { build: `node ${member}/build.mjs` } };
  if (packageManager === 'npm') root.workspaces = ['packages/*'];
  else write(path.join(dir, 'pnpm-workspace.yaml'), "packages:\n  - 'apps/*'\n");
  write(path.join(dir, 'package.json'), JSON.stringify(root));
  write(
    path.join(dir, packageManager === 'pnpm' ? 'pnpm-lock.yaml' : 'package-lock.json'),
    packageManager === 'pnpm' ? '' : '{}',
  );
  write(
    path.join(dir, member, 'package.json'),
    JSON.stringify({ name: 'fake-web', private: true, peerDependencies: { '@efolusi/meridian': '^9.0.0' } }),
  );
  write(path.join(dir, member, 'build.mjs'), BUTTON_BUILD);
  return dir;
}

// MD226: an npm consumer where depx keeps the old Meridian by a nested override (`overrides: { depx: { ... } }`
// is more specific than the root entry the gate writes). The root resolves the candidate and the build only
// looks at the root's copy, so nothing but the lockfile scan can see the second, stale copy under depx.
function nestedOverrideConsumer() {
  const dir = fresh('nested-override');
  write(
    path.join(dir, 'package.json'),
    JSON.stringify({
      name: 'fake-nested-override',
      private: true,
      dependencies: { depx: 'file:vendor/depx' },
      overrides: { depx: { '@efolusi/meridian': 'file:../stale' } },
      scripts: { build: 'node build.mjs' },
    }),
  );
  write(path.join(dir, 'package-lock.json'), '{}');
  addDepx(dir);
  write(path.join(dir, 'build.mjs'), BUTTON_BUILD);
  return dir;
}

// MD226: a pnpm workspace with a member that names no Meridian package (apps/other) next to the one that pins it
// (apps/web). Under the filter below pnpm lists only apps/web but still locks both, which is the case the
// cross-check exists for: a member the listing missed. Both members build, because the filter also picks what
// `pnpm run build` runs.
function unlistedMemberWorkspace() {
  const dir = fresh('unlisted-member');
  write(path.join(dir, 'package.json'), JSON.stringify({ name: 'fake-unlisted', private: true }));
  write(path.join(dir, 'pnpm-workspace.yaml'), "packages:\n  - 'apps/*'\n");
  write(path.join(dir, 'pnpm-lock.yaml'), '');
  addStale(dir);
  write(
    path.join(dir, 'apps', 'web', 'package.json'),
    JSON.stringify({
      name: 'fake-web',
      private: true,
      dependencies: { '@efolusi/meridian': 'file:../../vendor/stale' },
      scripts: { build: 'node build.mjs' },
    }),
  );
  write(path.join(dir, 'apps', 'web', 'build.mjs'), BUTTON_BUILD);
  write(path.join(dir, 'apps', 'other', 'package.json'), JSON.stringify({ name: 'fake-other', private: true }));
  return dir;
}

// MD225: a dependency whose tarball carries its own old Meridian in its node_modules and lists it as a
// bundled dependency. pnpm records that only as `bundledDependencies:` in the lockfile, so the copy never
// shows as a lockfile package. The build here ignores it: only the lockfile reader can see it.
function bundledCopyConsumer(bundled) {
  const dir = fresh('bundled-copy');
  const pkg = path.join(dir, 'vendor', 'bund-src');
  write(
    path.join(pkg, 'node_modules', '@efolusi', 'meridian', 'package.json'),
    JSON.stringify({ name: '@efolusi/meridian', version: '1.0.0', main: 'index.js' }),
  );
  write(path.join(pkg, 'node_modules', '@efolusi', 'meridian', 'index.js'), 'module.exports = {};\n');
  write(
    path.join(pkg, 'package.json'),
    JSON.stringify({
      name: 'bund',
      version: '1.0.0',
      main: 'index.js',
      dependencies: { '@efolusi/meridian': '1.0.0' },
      bundledDependencies: bundled,
    }),
  );
  write(path.join(pkg, 'index.js'), 'module.exports = 1;\n');
  const packed = spawnSync('npm', ['pack', '--ignore-scripts', '--pack-destination', path.join(dir, 'vendor')], {
    cwd: pkg,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  assert.equal(packed.status, 0, packed.stderr);
  fs.rmSync(pkg, { recursive: true });
  write(
    path.join(dir, 'package.json'),
    JSON.stringify({
      name: 'fake-bundled-copy',
      private: true,
      dependencies: { bund: 'file:vendor/bund-1.0.0.tgz' },
      scripts: { build: 'node build.mjs' },
    }),
  );
  write(path.join(dir, 'pnpm-lock.yaml'), '');
  write(path.join(dir, 'build.mjs'), BUTTON_BUILD);
  return dir;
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

describe('detectPackageManager: managers the gate cannot install with', () => {
  it('names yarn and bun, by lockfile or by the packageManager field, instead of falling back to npm', () => {
    for (const lock of ['yarn.lock', 'bun.lock', 'bun.lockb']) {
      const dir = fresh('pm');
      write(path.join(dir, lock), '');
      assert.equal(detectPackageManager(dir), lock.startsWith('yarn') ? 'yarn' : 'bun', lock);
    }
    for (const manager of ['yarn@4.5.0', 'bun@1.1.0']) {
      const dir = fresh('pm');
      write(path.join(dir, 'package.json'), JSON.stringify({ packageManager: manager }));
      assert.equal(detectPackageManager(dir), manager.split('@')[0], manager);
    }
  });

  it('keeps pnpm and npm lockfiles ahead of a stray yarn.lock', () => {
    const dir = fresh('pm');
    write(path.join(dir, 'pnpm-lock.yaml'), '');
    write(path.join(dir, 'yarn.lock'), '');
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

describe('prepareConsumerCopy: optional and peer dependencies', () => {
  const tarballs = Object.values(NAMES).map((name) => ({
    name,
    version: RC_VERSION,
    file: `/packed/${name.split('/')[1]}.tgz`,
  }));

  it('moves a root optional dependency to the tarball like the other fields, never leaving both', () => {
    const consumer = fakeConsumer();
    const manifest = JSON.parse(fs.readFileSync(path.join(consumer, 'package.json'), 'utf8'));
    manifest.optionalDependencies = { '@efolusi/meridian-icons': '1.0.0', left: '1.0.0' };
    write(path.join(consumer, 'package.json'), JSON.stringify(manifest));

    const copy = prepareConsumerCopy({ consumerDir: consumer, workDir: fresh('copy'), tarballs });
    const out = JSON.parse(fs.readFileSync(path.join(copy, 'package.json'), 'utf8'));

    assert.deepEqual(out.optionalDependencies, { left: '1.0.0' });
    assert.equal(out.dependencies['@efolusi/meridian-icons'], 'file:/packed/meridian-icons.tgz');
  });

  it(
    'pins a workspace member that names Meridian only as a peer, as a dev dependency, and keeps its peer range',
    needsPnpm,
    () => {
      const consumer = peerWorkspace('pnpm');
      const copy = prepareConsumerCopy({ consumerDir: consumer, workDir: fresh('copy'), tarballs });
      const member = JSON.parse(fs.readFileSync(path.join(copy, 'apps', 'web', 'package.json'), 'utf8'));

      assert.deepEqual(member.devDependencies, { '@efolusi/meridian': 'file:/packed/meridian.tgz' });
      assert.deepEqual(member.peerDependencies, { '@efolusi/meridian': '^9.0.0' });
      assert.deepEqual(
        pinnedPackages(copy, Object.values(NAMES)).map((p) => p.dir),
        ['.', 'apps/web'],
      );
    },
  );

  it('writes npm overrides for all five packages into the root manifest, over what the consumer set', () => {
    const consumer = fakeConsumer();
    const manifest = JSON.parse(fs.readFileSync(path.join(consumer, 'package.json'), 'utf8'));
    manifest.overrides = { left: '1.0.0', '@efolusi/meridian': '1.0.0' };
    write(path.join(consumer, 'package.json'), JSON.stringify(manifest));

    const copy = prepareConsumerCopy({ consumerDir: consumer, workDir: fresh('copy'), tarballs });
    const { overrides } = JSON.parse(fs.readFileSync(path.join(copy, 'package.json'), 'utf8'));

    assert.equal(overrides.left, '1.0.0');
    for (const t of tarballs) assert.equal(overrides[t.name], `file:${t.file}`);
  });
});

describe('findWorkspaceDirs: the package manager decides who the members are (MD222 finding 1)', () => {
  for (const [layout, { yaml, members }] of Object.entries(LAYOUTS)) {
    it(
      `finds apps/web and libs/ui when pnpm-workspace.yaml has ${layout}, pins both and counts both`,
      needsPnpm,
      () => {
        const consumer = layoutConsumer(yaml);
        assert.deepEqual(findWorkspaceDirs(consumer), ['.', ...members]);

        const result = runConsumerCheck({ root: fakeRoot(), consumerDir: consumer, log: quiet });
        assert.equal(result.ok, true, result.output);
        assert.deepEqual(result.checked, ['.', 'apps/web', 'libs/ui']);
        assert.match(summaryLine(result), /resolved 9\.9\.9 in 3 packages/);
      },
    );
  }
});

describe('lockedWorkspaceDirs and workspaceLockProblems: the lockfile must not know a member the gate missed', () => {
  it('lists the importers of a pnpm lockfile, quoted keys included, without the root', () => {
    const copy = fresh('locked');
    write(
      path.join(copy, 'pnpm-lock.yaml'),
      "lockfileVersion: '9.0'\n\nimporters:\n\n  .: {}\n\n  apps/web:\n    dependencies:\n      left:\n        specifier: 1.0.0\n        version: 1.0.0\n\n  'libs/ui': {}\n\npackages: {}\n",
    );
    assert.deepEqual(lockedWorkspaceDirs({ copy, packageManager: 'pnpm' }), ['apps/web', 'libs/ui']);
  });

  it('names every locked workspace package that the gate did not return', () => {
    assert.deepEqual(workspaceLockProblems({ members: ['.', 'apps/web'], locked: ['apps/web', 'libs/ui'] }), [
      'libs/ui: a workspace package of the lockfile that the gate did not find, so it was neither pinned nor checked',
    ]);
    assert.deepEqual(workspaceLockProblems({ members: ['.', 'apps/web'], locked: ['apps/web'] }), []);
  });
});

describe('lockfileCopyProblems: every copy of the five packages in the lockfile is the packed tarball (MD222 finding 2)', () => {
  const NAME = '@efolusi/meridian';
  const packed = () => {
    const copy = fresh('scan');
    const file = path.join(copy, 'm.tgz');
    write(file, 'the packed bytes');
    const integrity = `sha512-${crypto.createHash('sha512').update('the packed bytes').digest('base64')}`;
    return { copy, integrity, tarballs: [{ name: NAME, version: RC_VERSION, file }] };
  };
  const pnpmLock = (entries) =>
    `lockfileVersion: '9.0'\n\nimporters:\n\n  .: {}\n\npackages:\n${entries
      .map(
        ({ ref, resolution, version }) =>
          `\n  '${NAME}@${ref}':\n    resolution: {${resolution}}\n${version ? `    version: ${version}\n` : ''}`,
      )
      .join('')}\nsnapshots:\n\n  '${NAME}@x': {}\n`;
  const run = (setup, packageManager = 'pnpm') => {
    const { copy, tarballs, integrity } = packed();
    setup(copy, integrity);
    return lockfileCopyProblems({ copy, packageManager, version: RC_VERSION, tarballs });
  };

  it('is empty when the only copy is the packed tarball, and ignores other packages', () => {
    const problems = run((copy, integrity) =>
      write(
        path.join(copy, 'pnpm-lock.yaml'),
        pnpmLock([
          { ref: 'file:../m.tgz', resolution: `integrity: ${integrity}, tarball: file:../m.tgz`, version: RC_VERSION },
        ]) + "\n  'left@1.0.0':\n    resolution: {integrity: sha512-x}\n",
      ),
    );
    assert.deepEqual(problems, []);
  });

  it('names a second copy from the registry that sits next to the tarball', () => {
    const problems = run((copy, integrity) =>
      write(
        path.join(copy, 'pnpm-lock.yaml'),
        pnpmLock([
          { ref: 'file:../m.tgz', resolution: `integrity: ${integrity}, tarball: file:../m.tgz`, version: RC_VERSION },
          { ref: '2.9.0', resolution: 'integrity: sha512-zzz' },
        ]),
      ),
    );
    assert.deepEqual(problems, [
      `pnpm-lock.yaml: ${NAME}@2.9.0 is not the packed release candidate (it is not a file: tarball)`,
    ]);
  });

  it('names a copy from a folder, with its version', () => {
    const problems = run((copy) =>
      write(
        path.join(copy, 'pnpm-lock.yaml'),
        pnpmLock([
          { ref: 'file:vendor/stale', resolution: 'directory: vendor/stale, type: directory', version: '1.0.0' },
        ]),
      ),
    );
    assert.deepEqual(problems, [
      `pnpm-lock.yaml: ${NAME}@file:vendor/stale is not the packed release candidate (its version is 1.0.0)`,
    ]);
  });

  it('names a tarball of the right version whose integrity is not the packed one (finding 6)', () => {
    const problems = run((copy) =>
      write(
        path.join(copy, 'pnpm-lock.yaml'),
        pnpmLock([
          {
            ref: 'file:../other.tgz',
            resolution: 'integrity: sha512-other, tarball: file:../other.tgz',
            version: RC_VERSION,
          },
        ]),
      ),
    );
    assert.deepEqual(problems, [
      `pnpm-lock.yaml: ${NAME}@file:../other.tgz is not the packed release candidate (its integrity is not the packed tarball's)`,
    ]);
  });

  describe('bundledDependencies in a pnpm lockfile (MD225)', () => {
    // The entry goes into `packages:`, before `snapshots:`, where pnpm writes it.
    const bundlingLock = (bundled, integrity) =>
      pnpmLock([
        { ref: 'file:../m.tgz', resolution: `integrity: ${integrity}, tarball: file:../m.tgz`, version: RC_VERSION },
      ]).replace(
        '\nsnapshots:',
        `\n  'bund@file:vendor/bund.tgz':\n    resolution: {integrity: sha512-b, tarball: file:vendor/bund.tgz}\n    version: 1.0.0\n    bundledDependencies${bundled}\n\nsnapshots:`,
      );

    it('names a dependency that bundles one of the five, whatever else it bundles', () => {
      const problems = run((copy, integrity) =>
        write(
          path.join(copy, 'pnpm-lock.yaml'),
          bundlingLock(
            ":\n      - left-pad\n      - '@efolusi/meridian-tokens'\n      - '@efolusi/meridian'",
            integrity,
          ),
        ),
      );
      assert.deepEqual(problems, [
        'pnpm-lock.yaml: bund@file:vendor/bund.tgz bundles @efolusi/meridian, so it brings its own copy',
      ]);
    });

    it('reads a flow list as well as a block list', () => {
      const problems = run((copy, integrity) =>
        write(path.join(copy, 'pnpm-lock.yaml'), bundlingLock(": [left-pad, '@efolusi/meridian']", integrity)),
      );
      assert.deepEqual(problems, [
        'pnpm-lock.yaml: bund@file:vendor/bund.tgz bundles @efolusi/meridian, so it brings its own copy',
      ]);
    });

    it('ignores a dependency that bundles other packages only', () => {
      assert.deepEqual(
        run((copy, integrity) =>
          write(path.join(copy, 'pnpm-lock.yaml'), bundlingLock(':\n      - left-pad', integrity)),
        ),
        [],
      );
    });

    it('refuses a dependency that bundles everything (`true`): the lockfile does not say what', () => {
      const problems = run((copy, integrity) =>
        write(path.join(copy, 'pnpm-lock.yaml'), bundlingLock(': true', integrity)),
      );
      assert.deepEqual(problems, [
        'pnpm-lock.yaml: bund@file:vendor/bund.tgz bundles all its dependencies, so the lockfile cannot say whether one is Meridian',
      ]);
    });
  });

  it('names a copy of Meridian that npm locked under another name (alias or folder dependency)', () => {
    const problems = run((copy, integrity) => {
      write(
        path.join(copy, 'package-lock.json'),
        JSON.stringify({
          packages: {
            [`node_modules/${NAME}`]: { version: RC_VERSION, resolved: 'file:../m.tgz', integrity },
            'node_modules/meridian-old': {
              name: NAME,
              version: '1.0.0',
              resolved: 'https://registry.npmjs.org/old.tgz',
            },
            'vendor/stale': { name: NAME, version: '1.0.0' },
          },
        }),
      );
    }, 'npm');
    assert.equal(problems.length, 2);
    assert.match(problems[0], /meridian-old is not the packed release candidate/);
    assert.match(problems[1], /vendor\/stale is not the packed release candidate/);
  });

  it('checks every node_modules entry of an npm lockfile, nested ones too', () => {
    const problems = run((copy, integrity) => {
      const ok = { version: RC_VERSION, resolved: 'file:../m.tgz', integrity };
      write(
        path.join(copy, 'package-lock.json'),
        JSON.stringify({
          packages: {
            [`node_modules/${NAME}`]: ok,
            [`packages/web/node_modules/${NAME}`]: ok,
            [`node_modules/dep/node_modules/${NAME}`]: {
              version: '2.9.0',
              resolved: 'https://registry.npmjs.org/x.tgz',
              integrity: 'sha512-zzz',
            },
            [`node_modules/stale`]: { version: '1.0.0' },
          },
        }),
      );
    }, 'npm');
    assert.deepEqual(problems, [
      `package-lock.json: node_modules/dep/node_modules/${NAME} is not the packed release candidate (it is not a file: tarball)`,
    ]);
  });
});

describe('findWorkspaceDirs', () => {
  it('reads the pnpm-workspace.yaml globs, minus its exclusions, and the root first', needsPnpm, () => {
    const dir = fakeWorkspaceConsumer();
    write(path.join(dir, 'apps', 'docs', 'package.json'), JSON.stringify({ name: 'fake-docs' }));
    write(path.join(dir, 'apps', 'not-a-package', 'readme.md'), 'x');
    assert.deepEqual(findWorkspaceDirs(dir), ['.', 'apps/docs', 'apps/web']);
  });

  it('reads the npm and yarn "workspaces" field, as an array or as { packages }', () => {
    for (const workspaces of [['packages/*'], { packages: ['packages/*'] }]) {
      const dir = fresh('ws');
      write(path.join(dir, 'package.json'), JSON.stringify({ name: 'root', workspaces }));
      write(path.join(dir, 'packages', 'a', 'package.json'), JSON.stringify({ name: 'a' }));
      write(path.join(dir, 'packages', 'deep', 'b', 'package.json'), JSON.stringify({ name: 'b' }));
      assert.deepEqual(findWorkspaceDirs(dir), ['.', 'packages/a']);
    }
  });

  it('matches "**" at any depth and never enters node_modules', () => {
    const dir = fresh('ws');
    write(path.join(dir, 'package.json'), JSON.stringify({ name: 'root', workspaces: ['libs/**'] }));
    write(path.join(dir, 'libs', 'a', 'package.json'), JSON.stringify({ name: 'a' }));
    write(path.join(dir, 'libs', 'x', 'y', 'package.json'), JSON.stringify({ name: 'y' }));
    write(path.join(dir, 'libs', 'a', 'node_modules', 'dep', 'package.json'), JSON.stringify({ name: 'dep' }));
    assert.deepEqual(findWorkspaceDirs(dir), ['.', 'libs/a', 'libs/x/y']);
  });

  it('is just the root for a single-package consumer', () => {
    assert.deepEqual(findWorkspaceDirs(fakeConsumer()), ['.']);
  });
});

describe('pinnedPackages and prepareConsumerCopy in a workspace', () => {
  const names = Object.values(NAMES);
  const tarballs = names.map((name) => ({ name, version: RC_VERSION, file: `/packed/${name.split('/')[1]}.tgz` }));

  it('pins the packages a workspace package names, in the field it names them, and no others', needsPnpm, () => {
    const consumer = fakeWorkspaceConsumer();
    write(
      path.join(consumer, 'apps', 'dev', 'package.json'),
      JSON.stringify({ name: 'fake-dev', devDependencies: { '@efolusi/meridian-tokens': '1.0.0', left: '1.0.0' } }),
    );
    write(
      path.join(consumer, 'apps', 'plain', 'package.json'),
      JSON.stringify({ name: 'fake-plain', dependencies: { left: '1.0.0' } }),
    );

    const copy = prepareConsumerCopy({ consumerDir: consumer, workDir: fresh('copy'), tarballs });
    const read = (dir) => JSON.parse(fs.readFileSync(path.join(copy, dir, 'package.json'), 'utf8'));

    assert.equal(read('apps/web').dependencies['@efolusi/meridian'], 'file:/packed/meridian.tgz');
    assert.deepEqual(read('apps/dev').devDependencies, {
      '@efolusi/meridian-tokens': 'file:/packed/meridian-tokens.tgz',
      left: '1.0.0',
    });
    assert.equal(read('apps/dev').dependencies, undefined, 'a dev dependency stays a dev dependency');
    assert.deepEqual(read('apps/plain'), { name: 'fake-plain', dependencies: { left: '1.0.0' } });
    assert.equal(read('apps/ignored').dependencies['@efolusi/meridian'], '1.0.0', 'an excluded package is left alone');
    assert.deepEqual(
      pinnedPackages(copy, names).map((p) => p.dir),
      ['.', 'apps/dev', 'apps/web'],
    );
  });
});

describe('resolvedVersionProblems', () => {
  const NAME = '@efolusi/meridian';
  const install = (copy, dir, version) =>
    write(path.join(copy, dir, 'node_modules', NAME, 'package.json'), JSON.stringify({ name: NAME, version }));
  const pnpmLock = (rows) =>
    `lockfileVersion: '9.0'\n\nimporters:\n${rows
      .map(
        ([dir, version]) =>
          `\n  ${dir}:\n    dependencies:\n      '${NAME}':\n        specifier: x\n        version: ${version}\n`,
      )
      .join(
        '',
      )}\npackages:\n\n  '${NAME}@file:../m.tgz':\n    resolution: {tarball: file:../m.tgz}\n    version: ${RC_VERSION}\n\n  '${NAME}@1.0.0':\n    resolution: {integrity: x}\n\nsnapshots:\n\n  '${NAME}@file:../m.tgz': {}\n`;
  const pinned = [
    { dir: '.', names: [NAME] },
    { dir: 'apps/web', names: [NAME] },
  ];

  it('is empty when every package has the candidate in node_modules and in the pnpm lockfile', () => {
    const copy = fresh('resolved');
    install(copy, '.', RC_VERSION);
    install(copy, 'apps/web', RC_VERSION);
    write(
      path.join(copy, 'pnpm-lock.yaml'),
      pnpmLock([
        ['.', 'file:../m.tgz'],
        ['apps/web', 'file:../m.tgz'],
      ]),
    );
    assert.deepEqual(resolvedVersionProblems({ copy, pinned, version: RC_VERSION, packageManager: 'pnpm' }), []);
  });

  it('names a package whose node_modules holds another version, or none (pnpm never reads a parent)', () => {
    const copy = fresh('resolved');
    install(copy, '.', RC_VERSION);
    write(path.join(copy, 'pnpm-lock.yaml'), pnpmLock([['.', 'file:../m.tgz']]));
    assert.deepEqual(resolvedVersionProblems({ copy, pinned, version: RC_VERSION, packageManager: 'pnpm' }), [
      `apps/web: installed ${NAME}@nothing, expected the packed release candidate ${RC_VERSION}`,
    ]);
    install(copy, 'apps/web', '1.0.0');
    assert.deepEqual(resolvedVersionProblems({ copy, pinned, version: RC_VERSION, packageManager: 'pnpm' }), [
      `apps/web: installed ${NAME}@1.0.0, expected the packed release candidate ${RC_VERSION}`,
    ]);
  });

  it('reads a pnpm lockfile entry that carries a peer-dependency suffix (found on sso web)', () => {
    const copy = fresh('resolved');
    install(copy, '.', RC_VERSION);
    install(copy, 'apps/web', RC_VERSION);
    const suffix = '(@types/react@18.3.31)(react-dom@18.3.1(react@18.3.1))(react@18.3.1)';
    write(
      path.join(copy, 'pnpm-lock.yaml'),
      pnpmLock([
        ['.', 'file:../m.tgz'],
        ['apps/web', `file:../m.tgz${suffix}`],
      ]),
    );
    assert.deepEqual(resolvedVersionProblems({ copy, pinned, version: RC_VERSION, packageManager: 'pnpm' }), []);
  });

  it('names a package the pnpm lockfile resolves to a registry version although node_modules is right', () => {
    const copy = fresh('resolved');
    install(copy, '.', RC_VERSION);
    install(copy, 'apps/web', RC_VERSION);
    write(
      path.join(copy, 'pnpm-lock.yaml'),
      pnpmLock([
        ['.', 'file:../m.tgz'],
        ['apps/web', '1.0.0'],
      ]),
    );
    assert.deepEqual(resolvedVersionProblems({ copy, pinned, version: RC_VERSION, packageManager: 'pnpm' }), [
      `apps/web: pnpm-lock.yaml resolves ${NAME}@1.0.0, expected the packed release candidate ${RC_VERSION}`,
    ]);
  });

  it('names a package the npm lockfile resolves to another version, looking up through parent node_modules', () => {
    const copy = fresh('resolved');
    install(copy, '.', RC_VERSION);
    const lock = (webVersion) =>
      JSON.stringify({
        packages: {
          [`node_modules/${NAME}`]: { version: RC_VERSION, resolved: 'file:../m.tgz' },
          ...(webVersion
            ? { [`apps/web/node_modules/${NAME}`]: { version: webVersion, resolved: 'file:../m.tgz' } }
            : {}),
        },
      });
    write(path.join(copy, 'package-lock.json'), lock(null));
    assert.deepEqual(resolvedVersionProblems({ copy, pinned, version: RC_VERSION, packageManager: 'npm' }), []);
    write(path.join(copy, 'package-lock.json'), lock('1.0.0'));
    install(copy, 'apps/web', RC_VERSION);
    assert.deepEqual(resolvedVersionProblems({ copy, pinned, version: RC_VERSION, packageManager: 'npm' }), [
      `apps/web: package-lock.json resolves ${NAME}@1.0.0, expected the packed release candidate ${RC_VERSION}`,
    ]);
  });

  it('names a package whose lockfile holds the candidate version from the registry, not from the tarball', () => {
    const copy = fresh('resolved');
    install(copy, '.', RC_VERSION);
    install(copy, 'apps/web', RC_VERSION);
    write(
      path.join(copy, 'pnpm-lock.yaml'),
      pnpmLock([
        ['.', 'file:../m.tgz'],
        ['apps/web', RC_VERSION],
      ]),
    );
    assert.deepEqual(resolvedVersionProblems({ copy, pinned, version: RC_VERSION, packageManager: 'pnpm' }), [
      `apps/web: pnpm-lock.yaml resolves ${NAME}@${RC_VERSION} from ${RC_VERSION}, not from the packed tarball`,
    ]);

    const lock = {
      packages: { [`node_modules/${NAME}`]: { version: RC_VERSION, resolved: 'https://registry.npmjs.org/x.tgz' } },
    };
    write(path.join(copy, 'package-lock.json'), JSON.stringify(lock));
    assert.deepEqual(
      resolvedVersionProblems({ copy, pinned: [pinned[0]], version: RC_VERSION, packageManager: 'npm' }),
      [
        `.: package-lock.json resolves ${NAME}@${RC_VERSION} from https://registry.npmjs.org/x.tgz, not from the packed tarball`,
      ],
    );
  });

  it('fails a package when there is no lockfile to check it in', () => {
    const copy = fresh('resolved');
    install(copy, '.', RC_VERSION);
    assert.deepEqual(
      resolvedVersionProblems({ copy, pinned: [pinned[0]], version: RC_VERSION, packageManager: 'pnpm' }),
      [`.: no pnpm-lock.yaml after the install, so ${NAME} cannot be checked in it`],
    );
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

  it(
    'workspace: pins every package that names Meridian, and says which version it resolved and in how many packages',
    needsPnpm,
    () => {
      const consumer = fakeWorkspaceConsumer();
      const before = fingerprint(consumer);
      const result = runConsumerCheck({ root: fakeRoot(), consumerDir: consumer, log: quiet });

      assert.equal(result.ok, true, result.output);
      assert.equal(result.packageManager, 'pnpm');
      assert.deepEqual(result.checked, ['.', 'apps/web'], 'the excluded apps/ignored is neither pinned nor counted');
      assert.match(summaryLine(result), /resolved 9\.9\.9 in 2 packages/);
      assert.equal(fingerprint(consumer), before, 'the consumer repository must not change');
    },
  );

  it(
    'workspace: fails at install, naming each package, when something makes apps/web resolve another version',
    needsPnpm,
    () => {
      const consumer = fakeWorkspaceConsumer({ forceStale: true });
      const result = runConsumerCheck({ root: fakeRoot(), consumerDir: consumer, log: quiet });

      assert.equal(result.ok, false, 'a stale version in a workspace package must never pass');
      assert.equal(result.stage, 'install');
      assert.match(
        result.output,
        /^apps\/web: installed @efolusi\/meridian@1\.0\.0, expected the packed release candidate 9\.9\.9$/m,
      );
      assert.match(summaryLine(result), /^consumer build FAIL: .*failed at install$/);
    },
  );

  it('npm workspace: pins the workspace package, and checks it in package-lock.json', () => {
    const consumer = fakeNpmWorkspaceConsumer();
    const result = runConsumerCheck({ root: fakeRoot(), consumerDir: consumer, log: quiet });

    assert.equal(result.ok, true, result.output);
    assert.equal(result.packageManager, 'npm');
    assert.deepEqual(result.checked, ['.', 'packages/web']);
    assert.match(summaryLine(result), /resolved 9\.9\.9 in 2 packages/);
  });

  it('single package: the summary names the version and one package', () => {
    const result = runConsumerCheck({ root: fakeRoot(), consumerDir: fakeConsumer(), log: quiet });
    assert.equal(result.ok, true, result.output);
    assert.deepEqual(result.checked, ['.']);
    assert.match(summaryLine(result), /resolved 9\.9\.9 in 1 package\b/);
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

describe('runConsumerCheck: second copies, peers, unsupported managers, and a case only each check can fail', () => {
  const env = {
    npm_config_registry: 'http://127.0.0.1:9/',
    pnpm_config_registry: 'http://127.0.0.1:9/',
    npm_config_fetch_retries: '0',
    pnpm_config_fetch_retries: '0',
  };
  const saved = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  // A registry nobody answers on: a copy the gate does not pin cannot be fetched, so it shows as a failure.
  before(() => Object.assign(process.env, env));
  after(() =>
    Object.keys(env).forEach((k) => (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]))),
  );

  for (const packageManager of ['pnpm', 'npm']) {
    it(
      `${packageManager}: a dependency of the consumer that itself depends on an old Meridian gets the candidate too`,
      packageManager === 'pnpm' ? needsPnpm : {},
      () => {
        const result = runConsumerCheck({
          root: fakeRoot(),
          consumerDir: transitiveWorkspace(packageManager),
          log: quiet,
        });
        assert.equal(result.ok, true, result.output);
        assert.equal(result.stage, 'build');
      },
    );

    it(
      `${packageManager}: a member that names Meridian only as a peer dependency is pinned, installed from the tarball and counted`,
      packageManager === 'pnpm' ? needsPnpm : {},
      () => {
        const result = runConsumerCheck({ root: fakeRoot(), consumerDir: peerWorkspace(packageManager), log: quiet });
        assert.equal(result.ok, true, result.output);
        assert.deepEqual(result.checked, ['.', packageManager === 'pnpm' ? 'apps/web' : 'packages/web']);
      },
    );
  }

  it('a consumer on yarn or bun fails at prepare, after the pack, saying it is unsupported, and is not installed with npm', () => {
    for (const lock of ['yarn.lock', 'bun.lock']) {
      const consumer = fakeConsumer();
      write(path.join(consumer, lock), '');
      const result = runConsumerCheck({ root: fakeRoot(), consumerDir: consumer, log: quiet });
      assert.equal(result.ok, false);
      assert.equal(result.stage, 'prepare');
      assert.equal(result.packages.length, 5, 'the five packages were packed before the manager was refused');
      assert.match(result.output, new RegExp(`unsupported package manager: ${lock.split('.')[0]}`));
      assert.match(summaryLine(result), /failed at prepare$/);
    }
  });

  // MD226: each of the three checks after the install has one case that only it can fail.
  it('npm: a nested override that keeps an old Meridian under a dependency fails on the lockfile scan alone', () => {
    const result = runConsumerCheck({ root: fakeRoot(), consumerDir: nestedOverrideConsumer(), log: quiet });
    assert.equal(result.ok, false, 'the second, stale copy under depx must not pass');
    assert.equal(result.stage, 'install');
    assert.match(
      result.output,
      /^package-lock\.json: .*node_modules\/@efolusi\/meridian is not the packed release candidate \(/m,
    );
    assert.doesNotMatch(result.output, /installed @efolusi\/meridian@/, 'the root resolved the candidate');
  });

  it(
    'pnpm: a member that pnpm does not list but the lockfile knows fails on the member cross-check alone',
    needsPnpm,
    () => {
      const consumer = unlistedMemberWorkspace();
      // pnpm_config_filter makes `pnpm ls -r` list apps/web only; the install still locks both members.
      const saved = process.env.pnpm_config_filter;
      process.env.pnpm_config_filter = 'fake-web';
      let result;
      try {
        result = runConsumerCheck({ root: fakeRoot(), consumerDir: consumer, log: quiet });
      } finally {
        if (saved === undefined) delete process.env.pnpm_config_filter;
        else process.env.pnpm_config_filter = saved;
      }
      assert.equal(result.ok, false, 'a member the gate did not list was neither pinned nor checked');
      assert.equal(result.stage, 'install');
      assert.equal(
        result.output,
        'apps/other: a workspace package of the lockfile that the gate did not find, so it was neither pinned nor checked',
      );
    },
  );

  // MD225
  it(
    'pnpm: a dependency that bundles an old Meridian in its tarball fails, naming the dependency and the package',
    needsPnpm,
    () => {
      const result = runConsumerCheck({
        root: fakeRoot(),
        consumerDir: bundledCopyConsumer(['@efolusi/meridian']),
        log: quiet,
      });
      assert.equal(result.ok, false, 'a bundled copy of Meridian must not pass');
      assert.equal(result.stage, 'install');
      assert.match(
        result.output,
        /^pnpm-lock\.yaml: bund@file:vendor\/bund-1\.0\.0\.tgz bundles @efolusi\/meridian, so it brings its own copy$/m,
      );
    },
  );

  // MD227
  it('pnpm: sharedWorkspaceLockfile false is refused at prepare with a message that says why', needsPnpm, () => {
    const consumer = fakeWorkspaceConsumer();
    fs.appendFileSync(path.join(consumer, 'pnpm-workspace.yaml'), 'sharedWorkspaceLockfile: false\n');
    const result = runConsumerCheck({ root: fakeRoot(), consumerDir: consumer, log: quiet });
    assert.equal(result.ok, false);
    assert.equal(result.stage, 'prepare');
    assert.match(result.output, /sharedWorkspaceLockfile: false/);
    assert.match(result.output, /one lockfile/);
    assert.doesNotMatch(result.output, /JSON|Unexpected/, 'not a parser error');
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

describe('the limit of the bundled-copy check (MD244)', () => {
  // The pnpm lockfile names what a tarball bundles one level deep (`bundledDependencies`), not what the
  // bundled packages carry inside: A bundles `foo`, `foo` carries Meridian, the lockfile names `foo` only.
  // The gate does not read tarballs, so it passes that case ('ignores a dependency that bundles other
  // packages only' above); RELEASING.md says so, so a release is not signed off on a claim the gate does not make.
  it('RELEASING.md says the gate does not see a Meridian bundled one level further down', () => {
    const releasing = fs.readFileSync(path.join(path.dirname(SCRIPT), '..', 'RELEASING.md'), 'utf8');
    const section = releasing.slice(releasing.indexOf('## A real consumer builds on the release candidate'));
    const limit = section.slice(0, section.indexOf('\n## ', 1)).replace(/\s+/g, ' ');
    assert.match(limit, /bundled one level further down/);
    assert.match(limit, /does not open tarballs/);
    assert.match(limit, /npm pack --dry-run --json/);
  });
});
