#!/usr/bin/env node
/**
 * Gate: no internal tracker number in what this public repository shows.
 *
 * A tracker number is two capital letters and two or more digits as a whole word, such as a row of a private work
 * list. It means nothing to a reader of this repository and names a list they cannot see. This script reports one, by
 * file and line, when it stands:
 *   - anywhere in a text file under site/ (the generated site/registry/ excepted), or in CHANGELOG.md;
 *   - in a comment of a source file (.js, .mjs, .jsx, .ts, .css, .html, .py, .sh, .yml, .yaml): after //, inside
 *     a /* *\/ or <!-- --> block, or after # in Python, shell and YAML.
 *
 * Not a tracker number, and never reported: a hex colour (#DC2626), and the codes of outside tools in ALLOWED, such as
 * ShellCheck's SC2016 and TypeScript's TS2846.
 *
 * It does not read strings in code (a test name, a message), file names, the other Markdown files, or binary files.
 *
 *   node scripts/check_tracker_numbers.mjs          fail on any finding
 *   node scripts/check_tracker_numbers.mjs --list   print the findings and exit 0
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NUMBER = /(?<![#\w-])[A-Z]{2}\d{2,}\b/g;
// The codes of outside tools that look like tracker numbers: ShellCheck rules and TypeScript errors.
const ALLOWED = /^(SC|TS)\d+$/;
const CODE = /\.(js|mjs|jsx|ts|css|html|py|sh|ya?ml)$/;
const HASH = /\.(py|sh|ya?ml)$/;

/** The tracker numbers in a text, with their line numbers. */
function numbersIn(text, firstLine = 1) {
  const out = [];
  text.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(NUMBER)) if (!ALLOWED.test(m[0])) out.push({ line: firstLine + i, number: m[0] });
  });
  return out;
}

/** The comments of a source file as [line, text] pieces: // and # to the end of the line, /* *\/ and <!-- --> blocks. */
export function commentsOf(source, file) {
  const pieces = [];
  const lines = source.split('\n');
  let block = null; // the closing mark of the open block comment
  lines.forEach((line, i) => {
    let rest = line;
    let at = 0;
    while (rest.length) {
      if (block) {
        const end = rest.indexOf(block);
        pieces.push([i + 1, end < 0 ? rest : rest.slice(0, end)]);
        if (end < 0) return;
        rest = rest.slice(end + block.length);
        at += end + block.length;
        block = null;
        continue;
      }
      const marks = [
        ['/*', '*/'],
        ['<!--', '-->'],
      ]
        .map(([open, close]) => [rest.indexOf(open), open, close])
        .filter(([n]) => n >= 0);
      const lineMark = HASH.test(file) ? rest.search(/(^|\s)#(?![0-9a-fA-F]{3,8}\b)/) : rest.search(/(^|[^:])\/\//);
      const first = marks.sort((a, b) => a[0] - b[0])[0];
      if (lineMark >= 0 && (!first || lineMark < first[0])) {
        pieces.push([i + 1, rest.slice(lineMark)]);
        return;
      }
      if (!first) return;
      rest = rest.slice(first[0] + first[1].length);
      at += first[0] + first[1].length;
      block = first[2];
    }
  });
  return pieces;
}

export function findNumbers(source, file) {
  if (file.startsWith('site/') || file === 'CHANGELOG.md') return numbersIn(source);
  if (!CODE.test(file)) return [];
  return commentsOf(source, file).flatMap(([line, text]) => numbersIn(text, line));
}

function main() {
  const list = process.argv.includes('--list');
  const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter((f) => f && !f.startsWith('site/registry') && !/\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip)$/.test(f))
    .filter((f) => !['_ds_bundle.js', 'llms-full.txt', 'package-lock.json', 'registry.json'].includes(f));
  const found = [];
  for (const file of files) {
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full)) continue;
    for (const f of findNumbers(fs.readFileSync(full, 'utf8'), file)) found.push(`${file}:${f.line}  ${f.number}`);
  }
  for (const f of found) console.log(f);
  if (found.length && !list) {
    console.error(`\n${found.length} internal tracker number(s). Say what the change does instead; the number names a list a reader cannot see.`);
    process.exit(1);
  }
  if (!found.length) console.log('no internal tracker numbers in site/, CHANGELOG.md or source comments');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
