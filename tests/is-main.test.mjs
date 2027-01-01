import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// A script that wrongly decides it was imported checks nothing and exits 0, which CI reads as a pass.
let root;
beforeAll(() => {
  root = mkdtempSync(path.join(tmpdir(), 'meridian-is-main-'));
  mkdirSync(path.join(root, 'with a space'));
  for (const file of ['check_outside_links.mjs', 'check_phone_menu.mjs', 'chrome_launch.mjs', 'is_main.mjs'])
    copyFileSync(`scripts/${file}`, path.join(root, 'with a space', file));
  writeFileSync(
    path.join(root, 'with a space', 'uses_helper.mjs'),
    "import { isMain } from './is_main.mjs';\nif (isMain(import.meta.url)) console.log('ran');\n",
  );
  writeFileSync(path.join(root, 'with a space', 'importer.mjs'), "import './uses_helper.mjs';\n");
  symlinkSync(path.join(root, 'with a space'), path.join(root, 'link'));
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const run = (...file) => spawnSync(process.execPath, [path.join(root, ...file)], { encoding: 'utf8' });

describe.each(['with a space', 'link'])('a script started from the folder "%s"', (folder) => {
  it.each(['check_outside_links.mjs', 'check_phone_menu.mjs'])(
    '%s runs: without an address it stops with its usage line',
    (file) => {
      const result = run(folder, file);
      expect(result.stderr).toContain(`usage: node ${file}`);
      expect(result.status).toBe(2);
    },
  );

  it('isMain is true for the script and false for a module it imports', () => {
    expect(run(folder, 'uses_helper.mjs').stdout).toBe('ran\n');
    expect(run(folder, 'importer.mjs').stdout).toBe('');
  });
});

it('no other script compares process.argv[1] itself', () => {
  const files = execFileSync('git', ['ls-files', 'scripts/*.mjs', 'packages/*.mjs', 'packages/*.js', 'mcp/*.mjs'], {
    encoding: 'utf8',
  });
  const own = files
    .trim()
    .split('\n')
    .filter((file) => readFileSync(file, 'utf8').includes('process.argv[1]'));
  expect(own.sort()).toEqual([
    'scripts/check_outside_links.mjs',
    'scripts/check_phone_menu.mjs',
    'scripts/is_main.mjs',
  ]);
});
