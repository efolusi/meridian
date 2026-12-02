// MD272: the .d.ts file of a component is the one source of its props. The docs
// catalogue (site/registry.js), the prompt file and the lint rules of
// _adherence.oxlintrc.json all say something about those props; each is read here
// against the type, never against a second written list.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const docsSource = read('site/registry.js');
const GROUPS = JSON.parse(docsSource.slice(docsSource.indexOf('['), docsSource.lastIndexOf(';')));
const manifest = JSON.parse(read('_ds_manifest.json'));
const sourceOf = new Map(manifest.components.map((component) => [component.name, component.sourcePath]));
const docs = GROUPS.flatMap((group) => group.items).filter((item) => sourceOf.has(item.name));
const tokenText = fs
  .readdirSync(path.join(ROOT, 'tokens'))
  .filter((file) => file.endsWith('.css'))
  .map((file) => read(`tokens/${file}`))
  .join('\n');

const dtsPath = (name) => sourceOf.get(name).replace(/\.jsx$/, '.d.ts');
const dtsOf = (name) => (fs.existsSync(path.join(ROOT, dtsPath(name))) ? read(dtsPath(name)) : '');

/** `type Name = 'a' | 'b'` aliases of a .d.ts, and the literal values a prop type stands for (or null). */
function literalValues(type, dts) {
  const aliases = new Map(
    [...dts.matchAll(/(?:export\s+)?type\s+(\w+)\s*=\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]),
  );
  const parts = (aliases.get(type.trim()) ?? type).split('|').map((part) => part.trim());
  const values = parts.map((part) => part.match(/^'([^']*)'$/)?.[1]);
  return values.every((value) => value !== undefined) ? values : null;
}

