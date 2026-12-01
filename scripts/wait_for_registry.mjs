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

// packages.tsv from the build job: file, name and version on each line, separated by tabs.
export function parsePackages(tsv) {
  return tsv
    .split('\n')
    .filter(line => line.trim() !== '')
    .map(line => {
      const [file, name, version] = line.split('\t');
      return { file, name, version };
    });
}

export async function waitForRegistry({
  packages,
  view,
  skip = async () => false,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  intervalMs = 15_000,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms)),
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
      const names = pending.map(pkg => `${pkg.name}@${pkg.version}`).join(', ');
      throw new Error(
        `${names} still not on the registry after waiting ${Math.round(timeoutMs / 60_000)} minutes. `
        + 'npm accepted the publish, so the registry may be slow: check again before a rerun.',
      );
    }
    log(`waiting for the registry: ${pending.map(pkg => `${pkg.name}@${pkg.version}`).join(', ')}`);
    await sleep(Math.min(intervalMs, deadline - now()));
  }
}

async function npmView(spec, field) {
  try {
    const { stdout } = await run('npm', ['view', spec, field]);
    return stdout.trim() !== '';
  } catch {
    return false;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) throw new Error('usage: node scripts/wait_for_registry.mjs <packages.tsv>');
  await waitForRegistry({
    packages: parsePackages(readFileSync(file, 'utf8')),
    view: (name, version) => npmView(`${name}@${version}`, 'version'),
    skip: async name => name === CLI_PACKAGE && !(await npmView(name, 'name')),
  });
}
