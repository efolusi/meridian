#!/usr/bin/env node
// Write what the generators changed as one patch, and say in the job summary what it does to the size budget.
//
//   node scripts/check_all.mjs --generate && node scripts/regenerated_patch.mjs <patch file>
//
// The regenerate job of checks.yml runs it on a clean checkout. It stages every change (a new generated file is
// untracked, and a plain `git diff` leaves it out), so run it on a tree without other work in it.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { overBudget } from './check_size.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET = 'scripts/size_budget.json';

/** The budget entries that differ: { name, before, after }, with null for an entry that is not on that side. */
export function budgetChanges(before, after) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter((name) => before[name] !== after[name])
    .map((name) => ({ name, before: before[name] ?? null, after: after[name] ?? null }));
}

/** A budget is looser when an entry allows more bytes, or when an entry is gone. */
export const isLooser = ({ before, after }) => before !== null && (after === null || after > before);

/** Only the budget moved, and inside the tolerance the gate allows: build noise, not a stale file. */
export const isNoise = (files, before, after) =>
  files.length === 1 && files[0] === BUDGET && overBudget(after, before).length === 0;

/** The job summary, in Markdown. */
export function summary(files, changes) {
  if (files.length === 0) {
    return '## Generated files\n\nNothing is stale on this branch, so there is no patch. The gates job failed on something else.\n';
  }
  const lines = [
    '## Generated files',
    '',
    `The artifact \`regenerated.patch\` rebuilds ${files.length} generated file(s). Read it, then on the branch:`,
    '',
    '```bash',
    `gh run download ${process.env.GITHUB_RUN_ID ?? '<run id>'} -n regenerated.patch`,
    'git apply regenerated.patch && rm regenerated.patch',
    '```',
    '',
    'It is built from the head of the branch. When the branch is behind main, merge main first and take the patch of the next run.',
    '',
    ...files.map((file) => `- \`${file}\``),
    '',
  ];
  if (changes.length > 0) {
    const looser = changes.filter(isLooser);
    lines.push(
      looser.length > 0
        ? `### Warning: this patch loosens the size budget (${looser.length} of ${changes.length} changed entries)`
        : '### Size budget: no entry gets looser',
      '',
      ...(looser.length > 0
        ? ['Say in the pull request why the growth is intended, or make the change smaller.', '']
        : []),
      '| Entry | Before | After | Change |',
      '| --- | ---: | ---: | --- |',
      ...changes.map((change) => {
        const { name, before, after } = change;
        const delta =
          before === null ? 'new' : after === null ? 'removed' : `${after > before ? '+' : ''}${after - before}`;
        return `| \`${name}\` | ${before ?? '-'} | ${after ?? '-'} | ${delta}${isLooser(change) ? ' (looser)' : ''} |`;
      }),
      '',
    );
  }
  return lines.join('\n');
}

function main() {
  const out = process.argv[2];
  if (!out) {
    console.error('usage: node scripts/regenerated_patch.mjs <patch file>');
    process.exit(2);
  }
  const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 256 * 1024 * 1024 });
  git('add', '--all');
  let files = git('diff', '--cached', '--name-only').toString().split('\n').filter(Boolean);
  const before = JSON.parse(git('show', `HEAD:${BUDGET}`).toString());
  const after = JSON.parse(fs.readFileSync(path.join(ROOT, BUDGET), 'utf8'));
  if (isNoise(files, before, after)) files = [];
  if (files.length > 0) fs.writeFileSync(out, git('diff', '--cached', '--binary'));

  const text = summary(files, budgetChanges(before, after));
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${files.length > 0}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
