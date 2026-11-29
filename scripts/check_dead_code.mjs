#!/usr/bin/env node
// Dead code, three ways:
//
//   1. Unused declarations (an import, a variable, a function or a parameter nothing reads), found by oxlint's
//      no-unused-vars. The code has 64 of them today, so they are counted per file in
//      scripts/dead_code_baseline.json: a file above its count fails, and so does a count above what is found
//      (the list only shrinks). Deleting one in a component needs the bundle recompiled (CLAUDE.md), so they
//      go when their file is next edited.
//   2. Orphan scripts: a file in scripts/ that no other file names (its own test does not count). Not run by
//      check_all.mjs, a workflow, package.json or a doc, it is dead.
//   3. Unused devDependencies: a package in package.json that no tracked file mentions.
//
// Not covered: unused exports. Components reach each other through a runtime namespace, not through imports,
// so an import-graph tool (knip) would report every component as unused.
//
//   node scripts/check_dead_code.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { diagnostics } from './check_lint.mjs';
import { sourceFiles, trackedFiles } from './static_scope.mjs';

export const BASELINE_FILE = 'scripts/dead_code_baseline.json';

/** { file: count } of unused declarations. */
export function unusedDeclarations(files = sourceFiles()) {
  const counts = {};
  for (const d of diagnostics(files, ['-D', 'no-unused-vars'])) {
    if (d.code === 'eslint(no-unused-vars)') counts[d.filename] = (counts[d.filename] ?? 0) + 1;
  }
  return counts;
}

/** Problems, as lines: a file above its baseline, or a baseline above what is found. */
export function compareCounts(counts, listed) {
  const problems = [];
  for (const [file, found] of Object.entries(counts)) {
    const allowed = listed[file]?.count ?? 0;
    if (found > allowed) problems.push(`${file}: ${found} unused, ${allowed} allowed`);
  }
  for (const [file, entry] of Object.entries(listed)) {
    const found = counts[file] ?? 0;
    if (found < entry.count)
      problems.push(`${file}: baseline says ${entry.count}, found ${found}; lower the count or remove the entry`);
  }
  return problems;
}

/** Scripts that no other file names. `text` is { path: content }. */
export function orphanScripts(scripts, text) {
  return scripts.filter((script) => {
    const name = script.split('/').pop();
    const own = script.replace(/\.[^.]+$/, '');
    return !Object.entries(text).some(
      ([file, content]) => file !== script && !file.startsWith(`${own}.test.`) && content.includes(name),
    );
  });
}

/** devDependencies no file mentions. `@types/x` is used when `x` is. */
export function unusedDependencies(dependencies, text) {
  const contents = Object.values(text);
  return dependencies.filter((dependency) => {
    const name = dependency.replace(/^@types\//, '');
    return !contents.some((content) => content.includes(name));
  });
}

const TEXT = /\.(?:js|jsx|mjs|cjs|ts|py|sh|yml|yaml|json|html|css|toml|jsonc)$/;
const NOT_A_USE = /^(?:package-lock\.json|package\.json)$/;

function readText(files) {
  const text = {};
  for (const file of files) {
    if (TEXT.test(file) && !NOT_A_USE.test(file))
      text[file] = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  }
  return text;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const listed = JSON.parse(readFileSync(new URL(`../${BASELINE_FILE}`, import.meta.url), 'utf8'));
  const tracked = trackedFiles();
  const counts = unusedDeclarations();

  if (process.argv.includes('--write-baseline')) {
    const next = {};
    for (const [file, count] of Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))) {
      next[file] = { count, reason: listed[file]?.reason ?? 'Unused declaration from before the dead-code check.' };
    }
    writeFileSync(new URL(`../${BASELINE_FILE}`, import.meta.url), `${JSON.stringify(next, null, 2)}\n`);
    console.log(`Dead code: baseline rewritten with ${Object.keys(next).length} file(s).`);
    process.exit(0);
  }

  const problems = compareCounts(counts, listed);
  const text = readText(tracked);
  const scripts = tracked.filter(
    (file) => /^scripts\/[^/]+\.(?:mjs|py|sh)$/.test(file) && !/\.test\.[^.]+$/.test(file),
  );
  const orphans = orphanScripts(scripts, text);
  for (const script of orphans)
    problems.push(`${script}: no file names it (run by nothing); delete it, or wire it into check_all.mjs`);
  const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const textNoDocs = Object.fromEntries(Object.entries(text).filter(([file]) => !/\.md$/.test(file)));
  for (const dependency of unusedDependencies(Object.keys(manifest.devDependencies ?? {}), textNoDocs))
    problems.push(`package.json: devDependency ${dependency} is mentioned by no file; remove it`);

  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  const total = Object.values(counts).reduce((n, c) => n + c, 0);
  console.log(
    `Dead code: no orphan script, no unused devDependency, ${total} baselined unused declaration(s) in ${Object.keys(counts).length} file(s).`,
  );
}
