#!/usr/bin/env node
// MD155: build one real consumer against the packed release candidate.
//
// The gates in check_all.mjs prove the packages import and resolve. They do not
// prove that a real application still builds on them. This gate does that:
//
//   1. npm pack the five lockstep packages (the same folders publish.yml packs).
//   2. Copy the consumer to a temporary directory and point its dependencies at
//      the five tarballs.
//   3. Install and run the consumer's own `build` script there.
//
// The consumer's own directory is only read, never written. A build error, an
// install error, or a missing dist/ folder fails the gate.
//
//   node scripts/check_consumer_build.mjs --consumer <path to the consumer>
//   MERIDIAN_CONSUMER_DIR=<path> node scripts/check_consumer_build.mjs
//
// Options:
//   --report <file>   also write the result as JSON
//   --keep            keep the temporary copy (for debugging)
//
// Run `npm run check` first: it builds every dist/ folder this script packs.
// The packages come from this checkout; nothing is installed from the registry
// except the packages' own third-party dependencies (recharts, @babel/parser).
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The five lockstep packages, in the order publish.yml packs them. The MCP server
// is versioned on its own and is not part of what a consumer installs.
export const PACKAGE_DIRS = [
  'dist',
  'packages/tokens/dist',
  'packages/icons/dist',
  'packages/guard/dist',
  'packages/cli/dist',
];

// What a consumer's installed tree and secrets must not bring into the copy.
const SKIPPED = new Set(['node_modules', '.git', '.next', '.open-next', '.wrangler', '.turbo', '.npmrc', '.dev.vars']);
const isSkipped = (name) => SKIPPED.has(name) || name === '.env' || name.startsWith('.env.');

const TAIL_LINES = 60;
const tail = (text) => text.trim().split('\n').slice(-TAIL_LINES).join('\n');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// pnpm and npm are not interchangeable here: each consumer installs with its own. yarn and bun
// are named so the gate can refuse them instead of installing a yarn consumer with npm.
export function detectPackageManager(dir) {
  if (fs.existsSync(path.join(dir, 'pnpm-lock.yaml'))) return 'pnpm';
  if (fs.existsSync(path.join(dir, 'package-lock.json'))) return 'npm';
  if (fs.existsSync(path.join(dir, 'yarn.lock'))) return 'yarn';
  if (fs.existsSync(path.join(dir, 'bun.lock')) || fs.existsSync(path.join(dir, 'bun.lockb'))) return 'bun';
  const manifest = path.join(dir, 'package.json');
  const declared = fs.existsSync(manifest) ? String(readJson(manifest).packageManager ?? '') : '';
  for (const manager of ['pnpm', 'yarn', 'bun']) if (declared.startsWith(`${manager}@`)) return manager;
  return 'npm';
}

// Windows resolves npm and pnpm to .cmd shims, which only a shell can start.
function exec(cmd, args, { cwd, env }) {
  const run = spawnSync(cmd, args, {
    cwd,
    env,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    shell: process.platform === 'win32',
  });
  const output = `${run.stdout ?? ''}${run.stderr ?? ''}${run.error ? `\n${run.error.message}` : ''}`;
  return { ok: run.status === 0, output, stdout: run.stdout ?? '', stderr: run.stderr ?? '' };
}

/** npm pack every package folder into outDir. Returns name, version and file per package. */
export function packPackages({ root, dirs = PACKAGE_DIRS, outDir }) {
  const missing = dirs.filter((d) => !fs.existsSync(path.join(root, d, 'package.json')));
  if (missing.length) {
    throw new Error(`not built: ${missing.join(', ')}. Run "npm run check" (or the build_* scripts) first.`);
  }
  fs.mkdirSync(outDir, { recursive: true });
  return dirs.map((d) => {
    const { name, version } = readJson(path.join(root, d, 'package.json'));
    const run = exec('npm', ['pack', `./${d}`, '--pack-destination', outDir, '--json', '--ignore-scripts'], {
      cwd: root,
      env: process.env,
    });
    if (!run.ok) throw new Error(`npm pack ./${d} failed:\n${tail(run.output)}`);
    const [{ filename }] = JSON.parse(run.output.slice(run.output.indexOf('[')));
    return { name, version, file: path.join(outDir, filename) };
  });
}

const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies'];

const posix = (p) => p.split(path.sep).join('/');

