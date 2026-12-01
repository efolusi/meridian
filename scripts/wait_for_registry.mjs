#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);

// npm can accept a publish and show the version on the registry minutes later (v2.9.6: the mcp package took
// about 5 minutes). This is the wait for all packages together, not per package.
export const DEFAULT_TIMEOUT_MS = 15 * 60_000;

// The first publish of the CLI package is manual (RELEASING.md); until it is on npm, `Publish` skips it.
const CLI_PACKAGE = '@efolusi/meridian-cli';

// packages.tsv from the build job: file, name and version on each line, separated by tabs. The build job packs
// exactly these six packages, so any other shape is a build defect and fails here with a clear error.
export const EXPECTED_ROWS = 6;
const NAME = /^@efolusi\/[a-z0-9][a-z0-9._-]*$/;
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export function parsePackages(tsv) {
  const lines = tsv.split('\n').filter((line) => line.trim() !== '');
  if (lines.length !== EXPECTED_ROWS) {
    throw new Error(`packages.tsv must list ${EXPECTED_ROWS} rows, found ${lines.length}.`);
  }
  return lines.map((line, index) => {
    const fields = line.split('\t');
    const where = `packages.tsv line ${index + 1}`;
    if (fields.length !== 3)
      throw new Error(`${where}: expected 3 fields (file, name, version), found ${fields.length}.`);
    const [file, name, version] = fields;
    if (file === '') throw new Error(`${where}: the file is empty.`);
    if (!NAME.test(name)) throw new Error(`${where}: the name must start with @efolusi/ and hold a package name.`);
    if (!SEMVER.test(version)) throw new Error(`${where}: the version is not a semver version.`);
    return { file, name, version };
  });
}

export async function waitForRegistry({
  packages,
  view,
  skip = async () => false,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  intervalMs = 15_000,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now = Date.now,
  log = console.log,
}) {
  const start = now();
  const deadline = start + timeoutMs;
  let pending = [];
  for (const pkg of packages) {
    if (await skip(pkg.name)) {
      log(`${pkg.name} is not on npm yet, so it was skipped by Publish and is skipped here.`);
    } else {
      pending.push(pkg);
    }
  }

  while (pending.length > 0) {
    const missing = [];
    for (const pkg of pending) {
      let seen = false;
      try {
        seen = await view(pkg.name, pkg.version);
      } catch {
        // A 404 or a network error is the same answer as "not there yet".
      }
      if (seen) {
        log(`${pkg.name}@${pkg.version} is on the registry after ${Math.round((now() - start) / 1000)} s`);
      } else {
        missing.push(pkg);
      }
    }
    pending = missing;
    if (pending.length === 0) break;
    if (now() >= deadline) {
      const names = pending.map((pkg) => `${pkg.name}@${pkg.version}`).join(', ');
      throw new Error(
        `${names} still not on the registry after waiting ${Math.round(timeoutMs / 60_000)} minutes. ` +
          'npm accepted the publish, so the registry may be slow, or the publish job skipped the version: see RELEASING.md.',
      );
    }
    log(`waiting for the registry: ${pending.map((pkg) => `${pkg.name}@${pkg.version}`).join(', ')}`);
    await sleep(Math.min(intervalMs, deadline - now()));
  }
}

// A hung npm must not hold the job until its own timeout.
export const NPM_TIMEOUT_MS = 60_000;

// npm prints `npm error code E404` on stderr for a package or version the registry does not have.
function isNotFound(error) {
  return /\bE404\b/.test(`${error?.stderr ?? ''}`);
}

// `exec` is the execFile promise; a test passes a fake.
export function registryReader(exec = run) {
  async function npmView(spec, field) {
    const { stdout } = await exec('npm', ['view', spec, field], { timeout: NPM_TIMEOUT_MS });
    return stdout.trim();
  }

  return {
    // True only when npm prints exactly the version. Any error but E404 is thrown, and the poll counts it as "not seen".
    async view(name, version) {
      try {
        return (await npmView(`${name}@${version}`, 'version')) === version;
      } catch (error) {
        if (isNotFound(error)) return false;
        throw error;
      }
    },
    // Only an E404 for the name means "not on npm yet". A network error, a 5xx or a timeout keeps the package polled.
    async skip(name) {
      if (name !== CLI_PACKAGE) return false;
      try {
        await npmView(name, 'name');
        return false;
      } catch (error) {
        return isNotFound(error);
      }
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) throw new Error('usage: node scripts/wait_for_registry.mjs <packages.tsv>');
  const { view, skip } = registryReader();
  await waitForRegistry({ packages: parsePackages(readFileSync(file, 'utf8')), view, skip });
}
