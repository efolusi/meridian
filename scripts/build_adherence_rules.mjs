#!/usr/bin/env node
/**
 * Keep the prop rules of _adherence.oxlintrc.json equal to the component types.
 *
 * The .d.ts file of a component is the one source of its props. The docs
 * catalogue (site/registry.js) is generated from it by build_docs_registry.mjs;
 * this script reads that catalogue and rewrites the two kinds of rule the lint
 * file holds for a component:
 *
 *   1. "doesn't accept that prop": a closed list of the declared props. A
 *      component whose type extends native attributes (React.ButtonHTMLAttributes
 *      and so on) has no closed list, so it gets no such rule.
 *   2. "must be one of": the values of a prop whose type is a union of string
 *      literals. A prop the type no longer has, or whose type is not such a
 *      union, gets no such rule.
 *
 * Only components that already have a rule are touched, so adding a rule for a
 * new component stays an editorial choice, and a rule can no longer disagree
 * with the type. The file ships to consumers (.oxlintrc.json, line 2), so a rule
 * that rejects valid code is a bug in what we publish.
 *
 *   node scripts/build_adherence_rules.mjs          rewrite the rules
 *   node scripts/build_adherence_rules.mjs --check  fail when they are stale
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILE = path.join(ROOT, '_adherence.oxlintrc.json');
const CHECK = process.argv.includes('--check');

// Props every element takes whatever the type says (React's own).
const PASSTHROUGH = ['key', 'ref', 'className', 'style', 'children'];

const PROP_RULE = /^JSXOpeningElement\[name\.name='(\w+)'\] > JSXAttribute > JSXIdentifier\[name!=\//;
const VALUE_RULE =
  /^JSXOpeningElement\[name\.name='(\w+)'\] > JSXAttribute\[name\.name='([\w-]+)'\] > Literal\[value!=\//;

const docsSource = fs.readFileSync(path.join(ROOT, 'site/registry.js'), 'utf8');
const groups = JSON.parse(docsSource.slice(docsSource.indexOf('['), docsSource.lastIndexOf(';')));
const docs = new Map(groups.flatMap((group) => group.items.map((item) => [item.name, item])));

const source = fs.readFileSync(FILE, 'utf8');
const adherence = JSON.parse(source);
const [level, ...rules] = adherence.rules['no-restricted-syntax'];

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, '_ds_manifest.json'), 'utf8'));
const sourceOf = new Map(manifest.components.map((component) => [component.name, component.sourcePath]));

/** The `type Name = 'a' | 'b'` aliases of a component's .d.ts, by name. */
function aliasesOf(name) {
  const sourcePath = sourceOf.get(name);
  const file = sourcePath && path.join(ROOT, sourcePath.replace(/\.jsx$/, '.d.ts'));
  if (!file || !fs.existsSync(file)) return new Map();
  const text = fs.readFileSync(file, 'utf8');
  return new Map(
    [...text.matchAll(/(?:export\s+)?type\s+(\w+)\s*=\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]),
  );
}

/** The values of a prop typed as a union of string literals (or one alias of such a union), or null. */
function literalValues(type, aliases) {
  type = aliases.get(type.trim()) ?? type;
  const parts = type.split('|').map((part) => part.trim());
  const values = parts.map((part) => part.match(/^'([^']*)'$/)?.[1]);
  return values.every((value) => value !== undefined) ? values : null;
}

const regenerated = [];
for (const rule of rules) {
  const prop = rule.selector.match(PROP_RULE);
  const value = rule.selector.match(VALUE_RULE);
  const name = (prop || value)?.[1];
  const doc = name && docs.get(name);
  if (!doc) {
    regenerated.push(rule);
    continue;
  }
  if (prop) {
    if (doc.ext || !doc.props.length) continue;
    const declared = doc.props.map((entry) => entry.n);
    const allowed = [...new Set([...declared, ...PASSTHROUGH])];
    regenerated.push({
      selector: `JSXOpeningElement[name.name='${name}'] > JSXAttribute > JSXIdentifier[name!=/^(?:${allowed.join('|')})$/]`,
      message: `<${name}> doesn't accept that prop. Declared props: ${declared.join(', ')}.`,
    });
  } else {
    const entry = doc.props.find((candidate) => candidate.n === value[2]);
    const values = entry && literalValues(entry.t, aliasesOf(name));
    if (!values) continue;
    regenerated.push({
      selector: `JSXOpeningElement[name.name='${name}'] > JSXAttribute[name.name='${value[2]}'] > Literal[value!=/^(?:${values.join('|')})$/]`,
      message: `<${name}> ${value[2]} must be one of ${values.map((entry) => `'${entry}'`).join(' | ')}.`,
    });
  }
}
// A component that extends native attributes has no closed prop list, but its own string-literal
// props still have a closed set of values: add the value rule for every such prop of a component
// that already has a rule (a prop that takes any string, such as `type` from the native attributes,
// is not in the type's own list and gets none).
const known = new Set(regenerated.map((rule) => rule.selector));
const covered = new Set(
  rules.map((rule) => (rule.selector.match(PROP_RULE) || rule.selector.match(VALUE_RULE))?.[1]).filter(Boolean),
);
for (const name of covered) {
  const doc = docs.get(name);
  if (!doc) continue;
  for (const entry of doc.props) {
    const values = literalValues(entry.t, aliasesOf(name));
    if (!values) continue;
    const selector = `JSXOpeningElement[name.name='${name}'] > JSXAttribute[name.name='${entry.n}'] > Literal[value!=/^(?:${values.join('|')})$/]`;
    if (known.has(selector)) continue;
    regenerated.push({
      selector,
      message: `<${name}> ${entry.n} must be one of ${values.map((value) => `'${value}'`).join(' | ')}.`,
    });
  }
}
adherence.rules['no-restricted-syntax'] = [level, ...regenerated];

// Same escaping as json.dumps in sync_manifest.py, which also writes this file.
const text =
  JSON.stringify(adherence, null, 2).replace(
    /[\u0080-￿]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  ) + '\n';
if (text === source) {
  process.stdout.write(`_adherence.oxlintrc.json: ${regenerated.length} rules match the component types\n`);
} else if (CHECK) {
  process.stderr.write(
    '_adherence.oxlintrc.json prop rules are out of date: run node scripts/build_adherence_rules.mjs\n',
  );
  process.exit(1);
} else {
  fs.writeFileSync(FILE, text);
  process.stdout.write(
    `_adherence.oxlintrc.json: ${rules.length} rules read, ${regenerated.length} written from the component types\n`,
  );
}
