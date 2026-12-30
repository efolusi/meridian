import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('check_paths.py scope', () => {
  // In the main checkout .claude/worktrees/ holds other worktrees' copies of the site.
  it('ignores pages under .claude/ and dist/', () => {
    const probes = ['.claude/worktrees/__check_paths_probe__', 'dist/__check_paths_probe__']
      .map(rel => path.join(ROOT, rel));
    try {
      for (const dir of probes) {
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'page.html'), '<a href="./does-not-exist.html">x</a>\n');
      }
      const run = spawnSync('python3', ['scripts/check_paths.py'], { cwd: ROOT, encoding: 'utf8' });
      expect(run.stdout + run.stderr).not.toContain('__check_paths_probe__');
      expect(run.status).toBe(0);
    } finally {
      for (const dir of probes) fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  // site/meridian/ does not exist, so this address answered 404 on the docs page while the check skipped the prefix.
  it('fails on a stylesheet link that resolves to no file, whatever its first folder', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'meridian-paths-'));
    try {
      fs.mkdirSync(path.join(root, 'scripts'));
      fs.mkdirSync(path.join(root, 'site'));
      fs.copyFileSync(path.join(ROOT, 'scripts/check_paths.py'), path.join(root, 'scripts/check_paths.py'));
      fs.writeFileSync(path.join(root, 'styles.css'), '');
      const run = (href) => {
        fs.writeFileSync(path.join(root, 'site/Page.dc.html'), `<link rel="stylesheet" href="${href}">\n`);
        return spawnSync('python3', [path.join(root, 'scripts/check_paths.py')], { encoding: 'utf8' });
      };
      expect(run('/styles.css').status).toBe(0);
      const dead = run('meridian/styles.css');
      expect(dead.stdout).toContain('Page.dc.html: meridian/styles.css');
      expect(dead.status).toBe(1);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