// With `sharedWorkspaceLockfile: false` pnpm prints one list per package and keeps one lockfile per package.
// The gate reads one lockfile, so that setting is refused here with its name rather than a parser error (MD227).
function listedProjects(stdout) {
  try {
    return JSON.parse(stdout);
  } catch {
    throw new Error(
      'pnpm did not print one list of the workspace packages. With sharedWorkspaceLockfile: false it prints one per package ' +
        'and keeps one lockfile per package; the gate reads one lockfile, so it cannot check that workspace.',
    );
  }
}

/**
 * The package directories of a workspace consumer, relative and with "/", the root "."
 * first. The members come from the package manager itself (`pnpm ls -r`, `npm exec
 * --workspaces`), so every layout it reads is found: flow lists, braces, comments, "!"
 * exclusions. A single-package consumer is just ["."]. Throws when the tool fails, because
 * a member that is not listed is neither pinned nor checked (MD222).
 */
export function findWorkspaceDirs(dir, packageManager = detectPackageManager(dir)) {
  let run;
  if (packageManager === 'pnpm') {
    if (!fs.existsSync(path.join(dir, 'pnpm-workspace.yaml'))) return ['.'];
    run = exec('pnpm', ['ls', '-r', '--json', '--depth=-1'], { cwd: dir, env: process.env });
  } else {
    if (!readJson(path.join(dir, 'package.json')).workspaces) return ['.'];
    run = exec('npm', ['exec', '--workspaces', '--offline', '-c', 'node -p "process.cwd()"'], {
      cwd: dir,
      env: process.env,
    });
  }
  if (!run.ok) throw new Error(`could not list the workspace packages with ${packageManager}:\n${tail(run.output)}`);
  const listed =
    packageManager === 'pnpm'
      ? listedProjects(run.stdout).map((project) => project.path)
      : run.stdout
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);
  const real = fs.realpathSync(dir);
  const members = new Set(listed.map((p) => posix(path.relative(real, fs.realpathSync(p)))).filter(Boolean));
  return ['.', ...[...members].sort()];
}

// A pnpmfile (`.pnpmfile.cjs`, where pnpm looks for it, so `pnpm run` agrees with `pnpm install` about
// its checksum): every package the install reads, a workspace member or a dependency of a dependency,
// gets the five packages as the tarballs. pnpm 11 reads no overrides from package.json, and an override
// in pnpm-workspace.yaml would need that file edited, so a hook it is. The consumer's own .pnpmfile.cjs,
// if any, is kept beside it and runs first. A package that names one of the five only as a peer gets it
// as a dependency, because pnpm would install a registry copy for the peer.
const PNPMFILE = '.pnpmfile.cjs';
const CONSUMER_PNPMFILE = '.meridian-gate.consumer.pnpmfile.cjs';
function writePnpmfile(copy, tarballs) {
  const file = path.join(copy, PNPMFILE);
  const own = path.join(copy, CONSUMER_PNPMFILE);
  if (fs.existsSync(file)) fs.renameSync(file, own);
  const specs = Object.fromEntries(tarballs.map((t) => [t.name, `file:${t.file}`]));
  fs.writeFileSync(
    file,
    `const inner = ${fs.existsSync(own) ? `require(${JSON.stringify(own)})` : '{}'};
const specs = ${JSON.stringify(specs)};
module.exports = {
  ...inner,
  hooks: {
    ...inner.hooks,
    async readPackage(pkg, context) {
      const next = (inner.hooks?.readPackage ? await inner.hooks.readPackage(pkg, context) : pkg) ?? pkg;
      for (const [name, spec] of Object.entries(specs)) {
        let named = false;
        for (const field of ${JSON.stringify(DEPENDENCY_FIELDS)}) {
          if (next[field]?.[name] === undefined) continue;
          next[field][name] = spec;
          named = true;
        }
        if (!named && next.peerDependencies?.[name] !== undefined) next.dependencies = { ...next.dependencies, [name]: spec };
      }
      return next;
    },
  },
};
`,
  );
  return file;
}

/**
 * Copy the consumer into workDir without its installed tree or secrets, and point
 * the packages at their tarballs: all five in the root package.json, and in every other
 * workspace package the ones it already names (MD222: sso web pins Meridian in
 * apps/web, not in its root), a peer-only mention as a dev dependency. A copy of the five
 * packages deeper in the tree is replaced too: by npm `overrides` in the root package.json,
 * by a pnpmfile for pnpm. Returns the copy's path. The source stays untouched.
 */
