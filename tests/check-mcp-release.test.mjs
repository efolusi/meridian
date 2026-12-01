import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { mcpReleaseProblem } from '../scripts/check_mcp_release.mjs';

const roots = [];
afterAll(() => roots.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const run = (cwd, ...args) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();

// A throwaway repo with a real history, so the rule is tried against git and not against a mock.
function repo() {
  const dir = mkdtempSync(path.join(tmpdir(), 'mcp-release-'));
  roots.push(dir);
  run(dir, 'init', '-q', '-b', 'main');
  mkdirSync(path.join(dir, 'mcp'));
  mkdirSync(path.join(dir, 'src'));
  const write = (file, text) => writeFileSync(path.join(dir, file), text);
  // The description holds the word "version" on purpose: a loose match on it would mistake it for the version line.
  const pkg = (version, license = 'Apache-2.0') =>
    JSON.stringify(
      { name: '@efolusi/meridian-mcp', version, description: 'Serves the registry version', license },
      null,
      2,
    ) + '\n';
  const commit = (message) => {
    run(dir, 'add', '-A');
    run(dir, 'commit', '-q', '-m', message);
  };
  return { dir, write, pkg, commit };
}

const check = (dir) => mcpReleaseProblem((...args) => run(dir, ...args));

describe('MCP package release rule (MD230)', () => {
  it('passes when mcp/ is exactly as it was when its version was set', () => {
    const r = repo();
    r.write('mcp/package.json', r.pkg('0.1.5'));
    r.write('mcp/server.mjs', 'one\n');
    r.commit('mcp 0.1.5');
    r.write('src/other.js', 'not mcp\n');
    r.commit('a change outside mcp/');
    const result = check(r.dir);
    expect(result.ok).toBe(true);
    expect(result.message).toMatch(/0\.1\.5/);
  });

  it('fails when a file under mcp/ changed after the version was set, and names the file and the version', () => {
    const r = repo();
    r.write('mcp/package.json', r.pkg('0.1.5'));
    r.write('mcp/server.mjs', 'one\n');
    r.commit('mcp 0.1.5');
    r.write('mcp/server.mjs', 'two\n');
    r.commit('change the server');
    const result = check(r.dir);
    expect(result.ok).toBe(false);
    expect(result.message).toContain('mcp/server.mjs');
    expect(result.message).toContain('0.1.5');
    expect(result.message).toMatch(/bump/i);
  });

  it('counts a change to package.json other than the version line (the license is published too)', () => {
    const r = repo();
    r.write('mcp/package.json', r.pkg('0.1.5'));
    r.commit('mcp 0.1.5');
    r.write('mcp/package.json', r.pkg('0.1.5', 'MIT'));
    r.commit('license');
    const result = check(r.dir);
    expect(result.ok).toBe(false);
    expect(result.message).toContain('mcp/package.json');
  });

  it('passes once the version is bumped, whether the bump came with the change or after it', () => {
    const together = repo();
    together.write('mcp/package.json', together.pkg('0.1.5'));
    together.write('mcp/server.mjs', 'one\n');
    together.commit('mcp 0.1.5');
    together.write('mcp/package.json', together.pkg('0.1.6'));
    together.write('mcp/server.mjs', 'two\n');
    together.commit('mcp 0.1.6 with the change');
    expect(check(together.dir)).toMatchObject({ ok: true });

    const after = repo();
    after.write('mcp/package.json', after.pkg('0.1.5'));
    after.write('mcp/server.mjs', 'one\n');
    after.commit('mcp 0.1.5');
    after.write('mcp/server.mjs', 'two\n');
    after.commit('change the server');
    after.write('mcp/package.json', after.pkg('0.1.6'));
    after.commit('bump mcp');
    expect(check(after.dir)).toMatchObject({ ok: true });
  });

  it('fails again when mcp/ changes after the bump', () => {
    const r = repo();
    r.write('mcp/package.json', r.pkg('0.1.6'));
    r.write('mcp/server.mjs', 'one\n');
    r.commit('mcp 0.1.6');
    r.write('mcp/README.md', 'docs\n');
    r.commit('docs');
    const result = check(r.dir);
    expect(result.ok).toBe(false);
    expect(result.message).toContain('mcp/README.md');
  });

  describe('a commit that rewrites mcp/package.json without changing the version is not a release', () => {
    const staleThen = (rewrite) => {
      const r = repo();
      r.write('mcp/package.json', r.pkg('0.1.5'));
      r.write('mcp/server.mjs', 'one\n');
      r.commit('mcp 0.1.5');
      r.write('mcp/server.mjs', 'two\n');
      r.commit('change the server, unreleased');
      r.write('mcp/package.json', rewrite(r.pkg('0.1.5')));
      r.commit('reformat package.json');
      return check(r.dir);
    };

    it.each([
      ['the version line without its space', (text) => text.replace('"version": "0.1.5"', '"version":"0.1.5"')],
      ['the file indented with tabs', (text) => JSON.stringify(JSON.parse(text), null, '\t') + '\n'],
      [
        'the keys in another order',
        (text) => JSON.stringify({ version: '0.1.5', ...JSON.parse(text) }, null, 2) + '\n',
      ],
    ])('still fails: %s', (_name, rewrite) => {
      const result = staleThen(rewrite);
      expect(result.ok).toBe(false);
      expect(result.message).toContain('mcp/server.mjs');
      expect(result.message).toContain('0.1.5');
    });

    it('passes when that rewrite came with the version bump', () => {
      const r = repo();
      r.write('mcp/package.json', r.pkg('0.1.5'));
      r.commit('mcp 0.1.5');
      r.write('mcp/package.json', r.pkg('0.1.6').replace('"version": "0.1.6"', '"version":"0.1.6"'));
      r.commit('bump, compact');
      expect(check(r.dir)).toMatchObject({ ok: true });
    });
  });

  it('counts a rename inside mcp/, naming both paths', () => {
    const r = repo();
    r.write('mcp/package.json', r.pkg('0.1.5'));
    r.write('mcp/server.mjs', 'one\n'.repeat(20));
    r.commit('mcp 0.1.5');
    run(r.dir, 'mv', 'mcp/server.mjs', 'mcp/index.mjs');
    r.commit('rename the server');
    const result = check(r.dir);
    expect(result.ok).toBe(false);
    expect(result.message).toContain('mcp/server.mjs');
    expect(result.message).toContain('mcp/index.mjs');
  });

  describe('with a merge commit', () => {
    const branched = () => {
      const r = repo();
      r.write('mcp/package.json', r.pkg('0.1.5'));
      r.write('mcp/server.mjs', 'one\n');
      r.commit('mcp 0.1.5');
      run(r.dir, 'checkout', '-q', '-b', 'feature');
      r.write('mcp/package.json', r.pkg('0.1.6'));
      r.write('mcp/server.mjs', 'two\n');
      r.commit('mcp 0.1.6 with the change');
      run(r.dir, 'checkout', '-q', 'main');
      return r;
    };

    it('passes when a bumped branch is merged and main only moved outside mcp/', () => {
      const r = branched();
      r.write('src/other.js', 'x\n');
      r.commit('main moves on');
      run(r.dir, 'merge', '-q', '--no-ff', '-m', 'merge feature', 'feature');
      expect(check(r.dir)).toMatchObject({ ok: true });
    });

    it('fails when main changed mcp/ meanwhile, because the merged package is not the one the bump set', () => {
      const r = branched();
      r.write('mcp/README.md', 'docs on main\n');
      r.commit('main changes mcp/');
      run(r.dir, 'merge', '-q', '--no-ff', '-m', 'merge feature', 'feature');
      const result = check(r.dir);
      expect(result.ok).toBe(false);
      expect(result.message).toContain('mcp/README.md');
    });
  });

  it('says so when mcp/package.json was deleted, and does not crash', () => {
    const r = repo();
    r.write('mcp/package.json', r.pkg('0.1.5'));
    r.commit('mcp 0.1.5');
    run(r.dir, 'rm', '-q', 'mcp/package.json');
    r.commit('remove the package');
    const result = check(r.dir);
    expect(result.ok).toBe(false);
    expect(result.message).toMatch(/deleted/);
  });

  it('says so when no commit has mcp/package.json at all', () => {
    const r = repo();
    r.write('src/first.js', 'x\n');
    r.commit('nothing yet');
    expect(check(r.dir)).toMatchObject({ ok: false, message: expect.stringMatching(/no commit/) });
  });

  describe('in a shallow checkout', () => {
    const shallowClone = (r, depth) => {
      const holder = mkdtempSync(path.join(tmpdir(), 'mcp-release-shallow-'));
      roots.push(holder);
      run(holder, 'clone', '-q', '--depth', String(depth), `file://${r.dir}`, 'clone');
      return path.join(holder, 'clone');
    };
    const history = () => {
      const r = repo();
      r.write('src/first.js', 'x\n');
      r.commit('before mcp');
      r.write('mcp/package.json', r.pkg('0.1.5'));
      r.commit('mcp 0.1.5');
      r.write('mcp/server.mjs', 'two\n');
      r.commit('change the server');
      r.write('src/other.js', 'x\n');
      r.commit('later');
      return r;
    };

    it('is not run when the oldest commit it holds is the one that shows the version', () => {
      expect(check(shallowClone(history(), 1))).toMatchObject({ ok: true, skipped: true });
    });

    it('still fails a stale mcp/ when the commit that set the version is in the clone', () => {
      const result = check(shallowClone(history(), 4));
      expect(result.ok).toBe(false);
      expect(result.message).toContain('mcp/server.mjs');
    });
  });

  it('is in the release gate list and in RELEASING.md', () => {
    const gate = readFileSync(new URL('../scripts/check_all.mjs', import.meta.url), 'utf8');
    expect(gate).toContain("'scripts/check_mcp_release.mjs'");
    // A gate that did not run must not print the same "ok" as one that did.
    expect(gate).toContain("'SKIP'");
    expect(gate).toContain('not run:');
    const releasing = readFileSync(new URL('../RELEASING.md', import.meta.url), 'utf8');
    expect(releasing).toContain('check_mcp_release.mjs');
  });
});