describe('the docs props come from the type', () => {
  it('reads real lists', () => {
    expect(docs.length).toBeGreaterThan(100);
  });

  it('no component is documented with a prop its .d.ts does not declare', () => {
    const wrong = [];
    for (const item of docs) {
      const dts = dtsOf(item.name);
      for (const prop of item.props) {
        const declared = new RegExp(`(^|[\\s{;,])['"]?${prop.n.replace(/[-]/g, '\\-')}['"]?\\??\\s*:`).test(dts);
        if (!declared) wrong.push(`${item.name}.${prop.n}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('a component whose .d.ts declares its own props is not documented without them', () => {
    // Icon was documented with no props because its item was looked up by a source path it does not have.
    const empty = docs
      .filter(
        (item) => !item.ext && !item.props.length && /\binterface\s+\w+Props\b[^{]*\{\s*\w/.test(dtsOf(item.name)),
      )
      .map((item) => item.name);
    expect(empty).toEqual([]);
  });

  it('Dialog is documented by its root props, not a hand table', () => {
    const dialog = docs.find((item) => item.name === 'Dialog');
    expect(dialog.props.map((prop) => prop.n)).toEqual(['open', 'defaultOpen', 'onOpenChange', 'children']);
  });

  it('a pixel size in a description is a size the source or the tokens hold', () => {
    const wrong = [];
    for (const item of docs) {
      const jsx = read(sourceOf.get(item.name));
      for (const match of item.desc.matchAll(/\b(\d+)\s?px\b/g)) {
        const found =
          new RegExp(`\\b${match[1]}(px)?\\b`).test(jsx) || new RegExp(`:\\s*${match[1]}px\\b`).test(tokenText);
        if (!found) wrong.push(`${item.name}: ${match[0]}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('Progress says 8px, the height of its track', () => {
    expect(docs.find((item) => item.name === 'Progress').desc).toMatch(/\b8px\b/);
    expect(read('site/descriptions.id.json')).not.toMatch(/"Progress":[^\n]*4px/);
  });
});

describe('the prompt files use the values of the type', () => {
  it('every literal prop value in a prompt example is in the union its type declares', () => {
    const wrong = [];
    for (const item of docs) {
      const promptFile = sourceOf.get(item.name).replace(/\.jsx$/, '.prompt.md');
      if (!fs.existsSync(path.join(ROOT, promptFile))) continue;
      const dts = dtsOf(item.name);
      const fences = [...read(promptFile).matchAll(/```jsx\n([\s\S]*?)```/g)].map((match) => match[1]);
      for (const fence of fences) {
        for (const tag of fence.matchAll(new RegExp(`<${item.name}\\b((?:[^>{]|\\{[^}]*\\})*)>`, 'g'))) {
          for (const [, prop, value] of tag[1].matchAll(/\b([A-Za-z][\w-]*)="([^"]*)"/g)) {
            const entry = item.props.find((candidate) => candidate.n === prop);
            const values = entry && literalValues(entry.t, dts);
            if (values && !values.includes(value)) wrong.push(`${item.name} ${prop}="${value}"`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('every style a Badge variant class paints is a typed variant, and the prompt shows each', () => {
    const jsx = read('components/display/Badge.jsx');
    const painted = [...new Set([...jsx.matchAll(/\.ef-badge--([a-z]+)\s*\{/g)].map((match) => match[1]))];
    const typed = literalValues('BadgeVariant', read('components/display/Badge.d.ts'));
    expect(typed).toEqual(expect.arrayContaining(painted));
    const prompt = read('components/display/Badge.prompt.md');
    for (const variant of typed.filter((value) => value !== 'default'))
      expect(prompt, variant).toMatch(new RegExp(`variant="${variant}"`));
    expect(prompt).toMatch(/<Badge>Default<\/Badge>/);
  });
});

describe('the lint rules follow the type', () => {
  it('_adherence.oxlintrc.json prop and value rules equal what the types say', () => {
    const result = spawnSync(process.execPath, ['scripts/build_adherence_rules.mjs', '--check'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    expect(result.stderr + result.stdout, 'run node scripts/build_adherence_rules.mjs').toMatch(
      /match the component types/,
    );
    expect(result.status).toBe(0);
  });

  it('a rule never rejects a variant or a size the type has', () => {
    const rules = JSON.parse(read('_adherence.oxlintrc.json')).rules['no-restricted-syntax'];
    const wrong = [];
    for (const rule of rules.slice(1)) {
      const match = rule.selector.match(
        /name\.name='(\w+)'\] > JSXAttribute\[name\.name='([\w-]+)'\] > Literal\[value!=\/\^\(\?:(.*)\)\$\//,
      );
      if (!match) continue;
      const item = docs.find((candidate) => candidate.name === match[1]);
      const entry = item?.props.find((candidate) => candidate.n === match[2]);
      const typed = entry && literalValues(entry.t, dtsOf(item.name));
      if (!typed || [...typed].sort().join('|') !== match[3].split('|').sort().join('|'))
        wrong.push(`${match[1]}.${match[2]}`);
    }
    expect(wrong).toEqual([]);
  });

  it('keeps value rules for the string-literal props of components that extend native attributes', () => {
    const rules = JSON.parse(read('_adherence.oxlintrc.json'))
      .rules['no-restricted-syntax'].map((rule) => rule.selector)
      .join('\n');
    for (const [name, prop] of [
      ['Confirmation', 'status'],
      ['Toggle', 'variant'],
      ['Button', 'shape'],
      ['Button', 'variant'],
    ]) {
      expect(rules, `${name}.${prop}`).toContain(`name.name='${name}'] > JSXAttribute[name.name='${prop}']`);
    }
  });
});

describe('the types hold what the components read', () => {
  it('Toast types custom, Dialog types the overlay props, Select says position is ignored', () => {
    expect(read('components/feedback/Toast.jsx')).toContain("item.type === 'custom'");
    expect(read('components/feedback/Toast.d.ts')).toMatch(/ToastType = [^;]*'custom'/);
    expect(read('components/feedback/Dialog.jsx')).toContain('overlayProps');
    expect(read('components/feedback/Dialog.d.ts')).toMatch(/overlayProps\?:/);
    expect(read('components/feedback/Dialog.d.ts')).toMatch(/overlayRef\?:/);
    expect(read('components/forms/Select.d.ts')).toMatch(/ignored[^}]*position\?:/);
  });

  it('the Button prompt names every variant and size of its type', () => {
    const dts = read('components/forms/Button.d.ts');
    const prompt = read('components/forms/Button.prompt.md');
    const variants = literalValues(dts.match(/variant\?: ([^;]+);/)[1], dts);
    const sizes = literalValues(dts.match(/size\?: ([^;]+);/)[1], dts);
    for (const variant of variants) expect(prompt, `variant ${variant}`).toMatch(new RegExp('`' + variant + '`'));
    for (const size of sizes.filter((value) => !['default', 'md', 'sm', 'lg'].includes(value))) {
      expect(prompt, `size ${size}`).toMatch(new RegExp('`' + size + '`'));
    }
    expect(prompt).not.toMatch(/espresso ink/);
  });

  it('SegmentedControl is described as the glass control it is', () => {
    const entry = docs.find((item) => item.name === 'SegmentedControl');
    expect(entry.desc).toMatch(/glass/);
    expect(entry.desc).not.toMatch(/sand|hairline/);
  });
});
