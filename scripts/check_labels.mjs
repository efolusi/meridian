#!/usr/bin/env node
/**
 * Gate: no component writes an English label of its own in its markup.
 *
 * Every word a part shows or speaks comes from a prop: a `labels` object (or a
 * named prop) over built-in English and Indonesian sets chosen by `lang`, as
 * IntegrationGrid and FeatureMatrix do. This script parses every
 * components/**\/*.jsx file with the TypeScript parser and reports, with file and
 * line, a string that holds a letter when it is:
 *   - JSX text between tags (`<span>Copy</span>`);
 *   - the value of a label attribute (aria-label, aria-roledescription,
 *     aria-valuetext, aria-description, title, placeholder, alt, label), as a
 *     literal or a literal inside `{...}`, also inside a ternary, `??` or `||`;
 *   - a literal child in `{...}` (`{open ? 'Hide' : 'Show'}`);
 *   - the default value of a destructured prop named label, title, placeholder,
 *     alt, note, message, heading, caption or empty, or ending in one of those words
 *     (`label = 'Copy'`, `approveLabel = 'Approve'`, `rejectedNote = '...'`);
 *   - in each of those places, the literal parts of a `+` join and of a template
 *     literal (`'Source ' + index`, `${n} selected`).
 *
 * It cannot see: words built in a helper function or a variable and passed in
 * through that name (`const who = 'You'; ... {who}`), words in CSS `content:`, words in a .d.ts or a
 * prompt file, and strings in files outside components/. A word set kept in a
 * module-level object (`const LABELS = { en: {...}, id: {...} }`) is the
 * intended place and is not reported; instead each such set is checked: en and
 * id have the same keys and the same `{placeholders}` in each label, and every
 * plural label (`name.one`, `name.other`) has its `.other` form.
 *
 *   node scripts/check_labels.mjs           fail on any finding
 *   node scripts/check_labels.mjs --list    print the findings and exit 0
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIST = process.argv.includes('--list');

const LABEL_ATTRS = new Set([
  'aria-label',
  'aria-roledescription',
  'aria-valuetext',
  'aria-description',
  'title',
  'placeholder',
  'alt',
  'label',
]);
const LABEL_PROP = /^(label|title|placeholder|alt|note|message|heading|caption|empty)$|(Label|Text|Title|Note|Message|Placeholder|Heading|Caption)$/;
const HAS_LETTER = /\p{L}/u;

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return files(p);
    return e.name.endsWith('.jsx') ? [p] : [];
  });
}

/** The string literals an expression can evaluate to, through ternaries, `??`, `||`, `&&` and parentheses. */
function literals(node) {
  if (!node) return [];
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node];
  if (ts.isTemplateExpression(node)) {
    return [node.head, ...node.templateSpans.flatMap((s) => [...literals(s.expression), s.literal])];
  }
  if (ts.isParenthesizedExpression(node)) return literals(node.expression);
  if (ts.isConditionalExpression(node)) return [...literals(node.whenTrue), ...literals(node.whenFalse)];
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.QuestionQuestionToken || op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.PlusToken) {
      return [...literals(node.left), ...literals(node.right)];
    }
    if (op === ts.SyntaxKind.AmpersandAmpersandToken) return literals(node.right);
  }
  return [];
}