export function prepareConsumerCopy({ consumerDir, workDir, tarballs }) {
  const copy = path.join(workDir, 'consumer');
  fs.cpSync(consumerDir, copy, {
    recursive: true,
    filter: (src) => src === consumerDir || !isSkipped(path.basename(src)),
  });
  const packageManager = detectPackageManager(copy);
  const manifestFile = path.join(copy, 'package.json');
  const manifest = readJson(manifestFile);
  manifest.dependencies = { ...manifest.dependencies };
  for (const t of tarballs) {
    // A package the consumer lists as a dev or optional dependency must not be pinned twice.
    delete manifest.devDependencies?.[t.name];
    delete manifest.optionalDependencies?.[t.name];
    manifest.dependencies[t.name] = `file:${t.file}`;
  }
  if (packageManager === 'npm') {
    manifest.overrides = { ...manifest.overrides };
    for (const t of tarballs) manifest.overrides[t.name] = `file:${t.file}`;
  }
  fs.writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);

  for (const dir of findWorkspaceDirs(copy, packageManager).slice(1)) {
    const file = path.join(copy, dir, 'package.json');
    const member = readJson(file);
    let changed = false;
    for (const t of tarballs) {
      let named = false;
      for (const field of DEPENDENCY_FIELDS) {
        if (member[field]?.[t.name] === undefined) continue;
        member[field][t.name] = `file:${t.file}`;
        named = true;
      }
      if (!named && member.peerDependencies?.[t.name] !== undefined) {
        member.devDependencies = { ...member.devDependencies, [t.name]: `file:${t.file}` };
        named = true;
      }
      changed ||= named;
    }
    if (changed) fs.writeFileSync(file, `${JSON.stringify(member, null, 2)}\n`);
  }
  if (packageManager === 'pnpm') writePnpmfile(copy, tarballs);
  return copy;
}

/** The package directories of the copy that name one of the five packages, with the names they pin. */
export function pinnedPackages(copy, names, members = findWorkspaceDirs(copy)) {
  const pinned = [];
  for (const dir of members) {
    const manifest = readJson(path.join(copy, dir, 'package.json'));
    const own = names.filter((n) => DEPENDENCY_FIELDS.some((f) => manifest[f]?.[n] !== undefined));
    if (own.length) pinned.push({ dir, names: own });
  }
  return pinned;
}

