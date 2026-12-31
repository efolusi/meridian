#!/usr/bin/env node
/**
 * Run every gate the release runs, in one command.
 *
 * checks.yml, publish.yml and deploy-production.yml run this script, so CI, the
 * release and the deploy share one gate list. Run it before every push.
 *
 * Not covered: the Playwright smoke job, which needs a browser download and a
 * served repo. It is reported at the end rather than silently omitted, because
 * a check script that quietly skips something is worse than no script.
 *
 * The consumer build runs only when MERIDIAN_CONSUMER_DIR names a
 * checkout of a real consumer (RELEASING.md). Its result line is printed with
 * the gates, and when it is not set the end of the run says it did not run.
 *
 *   node scripts/check_all.mjs           run everything
 *   node scripts/check_all.mjs --fix     regenerate first (bundle, generated files, size budget), then verify
 *   node scripts/check_all.mjs --generate  regenerate only, no gates (the regenerate job of checks.yml)
 */
import { execFileSync } from 'node:child_process';
import { relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const GENERATE_ONLY = process.argv.includes('--generate');
const FIX = GENERATE_ONLY || process.argv.includes('--fix');
const CONSUMER_DIR = process.env.MERIDIAN_CONSUMER_DIR ?? '';

/**
 * Generators own their output files. Running them must leave the tree
 * unchanged; if it does not, the committed output is stale. This is exactly
 * what the "Registry is in sync with its generator" gate checks, and it is the
 * one most easily forgotten because nothing in a component diff hints that a
 * JSON file somewhere else also has to move.
 */
const GENERATORS = [
  // The bundle compiles every component source; the size table and budget below measure it.
  ['node', ['scripts/build_bundle.mjs']],
  // First: the registry embeds the glyph module it writes.
  ['node', ['scripts/icon_glyphs.mjs']],
  ['python3', ['scripts/build_registry.py']],
  ['node', ['scripts/build_docs_registry.mjs']],
  ['node', ['scripts/build_adherence_rules.mjs']],
  ['python3', ['scripts/build_tokens.py']],
  ['python3', ['scripts/build_interfaces.py']],
  ['python3', ['scripts/build_llms.py']],
  ['node', ['scripts/build_site_nav.mjs']],
  ['node', ['scripts/build_guard_rules.mjs']],
  ['node', ['scripts/build_size_table.mjs']],
  ['node', ['scripts/build_token_list.mjs']],
  ['node', ['scripts/build_browser.mjs']],
];

/**
 * Everything the generators above write. Staleness is judged by comparing these
 * against HEAD after regenerating, which is what CI effectively does from a
 * clean checkout.
 *
 * Comparing against a snapshot of what was dirty *before* the run reads more
 * naturally and is wrong: regenerate once without committing and the file is
 * already dirty, so the second run sees no new change and reports success. This
 * script did exactly that and passed on a tree it should have rejected.
 */
const GENERATED_PATHS = [
  '_ds_bundle.js',
  'scripts/size_budget.json',
  'components/runtime/glyphs.jsx',
  'registry.json',
  'registry/icons/_svg.js',
  'registry/tokens/fonts.css',
  'registry/components.css',
  'site/registry',
  'site/registry.json',
  'site/registry.js',
  '_adherence.oxlintrc.json',
  'site/interfaces.json',
  'tailwind.preset.js',
  'llms-full.txt',
  'site/nav.json',
  'packages/guard/src/generated/meridian-rules.json',
  'site/sizes.json',
  'guidelines/bundle-size.md',
  'guidelines/tokens.md',
  'browser/theme.js',
  'browser/theme.d.ts',
  'browser/theme-init.js',
  'browser/hashes.json',
];

const GATES = [
  ['Computed contrast helper', 'node', ['--test', 'scripts/contrast.test.mjs', 'scripts/oklch.test.mjs']],
  ['Exact-SHA release gate', 'node', ['--test', 'scripts/require_successful_checks.test.mjs']],
  ['CDN SRI gate', 'node', ['--test', 'scripts/check_cdn_sri.test.mjs']],
  ['Consumer build gate', 'node', ['--test', 'scripts/check_consumer_build.test.mjs']],
  ['CDN snippets carry SRI hashes', 'node', ['scripts/check_cdn_sri.mjs']],
  ['Independent repository naming', 'node', ['scripts/check_independent_brand.mjs']],
  ['No internal tracker numbers in the site, the docs and comments', 'node', ['scripts/check_tracker_numbers.mjs']],
  ['Demo content names only domains that are ours or reserved', 'node', ['scripts/check_demo_domains.mjs']],
  ['Workspace structure', 'node', ['scripts/check_workspaces.mjs']],
  ['MCP package version moves with its changes', 'node', ['scripts/check_mcp_release.mjs'], { showOutput: true }],
  [
    '_headers stays under the Workers rule limit with room for 20',
    'node',
    ['scripts/check_header_rules.mjs'],
    { showOutput: true },
  ],
  ['Compatibility inventory', 'node', ['scripts/check_compatibility.mjs']],
  ['Vendored tokens match design-tokens', 'node', ['scripts/sync_tokens.mjs', '--check']],
  ['Contrast (WCAG AA token pairs)', 'python3', ['scripts/check_contrast.py']],
  ['Runtime copies', 'python3', ['scripts/check_runtime_copies.py']],
  ['Relative paths resolve', 'python3', ['scripts/check_paths.py']],
  ['Manifest inventories', 'python3', ['scripts/sync_manifest.py', '--check']],
  ['Docs registry matches manifest', 'node', ['scripts/check_docs_registry.mjs']],
  ['Adherence metadata matches manifest', 'node', ['scripts/check_adherence_manifest.mjs']],
  ['Public facts match inventories', 'python3', ['scripts/check_public_facts.py']],
  ['No dead interactive controls', 'python3', ['scripts/check_dead_controls.py']],
  ['No new raw colour literals', 'python3', ['scripts/check_token_adherence.py']],
  ['Motion uses the duration and curve tokens', 'node', ['scripts/check_motion.mjs']],
  ['Logical CSS direction safety', 'python3', ['scripts/check_logical_css.py']],
  ['Hover does not add underlines', 'node', ['scripts/check_hover_decoration.mjs']],
  ['Template prop and attribute contracts', 'python3', ['scripts/check_template_props.py']],
  ['Bundle source hashes', 'python3', ['scripts/check_bundle_hashes.py']],
  ['Bundle reproducible from source', 'node', ['scripts/build_bundle.mjs', '--check']],
  ['Unit tests', 'npm', ['test', '--silent']],
  ['npm package builds', 'node', ['scripts/build_npm.mjs']],
  ['npm package claims', 'node', ['scripts/check_npm_claims.mjs']],
  ['npm package imports resolve', 'node', ['scripts/check_dist_imports.mjs']],
  ['npm package imports', 'node', ['scripts/check_npm_package.mjs']],
  // The size gate measures the dist/ of every sub-package, so they build first.
  ['CLI sub-package builds', 'node', ['scripts/build_pkg_cli.mjs']],
  ['CLI package imports and add/list contract', 'node', ['scripts/check_pkg_cli.mjs']],
  ['Tokens sub-package builds', 'node', ['scripts/build_pkg_tokens.mjs']],
  ['Icons sub-package builds', 'node', ['scripts/build_pkg_icons.mjs']],
  ['Guard sub-package builds', 'node', ['scripts/build_pkg_guard.mjs']],
  ['Bundle and package size budget', 'node', ['scripts/check_size.mjs']],
  ['Entry sizes and import graphs', 'node', ['scripts/check_entry_size.mjs']],
  ['Guard package imports and CLI', 'node', ['scripts/check_pkg_guard.mjs']],
  ['Indonesian descriptions cover the registry', 'node', ['scripts/check_descriptions_id.mjs']],
  [
    'A prompt file is English, Indonesian guidance is in site/guidance.id.json',
    'node',
    ['scripts/check_prompt_language.mjs'],
  ],
  ['Types compile', 'node', ['scripts/check_types.mjs']],
  ['Static check helpers', 'node', ['--test', 'scripts/static_checks.test.mjs']],
  ['Lint (oxlint)', 'node', ['scripts/check_lint.mjs']],
  ['Format (oxfmt), baseline only shrinks', 'node', ['scripts/check_format.mjs']],
  ['Dead code: unused declarations, orphan scripts, unused devDependencies', 'node', ['scripts/check_dead_code.mjs']],
  // Last, because it packs every dist/ the steps above built. showOutput: its result line is the release report line.
  ...(CONSUMER_DIR
    ? [
        [
          'Consumer builds on the packed release candidate',
          'node',
          ['scripts/check_consumer_build.mjs', '--consumer', CONSUMER_DIR],
          { showOutput: true },
        ],
      ]
    : []),
];

function run(cmd, args) {
  try {
    // jsdom logs ~1 MB of CSS-parse noise per test run; the 1 MiB default buffer turned that into a false FAIL.
    const output = execFileSync(cmd, args, { cwd: ROOT, stdio: 'pipe', encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    return { ok: true, output };
  } catch (error) {
    return { ok: false, output: `${error.stdout ?? ''}${error.stderr ?? ''}`.trimEnd() };
  }
}

/** Generator outputs that differ from HEAD, i.e. that still need committing. */
function staleGeneratedFiles() {
  const out = execFileSync('git', ['status', '--porcelain', '--', ...GENERATED_PATHS], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return out
    .split('\n')
    .filter(Boolean)
    .map((line) => line.slice(3).trim());
}

const failures = [];

process.stdout.write(`generators${GENERATE_ONLY ? ' (--generate)' : FIX ? ' (--fix)' : ''}\n`);
for (const [cmd, args] of GENERATORS) {
  const label = relative('scripts', args[0]);
  const result = run(cmd, args);
  process.stdout.write(`  ${result.ok ? 'ok  ' : 'FAIL'} ${label}\n`);
  if (!result.ok) failures.push([label, result.output]);
}

// The size budget records what the bundle and packages weigh now; --fix records it so the
// budget and the generated size table move together (tests/check-size.test.mjs). Review the diff.
if (FIX) {
  // The budget also measures the dist/ of each sub-package, which no generator above builds.
  for (const name of ['cli', 'tokens', 'icons', 'guard']) {
    const script = `build_pkg_${name}.mjs`;
    const built = run('node', [`scripts/${script}`]);
    process.stdout.write(`  ${built.ok ? 'ok  ' : 'FAIL'} ${script}\n`);
    if (!built.ok) failures.push([script, built.output]);
  }
  const result = run('node', ['scripts/check_size.mjs', '--update']);
  process.stdout.write(`  ${result.ok ? 'ok  ' : 'FAIL'} check_size.mjs --update\n`);
  if (!result.ok) failures.push(['check_size.mjs --update', result.output]);
}

const stale = staleGeneratedFiles();
if (stale.length > 0) {
  if (FIX) {
    process.stdout.write(`  regenerated ${stale.length} file(s):\n`);
    for (const f of stale) process.stdout.write(`    ${f}\n`);
    process.stdout.write('  review and commit them\n');
  } else {
    failures.push([
      'generated output is stale',
      'These are generator outputs and must be committed alongside the change\n' +
        'that moved them:\n' +
        stale.map((f) => `  ${f}`).join('\n') +
        '\n\nRe-run with --fix, review the diff, and commit.',
    ]);
    process.stdout.write(`  FAIL generated output is stale (${stale.length} file(s))\n`);
  }
}

if (!GENERATE_ONLY) process.stdout.write('\ngates\n');
for (const [label, cmd, args, options] of GENERATE_ONLY ? [] : GATES) {
  const result = run(cmd, args);
  // A gate that prints "not run: ..." did not check anything, so it must not read as a pass.
  const skipped = result.ok && /^not run:/.test(result.output.trim());
  process.stdout.write(`  ${result.ok ? (skipped ? 'SKIP' : 'ok  ') : 'FAIL'} ${label}\n`);
  if (result.ok && (skipped || options?.showOutput)) process.stdout.write(`       ${result.output.trim()}\n`);
  if (!result.ok) failures.push([label, result.output]);
}

process.stdout.write('\n');
if (failures.length > 0) {
  for (const [label, output] of failures) {
    process.stdout.write(`\n--- ${label} ---\n${output || '(no output)'}\n`);
  }
  process.stdout.write(`\n${failures.length} check(s) failed\n`);
  process.exit(1);
}

if (GENERATE_ONLY) {
  process.stdout.write('generated files rebuilt; no gate was run\n');
  process.exit(0);
}

process.stdout.write('all checks passed\n');
if (!CONSUMER_DIR) {
  process.stdout.write(
    'note: the consumer build was not run here: the consumer job of checks.yml runs it on a release pull ' +
      'request; to run it here, set MERIDIAN_CONSUMER_DIR to a checkout of a consumer (RELEASING.md)\n',
  );
}
process.stdout.write(
  'note: the Playwright smoke job is not run here and only runs in CI ' +
    '(scripts/smoke_headless.mjs against a served repo)\n',
);
