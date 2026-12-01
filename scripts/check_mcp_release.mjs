#!/usr/bin/env node
// @efolusi/meridian-mcp is versioned on its own, outside the lockstep five (RELEASING.md), so a
// Meridian release can leave it behind (0.1.5 against 2.9.1, MD230). The rule: the newest commit
// that changed the parsed "version" of mcp/package.json is the release of that version; any file
// under mcp/ that differs from that commit means the package changed and the version was not bumped.
// A commit that only reformats package.json keeps the parsed version, so it is not a release.
// It compares the baseline with the working tree, so an edit not yet committed (a changed file, or a new one that .gitignore
// does not cover) fails locally too (MD259); in CI the tree is the checkout and the two readings are the same.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE = 'mcp/package.json';

/** `git` runs git in the repository, returns trimmed stdout and throws when git fails. */
export function mcpReleaseProblem(git) {
  // The version in mcp/package.json at a commit, or undefined when the file is absent or not JSON.
  const versionAt = (commit) => {
    try {
      return JSON.parse(git('show', `${commit}:${PACKAGE}`)).version;
    } catch {
      return undefined;
    }
  };
  const history = git('log', '--format=%H', '--', PACKAGE).split('\n').filter(Boolean);
  if (!history.length) return { ok: false, message: `no commit has ${PACKAGE}` };

  let baseline = '';
  let hasParent = false;
  for (const commit of history) {
    const parent = git('rev-list', '--parents', '-n', '1', commit).split(' ')[1];
    if (!parent || versionAt(commit) !== versionAt(parent)) {
      baseline = commit;
      hasParent = Boolean(parent);
      break;
    }
  }
  if (!baseline) return { ok: false, message: `no commit changes the version in ${PACKAGE}` };
  // A shallow checkout shows its oldest commit as the one that added every line, so a baseline with no
  // parent there may not be the real one. The checks and publish workflows fetch full history.
  if (!hasParent && git('rev-parse', '--is-shallow-repository') === 'true') {
    return {
      ok: true,
      skipped: true,
      message: 'not run: shallow checkout, the commit that set the mcp version is not in it (fetch full history)',
    };
  }
  const short = baseline.slice(0, 8);
  const version = versionAt(baseline);
  if (version === undefined) {
    return {
      ok: false,
      message: `${PACKAGE} was deleted or has no version in ${short}; restore it or publish the package from another place`,
    };
  }
  const changed = [
    ...git('diff', '--name-only', '--no-renames', baseline, '--', 'mcp').split('\n'),
    ...git('ls-files', '--others', '--exclude-standard', '--', 'mcp').split('\n'),
  ].filter(Boolean);
  if (changed.length) {
    return {
      ok: false,
      message:
        `mcp/ changed after @efolusi/meridian-mcp ${version} was set (${short}): ${changed.join(', ')}. ` +
        `Bump "version" in ${PACKAGE} so the release publishes it (RELEASING.md).`,
    };
  }
  return { ok: true, message: `@efolusi/meridian-mcp ${version}: mcp/ is unchanged since ${short}` };
}

function main() {
  const git = (...args) =>
    execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const result = mcpReleaseProblem(git);
  (result.ok ? console.log : console.error)(result.message);
  if (!result.ok) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