const unquote = (text) => text.trim().replace(/^(['"])(.*)\1$/, '$2');

// The two parts of a pnpm lockfile the gate reads: `importers` (workspace dir to its direct
// dependencies' versions) and `packages` (key to version, integrity, tarball or folder, and the
// dependencies a tarball bundles).
function parsePnpmLock(lockText) {
  const importers = new Map();
  const packages = new Map();
  let section = '';
  let importer = null;
  let dependency = null;
  let entry = null;
  for (const line of lockText.split('\n')) {
    const indent = line.length - line.trimStart().length;
    const text = line.trim();
    if (!text || text.startsWith('#')) continue;
    if (indent === 0) {
      section = text.replace(/:.*$/, '');
    } else if (section === 'importers') {
      if (indent === 2) {
        importer = unquote(text.replace(/:.*$/, ''));
        importers.set(importer, new Map());
      } else if (indent === 6) dependency = unquote(text.replace(/:$/, ''));
      else if (indent === 8 && dependency && text.startsWith('version:'))
        importers.get(importer).set(dependency, unquote(text.slice('version:'.length)));
    } else if (section === 'packages') {
      if (indent === 2) {
        entry = {};
        packages.set(unquote(text.replace(/:$/, '')), entry);
      } else if (indent === 4 && text.startsWith('version:')) entry.version = unquote(text.slice('version:'.length));
      else if (indent === 4 && text.startsWith('bundledDependencies:')) {
        // A block list (the items follow), a flow list, or `true` for every dependency.
        const rest = text.slice('bundledDependencies:'.length).trim();
        entry.bundled =
          rest === 'true'
            ? true
            : rest
                .replace(/^\[|\]$/g, '')
                .split(',')
                .map(unquote)
                .filter(Boolean);
      } else if (indent === 6 && Array.isArray(entry.bundled) && text.startsWith('- '))
        entry.bundled.push(unquote(text.slice(2)));
      else if (indent === 4 && text.startsWith('resolution:')) {
        entry.integrity = text.match(/integrity:\s*([^,}\s]+)/)?.[1];
        entry.tarball = text.match(/tarball:\s*([^,}\s]+)/)?.[1];
      }
    }
  }
  return { importers, packages };
}

// What a pnpm lockfile resolves `name` to for one importer: { version, source }. A tarball shows
// as `file:...` with its version under `packages:`; the source tells it from a registry copy.
function pnpmLockedVersion(lockText, dir, name) {
  const { importers, packages } = parsePnpmLock(lockText);
  const raw = importers.get(dir)?.get(name);
  if (raw === undefined) return null;
  // A package with peer dependencies carries them as a suffix: `file:../m.tgz(react@18.3.1)`.
  const source = raw.replace(/\(.*$/, '');
  return { version: packages.get(`${name}@${source}`)?.version ?? source, source };
}

// What a package-lock.json resolves `name` to as seen from `dir`: { version, source }, from its own node_modules, then each parent's.
function npmLockedVersion(lock, dir, name) {
  let here = dir === '.' ? '' : dir;
  for (;;) {
    const found = lock.packages?.[`${here ? `${here}/` : ''}node_modules/${name}`];
    if (found) return { version: found.version ?? null, source: found.resolved ?? null };
    if (!here) return null;
    here = here.includes('/') ? here.slice(0, here.lastIndexOf('/')) : '';
  }
}

// The installed version, from the package's own node_modules. npm hoists into a parent's
// node_modules, pnpm never does, so only npm looks further up.
function installedVersion(copy, dir, name, packageManager) {
  let here = dir === '.' ? '' : dir;
  for (;;) {
    const file = path.join(copy, here, 'node_modules', name, 'package.json');
    if (fs.existsSync(file)) return readJson(file).version;
    if (packageManager !== 'npm' || !here) return null;
    here = here.includes('/') ? here.slice(0, here.lastIndexOf('/')) : '';
  }
}

const LOCKFILES = { pnpm: 'pnpm-lock.yaml', npm: 'package-lock.json' };

/**
 * Prove that every package which pins the candidate resolved the candidate: in its
 * node_modules and in the lockfile. Returns the problems, one line each; none means
 * all of them resolved it.
 */
export function resolvedVersionProblems({ copy, pinned, version, packageManager }) {
  const problems = [];
  const lockFile = path.join(copy, LOCKFILES[packageManager]);
  const lockText = fs.existsSync(lockFile) ? fs.readFileSync(lockFile, 'utf8') : null;
  const npmLock = packageManager === 'npm' && lockText ? JSON.parse(lockText) : null;
  const lockName = path.basename(lockFile);
  for (const { dir, names } of pinned) {
    for (const name of names) {
      const installed = installedVersion(copy, dir, name, packageManager);
      if (installed !== version) {
        problems.push(
          `${dir}: installed ${name}@${installed ?? 'nothing'}, expected the packed release candidate ${version}`,
        );
        continue;
      }
      if (!lockText) {
        problems.push(`${dir}: no ${lockName} after the install, so ${name} cannot be checked in it`);
        continue;
      }
      const locked = npmLock ? npmLockedVersion(npmLock, dir, name) : pnpmLockedVersion(lockText, dir, name);
      if (locked?.version !== version) {
        problems.push(
          `${dir}: ${lockName} resolves ${name}@${locked?.version ?? 'nothing'}, expected the packed release candidate ${version}`,
        );
      } else if (!String(locked.source).startsWith('file:')) {
        problems.push(
          `${dir}: ${lockName} resolves ${name}@${version} from ${locked.source ?? 'no source'}, not from the packed tarball`,
        );
      }
    }
  }
  return problems;
}

const integrityOf = (file) => `sha512-${crypto.createHash('sha512').update(fs.readFileSync(file)).digest('base64')}`;

/**
 * Every copy of the five packages the lockfile holds, not only the direct ones of a
 * package, must be the packed tarball: a dependency of the consumer that asks for its own
 * Meridian would otherwise put a second, older copy into the build (MD222). The tarball is
 * recognised by its source, its version and the integrity of the packed file.
 */
export function lockfileCopyProblems({ copy, packageManager, version, tarballs }) {
  const lockFile = path.join(copy, LOCKFILES[packageManager]);
  if (!fs.existsSync(lockFile)) return [];
  const lockName = path.basename(lockFile);
  const integrity = new Map(tarballs.map((t) => [t.name, integrityOf(t.file)]));
  const why = (name, { source, version: found, integrity: sum }) => {
    if (!String(source).startsWith('file:')) return 'it is not a file: tarball';
    if (found !== version) return `its version is ${found ?? 'unknown'}`;
    if (sum !== integrity.get(name)) return "its integrity is not the packed tarball's";
    return null;
  };
  const problems = [];
  const text = fs.readFileSync(lockFile, 'utf8');
  if (packageManager === 'pnpm') {
    for (const [key, entry] of parsePnpmLock(text).packages) {
      // A bundled copy sits inside the dependency's tarball: the lockfile lists no package for it (MD225).
      if (entry.bundled === true) {
        problems.push(
          `${lockName}: ${key} bundles all its dependencies, so the lockfile cannot say whether one is Meridian`,
        );
      } else {
        for (const bundled of entry.bundled ?? [])
          if (integrity.has(bundled))
            problems.push(`${lockName}: ${key} bundles ${bundled}, so it brings its own copy`);
      }
      const at = key.indexOf('@', 1);
      const name = key.slice(0, at);
      if (!integrity.has(name)) continue;
      const reason = why(name, { source: key.slice(at + 1), version: entry.version, integrity: entry.integrity });
      if (reason) problems.push(`${lockName}: ${key} is not the packed release candidate (${reason})`);
    }
  } else {
    for (const [key, entry] of Object.entries(JSON.parse(text).packages ?? {})) {
      // An alias (`npm:@efolusi/meridian@1`) or a folder dependency sits under another key: its own name says what it is.
      const name = integrity.has(entry.name)
        ? entry.name
        : [...integrity.keys()].find((n) => key === `node_modules/${n}` || key.endsWith(`/node_modules/${n}`));
      if (!name) continue;
      const source = entry.link ? null : entry.resolved;
      const reason = why(name, { source, version: entry.version, integrity: entry.integrity });
      if (reason) problems.push(`${lockName}: ${key} is not the packed release candidate (${reason})`);
    }
  }
  return problems;
}

/** The workspace packages (not the root) that the lockfile after the install knows. */
export function lockedWorkspaceDirs({ copy, packageManager }) {
  if (packageManager === 'pnpm') {
    const lock = path.join(copy, 'pnpm-lock.yaml');
    if (!fs.existsSync(lock)) return [];
    return [...parsePnpmLock(fs.readFileSync(lock, 'utf8')).importers.keys()].filter((d) => d !== '.').sort();
  }
  const run = exec('npm', ['query', '.workspace', '--offline'], { cwd: copy, env: process.env });
  if (!run.ok) throw new Error(`could not list the workspace packages of the install with npm:\n${tail(run.output)}`);
  return JSON.parse(run.stdout)
    .map((w) => w.location)
    .sort();
}

/** A workspace package the lockfile knows but the gate did not return was neither pinned nor checked. */
export function workspaceLockProblems({ members, locked }) {
  return locked
    .filter((dir) => !members.includes(dir))
    .map(
      (dir) =>
        `${dir}: a workspace package of the lockfile that the gate did not find, so it was neither pinned nor checked`,
    );
}

function consumerSha(consumerDir) {
  try {
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: consumerDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (/^[0-9a-f]{40}$/.test(sha)) return sha;
  } catch {
    /* not a git checkout */
  }
  return null;
}

/**
 * Pack, install and build. Progress goes to `log` (stderr by default, so stdout is the
 * one result line). Never throws for a gate failure: it returns
 * { ok, stage, output, ... } so a caller can print one report line.
 * stage is the step that failed, or 'build' when everything passed.
 */
export function runConsumerCheck({
  root = ROOT,
  consumerDir,
  packageDirs = PACKAGE_DIRS,
  keep = false,
  tmpRoot = os.tmpdir(),
  log = console.error,
}) {
  const startedAt = Date.now();
  const consumer = readJson(path.join(consumerDir, 'package.json'));
  const packageManager = detectPackageManager(consumerDir);
  const sha = consumerSha(consumerDir);
  const result = {
    ok: false,
    stage: 'pack',
    output: '',
    consumer: consumer.name,
    consumerVersion: consumer.version,
    consumerSha: sha,
    packageManager,
    packages: [],
    checked: [],
    version: null,
  };
  const workDir = fs.mkdtempSync(path.join(tmpRoot, 'meridian-consumer-'));
  const finish = (stage, ok, output = '') =>
    Object.assign(result, { ok, stage, output, seconds: Math.round((Date.now() - startedAt) / 1000) });

  try {
    log(`pack ${packageDirs.length} packages`);
    let tarballs;
    try {
      tarballs = packPackages({ root, dirs: packageDirs, outDir: path.join(workDir, 'tarballs') });
    } catch (error) {
      return finish('pack', false, error.message);
    }
    // The report keeps names and versions; the tarball paths are temporary working state.
    result.packages = tarballs.map(({ name, version }) => ({ name, version }));
    const versions = [...new Set(result.packages.map((p) => p.version))];
    if (versions.length > 1) {
      const each = result.packages.map((p) => `${p.name}@${p.version}`).join(', ');
      return finish('pack', false, `the five packages move in lockstep but are at ${versions.join(' and ')}: ${each}`);
    }
    result.version = versions[0];

    if (!(packageManager in LOCKFILES)) {
      return finish(
        'prepare',
        false,
        `unsupported package manager: ${packageManager}. The gate installs a consumer with pnpm or npm only.`,
      );
    }
    let copy;
    let members;
    try {
      copy = prepareConsumerCopy({ consumerDir, workDir, tarballs });
      members = findWorkspaceDirs(copy, packageManager);
    } catch (error) {
      return finish('prepare', false, error.message);
    }
    const env = {
      ...process.env,
      CI: 'true',
      NEXT_TELEMETRY_DISABLED: '1',
      // Some consumers stamp the release sha at build time and refuse to build without one.
      GITHUB_SHA: process.env.GITHUB_SHA || sha || '0'.repeat(40),
    };

    const install =
      packageManager === 'pnpm'
        ? ['pnpm', ['install', '--no-frozen-lockfile']]
        : ['npm', ['install', '--no-audit', '--no-fund']];
    log(`${packageManager} install in a copy of ${consumer.name}`);
    const installed = exec(install[0], install[1], { cwd: copy, env });
    if (!installed.ok) return finish('install', false, tail(installed.output));

    // The registry version a package pins must not have been installed instead, in any
    // workspace package: the root alone is not proof (MD222).
    const pinned = pinnedPackages(
      copy,
      result.packages.map((p) => p.name),
      members,
    );
    let problems;
    try {
      problems = [
        ...resolvedVersionProblems({ copy, pinned, version: result.version, packageManager }),
        ...lockfileCopyProblems({ copy, packageManager, version: result.version, tarballs }),
        ...workspaceLockProblems({ members, locked: lockedWorkspaceDirs({ copy, packageManager }) }),
      ];
    } catch (error) {
      problems = [error.message];
    }
    if (problems.length) return finish('install', false, problems.join('\n'));
    result.checked = pinned.map((p) => p.dir);

    log(`${packageManager} run build`);
    const built = exec(packageManager, ['run', 'build'], { cwd: copy, env });
    return finish('build', built.ok, built.ok ? '' : tail(built.output));
  } finally {
    if (keep) log(`kept ${workDir}`);
    else fs.rmSync(workDir, { recursive: true, force: true });
  }
}

/** One line for the release report. */
export function summaryLine(r) {
  const who = `${r.consumer}@${r.consumerVersion}${r.consumerSha ? ` (${r.consumerSha.slice(0, 7)})` : ''}`;
  const rc = `Meridian release candidate ${r.version ?? 'not packed'} (${r.packages.length} tarballs, ${r.packageManager})`;
  return r.ok
    ? `consumer build PASS: ${who} builds on ${rc}, resolved ${r.version} in ${r.checked.length} package${r.checked.length === 1 ? '' : 's'}, in ${r.seconds}s`
    : `consumer build FAIL: ${who} on ${rc}, failed at ${r.stage}`;
}

function parseArgs(argv) {
  const args = { consumer: process.env.MERIDIAN_CONSUMER_DIR || '', report: '', keep: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--consumer') args.consumer = argv[++i] ?? '';
    else if (argv[i] === '--report') args.report = argv[++i] ?? '';
    else if (argv[i] === '--keep') args.keep = true;
    else throw new Error(`unknown option ${argv[i]}`);
  }
  return args;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
  if (!args.consumer) {
    console.error('Give the consumer to build: --consumer <path> or MERIDIAN_CONSUMER_DIR=<path>.');
    process.exit(2);
  }
  const consumerDir = path.resolve(args.consumer);
  if (!fs.existsSync(path.join(consumerDir, 'package.json'))) {
    console.error(`${consumerDir} has no package.json`);
    process.exit(2);
  }

  const result = runConsumerCheck({ consumerDir, keep: args.keep });
  const line = summaryLine(result);
  if (!result.ok) console.error(`\n${result.output}\n`);
  console.log(line);
  if (args.report) fs.writeFileSync(args.report, `${JSON.stringify({ ...result, summary: line }, null, 2)}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`);
  process.exit(result.ok ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
