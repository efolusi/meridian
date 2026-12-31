#!/usr/bin/env node
/**
 * Gate: no internal tracker number in what this public repository shows.
 *
 * A tracker number is two capital letters and two or more digits as a whole word, such as a row of a private work
 * list. It means nothing to a reader of this repository. This script reports one, by file and line, when it stands:
 *   - anywhere in a text file under site/ (the generated files excepted) or in a Markdown file;
 *   - in a comment of a source file (.js, .mjs, .jsx, .ts, .css, .html, .py, .sh, .yml, .yaml): after //, inside
 *     a /* *\/ or <!-- --> block, or after # in Python, shell and YAML.
 *
 * Not a tracker number, and never reported: a hex colour (#DC2626), and the codes of outside tools in ALLOWED, such as
 * ShellCheck's SC2016 and TypeScript's TS2846.
 *
 * It does not read strings in code (a test name, a message), file names, JSON files, or binary files.
 *
 *   node scripts/check_tracker_numbers.mjs          fail on a number above what KNOWN allows
 *   node scripts/check_tracker_numbers.mjs --list   print every number, the known ones too, and exit 0
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain } from './is_main.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NUMBER = /(?<![#\w-])[A-Z]{2}\d{2,}\b/g;
// The codes of outside tools that look like tracker numbers: ShellCheck rules and TypeScript errors.
const ALLOWED = /^(SC|TS)\d+$/;
const CODE = /\.(js|mjs|jsx|ts|css|html|py|sh|ya?ml)$/;
const HASH = /\.(py|sh|ya?ml)$/;
// Written by a script or copied from elsewhere: cleaned at the source, not here.
const GENERATED =
  /^(site\/(registry|vendor\/|interfaces\.json|sizes\.json)|_ds_bundle\.js$|llms-full\.txt$|registry\/components\.css$)/;
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip)$/;

/**
 * Files that still hold numbers, and how many each may hold. A count only goes down: a file above it fails, and an entry is
 * lowered or removed by the change that cleans its file.
 */
export const KNOWN = {
  'CHANGELOG.md': 352,
  'DESIGN.md': 62,
  'tests/design-md.test.mjs': 2,
  // Comments that are compiled into the bundle or the registry: they go with the next change that rebuilds those.
  'components/marketing/Hero.jsx': 1,
  'components/navigation/SideNav.d.ts': 1,
  'components/navigation/SideNav.prompt.md': 1,
  'guidelines/accessibility.md': 1,
  '.github/workflows/checks.yml': 2,
};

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
    while (rest.length) {
      if (block) {
        const end = rest.indexOf(block);
        pieces.push([i + 1, end < 0 ? rest : rest.slice(0, end)]);
        if (end < 0) return;
        rest = rest.slice(end + block.length);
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
      block = first[2];
    }
  });
  return pieces;
}

export function findNumbers(source, file) {
  if (file.startsWith('site/') || file.endsWith('.md')) return numbersIn(source);
  if (!CODE.test(file)) return [];
  return commentsOf(source, file).flatMap(([line, text]) => numbersIn(text, line));
}

/** The files with more numbers than `known` allows. `found` is { file: findings }. */
export function overKnown(found, known = KNOWN) {
  return Object.keys(found).filter((file) => found[file].length > (known[file] ?? 0));
}

function main() {
  const found = {};
  const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n');
  for (const file of files.filter((f) => f && !GENERATED.test(f) && !BINARY.test(f))) {
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full)) continue;
    const numbers = findNumbers(fs.readFileSync(full, 'utf8'), file);
    if (numbers.length) found[file] = numbers;
  }
  const list = process.argv.includes('--list');
  const over = list ? Object.keys(found) : overKnown(found);
  for (const file of over) for (const f of found[file]) console.log(`${file}:${f.line}  ${f.number}`);
  if (list) return;
  if (over.length) {
    for (const file of over)
      console.error(`${file}: ${found[file].length} tracker number(s), ${KNOWN[file] ?? 0} allowed`);
    console.error('Say what the change does instead; the number names a list a reader cannot see.');
    process.exit(1);
  }
  const left = Object.values(found).reduce((sum, numbers) => sum + numbers.length, 0);
  console.log(`no new internal tracker number; ${left} known in ${Object.keys(found).length} file(s)`);
}

if (isMain(import.meta.url)) main();
