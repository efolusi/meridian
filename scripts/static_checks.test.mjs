import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSource } from './static_scope.mjs';
import { compareFormat } from './check_format.mjs';
import { compareCounts, orphanScripts, unusedDependencies } from './check_dead_code.mjs';

test('isSource takes hand-written code and drops generated output', () => {
  for (const file of [
    'components/forms/Button.jsx',
    'scripts/check_all.mjs',
    'tests/runtime.test.jsx',
    'site/i18n.js',
    'packages/cli/src/cli.mjs',
    'components/forms/Button.d.ts',
  ])
    assert.equal(isSource(file), true, file);
  for (const file of [
    '_ds_bundle.js',
    'registry/icons/_svg.js',
    'site/registry.js',
    'site/registry/x.js',
    'tailwind.preset.js',
    'browser/theme.js',
    'browser/theme-init.js',
    'site/vendor/react-18.3.1/react.development.js',
    'site/vendor/babel-standalone-7.29.0/babel.min.js',
    'packages/guard/src/generated/meridian-rules.json',
    'README.md',
    'registry.json',
  ])
    assert.equal(isSource(file), false, file);
});

test('format: a new unformatted file fails, a baselined one does not, a healed one must leave the baseline', () => {
  const baseline = ['old/a.js', 'old/b.js'];
  assert.deepEqual(compareFormat(['old/a.js', 'old/b.js'], baseline), { fresh: [], healed: [] });
  assert.deepEqual(compareFormat(['old/a.js', 'old/b.js', 'new/c.js'], baseline), { fresh: ['new/c.js'], healed: [] });
  assert.deepEqual(compareFormat(['old/a.js'], baseline), { fresh: [], healed: ['old/b.js'] });
});

test('dead code: a count above the baseline fails, a count below it must lower the baseline', () => {
  const listed = { 'a.js': { count: 2, reason: 'r' }, 'b.js': { count: 1, reason: 'r' } };
  assert.deepEqual(compareCounts({ 'a.js': 2, 'b.js': 1 }, listed), []);
  assert.match(compareCounts({ 'a.js': 3, 'b.js': 1 }, listed)[0], /a\.js: 3 unused, 2 allowed/);
  assert.match(compareCounts({ 'a.js': 2, 'b.js': 1, 'c.js': 1 }, listed)[0], /c\.js: 1 unused, 0 allowed/);
  assert.match(compareCounts({ 'a.js': 1, 'b.js': 1 }, listed)[0], /a\.js: baseline says 2, found 1/);
  assert.match(compareCounts({ 'a.js': 2 }, listed)[0], /b\.js: baseline says 1, found 0/);
});

test('orphanScripts: a script nothing but itself and its own test names is dead', () => {
  const scripts = ['scripts/used.mjs', 'scripts/lonely.mjs', 'scripts/self_tested.mjs', 'scripts/serve.py'];
  const text = {
    'scripts/check_all.mjs': "['node', ['scripts/used.mjs']]",
    'scripts/lonely.mjs': 'lonely.mjs',
    'scripts/self_tested.mjs': 'self_tested.mjs',
    'scripts/self_tested.test.mjs': "import './self_tested.mjs'",
    '.github/workflows/checks.yml': 'run: python3 scripts/serve.py 8000',
  };
  assert.deepEqual(orphanScripts(scripts, text), ['scripts/lonely.mjs', 'scripts/self_tested.mjs']);
});

test('unusedDependencies: a name no file mentions is unused, an @types package follows its runtime package', () => {
  const deps = ['react', '@types/react', 'react-dom', '@types/react-dom', 'left-pad', '@scope/tool'];
  const text = { 'a.jsx': "import React from 'react'; import 'react-dom'", 'b.mjs': 'npx @scope/tool' };
  assert.deepEqual(unusedDependencies(deps, text), ['left-pad']);
});
