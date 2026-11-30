#!/usr/bin/env node
// Count the _headers rules the next deploy would write, from the real tags, and fail over 100
// or under 20 rules of headroom (MD27). The deploy build stops at 100 only after the tag is cut;
// this puts the same count in the pull request.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  MAX_HEADER_RULES,
  MIN_HEADER_HEADROOM,
  browserFiles,
  headerBudgetProblem,
  headerRuleCount,
} from './build_worker_assets.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

const tags = git('tag', '--list', 'v*')
  .split('\n')
  .filter((t) => /^v\d+\.\d+\.\d+$/.test(t));
if (!tags.length) {
  // Every workflow that runs npm run check fetches the tags (checks, publish build, deploy); a local checkout may not.
  console.log('not run: no v* tags in this checkout (fetch them to count the real rules)');
  process.exit(0);
}

// Versions the build publishes: every tag that shipped browser files, plus this tree's own
// version, plus one more release.
const versions = new Set(tags.filter((tag) => browserFiles(root, tag).length).map((tag) => tag.slice(1)));
versions.add(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
const base = headerRuleCount(readFileSync(new URL('../_headers', import.meta.url), 'utf8'));
const count = base + versions.size + 1;

const problem = headerBudgetProblem(count);
if (problem) {
  console.error(`${problem} ${base} base rules + ${versions.size} published versions + 1 for the next release.`);
  process.exit(1);
}
console.log(
  `_headers rules: ${count} of ${MAX_HEADER_RULES} (${base} base, ${versions.size} versions, 1 next release), headroom ${MAX_HEADER_RULES - count}, at least ${MIN_HEADER_HEADROOM} required`,
);
