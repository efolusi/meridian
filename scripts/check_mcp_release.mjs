#!/usr/bin/env node
// @efolusi/meridian-mcp is versioned on its own, outside the lockstep five (RELEASING.md), so a
// Meridian release can leave it behind (0.1.5 against 2.9.1, MD230). The rule: the commit that last
// changed the "version" line of mcp/package.json is the release of that version; any file under
// mcp/ that differs from that commit means the package changed and the version was not bumped.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION_LINE = '^[[:space:]]*"version"[[:space:]]*:';

/** `git` runs git in the repository and returns trimmed stdout. */
export function mcpReleaseProblem(git) {
  const baseline = git('log', '-1', '--format=%H', '-G', VERSION_LINE, '--', 'mcp/package.json');
  if (!baseline) return { ok: false, message: 'no commit sets the version in mcp/package.json' };
  // A shallow checkout shows its oldest commit as the one that added every line, so a baseline with no
  // parent there may not be the real one. The checks and publish workflows fetch full history.
  const parents = git('rev-list', '--parents', '-n', '1', baseline).split(' ').length - 1;
  if (!parents && git('rev-parse', '--is-shallow-repository') === 'true') {
    return {
      ok: true,
      skipped: true,
      message: 'not run: shallow checkout, the commit that set the mcp version is not in it (fetch full history)',
    };
  }
  const version = JSON.parse(git('show', `${baseline}:mcp/package.json`)).version;
  const changed = git('diff', '--name-only', baseline, 'HEAD', '--', 'mcp').split('\n').filter(Boolean);
  if (changed.length) {
    return {
      ok: false,
      message:
        `mcp/ changed after @efolusi/meridian-mcp ${version} was set (${baseline.slice(0, 8)}): ${changed.join(', ')}. ` +
        `Bump "version" in mcp/package.json so the release publishes it (RELEASING.md).`,
    };
  }
  return { ok: true, message: `@efolusi/meridian-mcp ${version}: mcp/ is unchanged since ${baseline.slice(0, 8)}` };
}

function main() {
  const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
  const result = mcpReleaseProblem(git);
  (result.ok ? console.log : console.error)(result.message);
  if (!result.ok) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
