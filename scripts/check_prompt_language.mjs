#!/usr/bin/env node
/**
 * A component prompt file is English, from the first line to the last (MD223).
 *
 * Five `*.prompt.md` files shipped with Indonesian prose: four whole descriptions and five
 * closing paragraphs (nine lines). Because the registry description is the first prose line of the
 * file, those four also put Indonesian into registry.json, llms.txt and the docs cards.
 * The Indonesian text of a component lives in two places, both outside the prompt file:
 *
 *   site/descriptions.id.json   the one-line description (gate: check_descriptions_id.mjs)
 *   site/guidance.id.json       longer guidance, a list of paragraphs per component
 *
 * Two rules:
 *
 *   1. Fails when a tracked `*.prompt.md` has a line of Indonesian prose. Fenced code, inline
 *      code, URLs and quoted examples are skipped, so a component may show Indonesian demo
 *      text ("Saya sudah membaca dan menyetujui") and the language names that LanguageSwitch
 *      spells. A line counts as Indonesian when two different Indonesian function words appear.
 *   2. Fails when site/guidance.id.json names a component that does not exist, has an empty
 *      list, or holds a paragraph that is not Indonesian: one language per file goes both ways.
 *
 *   node scripts/check_prompt_language.mjs
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const GUIDANCE_FILE = `${ROOT}site/guidance.id.json`;
const DESCRIPTIONS_FILE = `${ROOT}site/descriptions.id.json`;

/** Function words that are Indonesian and not English. Two different ones on a line make it Indonesian. */
const MARKERS = new Set([
  'yang',
  'dengan',
  'untuk',
  'dan',
  'atau',
  'pada',
  'adalah',
  'jika',
  'bila',
  'tidak',
  'dapat',
  'dari',
  'ini',
  'itu',
  'maupun',
  'serta',
  'sebagai',
  'agar',
  'supaya',
  'sehingga',
  'karena',
  'secara',
  'akan',
  'juga',
  'sudah',
  'belum',
  'harus',
  'bisa',
  'oleh',
  'dalam',
  'selalu',
  'setiap',
  'tanpa',
  'bagi',
  'saat',
  'ketika',
  'hanya',
  'lebih',
  'pakai',
  'gunakan',
  'beri',
  'tulis',
]);

/** The prose of a line: code spans, URLs and quoted examples removed, so only our own words are read. */
function prose(line) {
  return line
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/"[^"]*"|“[^”]*”/g, ' ');
}

function indonesianWords(line) {
  const words =
    prose(line)
      .toLowerCase()
      .match(/[a-z]+/g) ?? [];
  return [...new Set(words.filter((w) => MARKERS.has(w)))];
}

/** Lines of Indonesian prose in `text`, outside fenced code: [{ line, words }]. */
export function indonesianLines(text) {
  const hits = [];
  let fenced = false;
  text.split('\n').forEach((line, i) => {
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      return;
    }
    if (fenced) return;
    const words = indonesianWords(line);
    if (words.length >= 2) hits.push({ line: i + 1, words });
  });
  return hits;
}

export function trackedPromptFiles() {
  return execFileSync('git', ['ls-files', 'components/**/*.prompt.md'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
}

/** One message per Indonesian line in the given prompt files. */
export function promptViolations(files) {
  return files.flatMap((file) =>
    indonesianLines(readFileSync(`${ROOT}${file}`, 'utf8')).map(
      (h) => `${file}:${h.line}: Indonesian prose (${h.words.join(', ')})`,
    ),
  );
}

/** Problems in the guidance map { Component: [paragraph, ...] } given the set of component names. */
export function guidanceViolations(guidance, names) {
  const out = [];
  for (const [name, paragraphs] of Object.entries(guidance)) {
    if (!names.has(name)) {
      out.push(`${name}: not a component (remove it from site/guidance.id.json)`);
      continue;
    }
    if (!Array.isArray(paragraphs) || paragraphs.length === 0) {
      out.push(`${name}: empty list of paragraphs`);
      continue;
    }
    paragraphs.forEach((p, i) => {
      if (typeof p !== 'string' || indonesianWords(p).length < 2) {
        out.push(`${name}[${i}]: not Indonesian (site/guidance.id.json holds Indonesian only)`);
      }
    });
  }
  return out;
}

function main() {
  const files = trackedPromptFiles();
  const names = new Set(Object.keys(JSON.parse(readFileSync(DESCRIPTIONS_FILE, 'utf8'))));
  const guidance = JSON.parse(readFileSync(GUIDANCE_FILE, 'utf8'));
  const bad = [...promptViolations(files), ...guidanceViolations(guidance, names)];
  if (bad.length) {
    process.stderr.write(
      `A prompt file is English and site/guidance.id.json is Indonesian (MD223):\n${bad.map((b) => `  ${b}`).join('\n')}\n` +
        'Move the Indonesian paragraph to site/guidance.id.json under the component name and write the English in the prompt file.\n',
    );
    process.exit(1);
  }
  process.stdout.write(
    `prompt language: ok (${files.length} prompt files in English, ${Object.keys(guidance).length} components with Indonesian guidance)\n`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
