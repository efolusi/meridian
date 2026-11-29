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

// pnpm and npm are not interchangeable here: each consumer installs with its own.
export function detectPackageManager(dir) {
  if (fs.existsSync(path.join(dir, 'pnpm-lock.yaml'))) return 'pnpm';
  if (fs.existsSync(path.join(dir, 'package-lock.json'))) return 'npm';
  const manifest = path.join(dir, 'package.json');
  if (fs.existsSync(manifest) && String(readJson(manifest).packageManager ?? '').startsWith('pnpm@')) return 'pnpm';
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
  return { ok: run.status === 0, output };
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

/**
 * Copy the consumer into workDir without its installed tree or secrets, and point
 * all five packages at their tarballs. Returns the copy's path. The source stays
 * untouched.
 */
export function prepareConsumerCopy({ consumerDir, workDir, tarballs }) {
  const copy = path.join(workDir, 'consumer');
  fs.cpSync(consumerDir, copy, {
    recursive: true,
    filter: (src) => src === consumerDir || !isSkipped(path.basename(src)),
  });
  const manifestFile = path.join(copy, 'package.json');
  const manifest = readJson(manifestFile);
  manifest.dependencies = { ...manifest.dependencies };
  for (const t of tarballs) {
    // A package the consumer lists as a dev dependency must not be pinned twice.
    delete manifest.devDependencies?.[t.name];
    manifest.dependencies[t.name] = `file:${t.file}`;
  }
  fs.writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  return copy;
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

    const copy = prepareConsumerCopy({ consumerDir, workDir, tarballs });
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

    // The registry version the consumer pins must not have been installed instead.
    const umbrella = readJson(path.join(copy, 'node_modules', '@efolusi', 'meridian', 'package.json'));
    if (umbrella.version !== result.version) {
      return finish(
        'install',
        false,
        `installed @efolusi/meridian@${umbrella.version}, expected the packed release candidate ${result.version}`,
      );
    }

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
    ? `consumer build PASS: ${who} builds on ${rc} in ${r.seconds}s`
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
