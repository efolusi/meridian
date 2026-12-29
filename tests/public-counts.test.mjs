import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

// Every component, group, token and icon count on a public page comes from the inventories
// (scripts/check_public_facts.py). These cases run the check on a copy of the repository
// with one count changed, and expect it to name that count.
const COPIED = [
  'scripts/check_public_facts.py',
  '_ds_manifest.json',
  'components',
  'assets/icons',
  'blocks',
  'README.md',
  'index.html',
  'llms.txt',
  'CITATION.cff',
  'skills/SKILL.md',
  'site/Components.dc.html',
  'site/Docs.dc.html',
  'site/DsSite.dc.html',
  'site/Examples.dc.html',
];

let root;
afterEach(() => {
  if (root) rmSync(root, { recursive: true, force: true });
  root = undefined;
});

function copyWith(file, from, to) {
  root = mkdtempSync(path.join(tmpdir(), 'meridian-counts-'));
  for (const rel of COPIED) cpSync(rel, path.join(root, rel), { recursive: true });
  if (file) {
    const text = readFileSync(path.join(root, file), 'utf8');
    expect(text, `${file} holds ${from}`).toContain(from);
    writeFileSync(path.join(root, file), text.replace(from, to));
  }
  return spawnSync('python3', [path.join(root, 'scripts/check_public_facts.py')], { encoding: 'utf8' });
}

describe('public counts', () => {
  it('pass as committed', () => {
    const r = copyWith();
    expect(r.stdout + r.stderr).toMatch(
      /public facts synchronized \(143 components in 13 groups, 127 icons, 417 tokens/,
    );
    expect(r.status).toBe(0);
  });

  it.each([
    [
      'llms.txt',
      '143 components in /components/<group>/ across 13 groups',
      '133 components in /components/<group>/ across 13 groups',
      /llms\.txt:\d+: stale public component count 133/,
    ],
    [
      'site/DsSite.dc.html',
      '143 components across 13 groups',
      '143 components across 12 groups',
      /DsSite\.dc\.html:\d+: stale public group count 12/,
    ],
    ['skills/SKILL.md', 'the 13 groups', 'the 12 groups', /SKILL\.md:\d+: stale public group count 12/],
    ['site/Docs.dc.html', '127 icons', '126 icons', /Docs\.dc\.html:\d+: stale public icon count 126/],
    ['site/DsSite.dc.html', '417 token', '399 token', /DsSite\.dc\.html:\d+: stale public token count 399/],
  ])('fail on a wrong count in %s (%s)', (file, from, to, message) => {
    const r = copyWith(file, from, to);
    expect(r.stdout).toMatch(message);
    expect(r.status).toBe(1);
  });
});