export function findLabels(source, fileName = 'file.jsx') {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const found = [];
  const add = (node, kind, text) => {
    const value = text.trim().replace(/\s+/g, ' ');
    if (!HAS_LETTER.test(value)) return;
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    found.push({ line: line + 1, kind, text: value });
  };
  const visit = (node) => {
    if (ts.isJsxText(node)) add(node, 'text', node.text);
    else if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(sf);
      if (LABEL_ATTRS.has(name) && node.initializer) {
        const init = node.initializer;
        const values = ts.isStringLiteral(init) ? [init] : ts.isJsxExpression(init) ? literals(init.expression) : [];
        for (const v of values) add(v, name, v.text);
      }
    } else if (ts.isJsxExpression(node) && node.parent && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) {
      for (const v of literals(node.expression)) add(v, 'child', v.text);
    } else if (ts.isBindingElement(node) && node.initializer) {
      const name = (node.propertyName ?? node.name).getText(sf);
      if (LABEL_PROP.test(name)) for (const v of literals(node.initializer)) add(v, `default ${name}`, v.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

const PLURAL = /\.(zero|one|two|few|many|other)$/;
const placeholders = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

const keyOf = (prop, sf) => (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name) ? prop.name.text : prop.name.getText(sf));

/** The string values of an object literal, by key; null when a value is not a plain string. */
function wordsOf(node, sf) {
  const words = {};
  for (const prop of node.properties) {
    if (!ts.isPropertyAssignment(prop)) return null;
    const key = keyOf(prop, sf);
    if (!ts.isStringLiteral(prop.initializer) && !ts.isNoSubstitutionTemplateLiteral(prop.initializer)) return null;
    words[key] = prop.initializer.text;
  }
  return words;
}

/**
 * Compare the built-in English and Indonesian sets of every `const ...LABELS = { en: {...}, id: {...} }` in a file:
 * the same keys (a plural key `name.one` counts as `name`, and each plural label has its `.other` form) and the same
 * `{placeholders}` in each label.
 */
export function checkSets(source, fileName = 'file.jsx') {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const faults = [];
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && /LABELS$/.test(node.name.getText(sf)) && node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
      const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
      const sets = {};
      for (const prop of node.initializer.properties) {
        if (ts.isPropertyAssignment(prop) && ts.isObjectLiteralExpression(prop.initializer)) sets[keyOf(prop, sf)] = wordsOf(prop.initializer, sf);
      }
      const at = `${node.name.getText(sf)} (line ${line + 1})`;
      if (!sets.en || !sets.id) faults.push(`${at}: needs an en and an id set`);
      else {
        const shape = (words) => {
          const out = {};
          for (const [key, text] of Object.entries(words)) {
            const base = key.replace(PLURAL, '');
            (out[base] ??= { plural: PLURAL.test(key), forms: {}, holes: new Set() }).forms[key] = text;
            out[base].holes.add(placeholders(text));
          }
          return out;
        };
        const en = shape(sets.en);
        const id = shape(sets.id);
        for (const key of new Set([...Object.keys(en), ...Object.keys(id)])) {
          if (!en[key]) faults.push(`${at}: id has "${key}", en does not`);
          else if (!id[key]) faults.push(`${at}: en has "${key}", id does not`);
          else {
            for (const [name, set] of [['en', en[key]], ['id', id[key]]]) {
              if (set.plural && !(`${key}.other` in set.forms)) faults.push(`${at}: ${name} "${key}" has no "${key}.other" form`);
            }
            const holes = new Set([...en[key].holes, ...id[key].holes]);
            if (holes.size > 1) faults.push(`${at}: "${key}" has different placeholders in en and id`);
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return faults;
}

function main() {
  const all = [];
  const faults = [];
  for (const file of files(path.join(ROOT, 'components')).sort()) {
    const rel = path.relative(ROOT, file);
    const source = fs.readFileSync(file, 'utf8');
    for (const f of findLabels(source, rel)) all.push({ file: rel, ...f });
    for (const fault of checkSets(source, rel)) faults.push(`${rel}: ${fault}`);
  }
  for (const f of all) console.log(`${f.file}:${f.line}  ${f.kind}  ${JSON.stringify(f.text)}`);
  for (const fault of faults) console.log(fault);
  if ((all.length || faults.length) && !LIST) {
    if (all.length) {
      console.error(
        `\n${all.length} hard-coded label(s) in components. Give each one a prop: a key in the part's labels, with an English and an Indonesian word, chosen by lang.`,
      );
    }
    if (faults.length) console.error(`\n${faults.length} fault(s) in the built-in label sets.`);
    process.exit(1);
  }
  if (!all.length && !faults.length) console.log('no hard-coded labels in components/, and every en and id label set matches');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
