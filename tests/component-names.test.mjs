// MD269: one name per component. The docs list components by an exported name
// (Radio, Toaster, FeatureCard); the registry items are named by the build
// (radio-group, toast, featuregrid). The MCP server and the CLI take either,
// and print the docs name. The lists below are read from their one source each
// (the docs catalogue, the manifest, the registry); only the literal table in
// "known pairs" is written out, as hand-checked expected values.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { main } from '../packages/cli/src/cli.mjs';
import { openRegistry } from '../packages/cli/src/registry.mjs';
import { resolveItems } from '../packages/cli/src/resolve.mjs';
import { componentKeys, docsName, findItem, isComponent } from '../packages/cli/src/names.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

const docsSource = fs.readFileSync(path.join(ROOT, 'site/registry.js'), 'utf8');
const GROUPS = JSON.parse(docsSource.slice(docsSource.indexOf('['), docsSource.lastIndexOf(';')));
const docsNames = GROUPS.flatMap((group) => group.items.map((entry) => entry.name));
const manifest = readJSON('_ds_manifest.json');
const sourceOf = new Map(manifest.components.map((component) => [component.name, component.sourcePath]));
const registryItems = readJSON('site/registry.json').items;
const uiItems = registryItems.filter((item) => item.type === 'registry:ui');

// The public-facts rule: a component is a components/<group>/<Name>.jsx file; components/runtime/ is shared helpers.
const componentFiles = fs
  .readdirSync(path.join(ROOT, 'components'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== 'runtime')
  .flatMap((entry) =>
    fs.readdirSync(path.join(ROOT, 'components', entry.name)).filter((file) => file.endsWith('.jsx')),
  );

const text = (result) => result.content.map((part) => part.text).join('');

let client;
beforeAll(async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(ROOT, 'mcp', 'server.mjs')],
    env: { ...process.env, MERIDIAN_SOURCE: ROOT },
    stderr: 'ignore',
  });
  client = new Client({ name: 'meridian-names-test', version: '0' });
  await client.connect(transport);
}, 60000);
afterAll(async () => {
  await client?.close();
});

describe('one name per component: the lists agree', () => {
  it('reads real lists, not empty ones', () => {
    expect(docsNames.length).toBeGreaterThan(100);
    expect(componentFiles.length).toBeGreaterThan(100);
    expect(GROUPS.length).toBeGreaterThan(5);
  });

  it('every docs name is an exported name of a component file', () => {
    for (const name of docsNames) expect(sourceOf.has(name), name).toBe(true);
  });
});

describe('CLI resolve', () => {
  it('every docs name resolves to the registry item that ships its source file', async () => {
    const registry = await openRegistry(path.join(ROOT, 'site/registry'));
    const failures = [];
    for (const name of docsNames) {
      try {
        const items = await resolveItems([name], registry);
        const requested = items.at(-1);
        if (!requested.files.some((file) => file.target === sourceOf.get(name)))
          failures.push(`${name}: resolved to ${requested.name}`);
      } catch (error) {
        failures.push(`${name}: ${error.message}`);
      }
    }
    expect(failures).toEqual([]);
  });

  it('every registry name still resolves to itself', async () => {
    const registry = await openRegistry(path.join(ROOT, 'site/registry'));
    for (const item of registryItems) {
      const items = await resolveItems([item.name], registry);
      expect(items.at(-1).name, item.name).toBe(item.name);
    }
  });

  it('list prints the docs name of every component, and add prints it too', async () => {
    const out = { text: '' };
    const io = { stdout: { write: (chunk) => (out.text += chunk) }, stderr: { write() {} }, cwd: ROOT };
    expect(await main(['list', '--registry', path.join(ROOT, 'site/registry')], io)).toBe(0);
    const printed = new Set(out.text.split('\n').map((line) => line.split(/\s{2,}/)[0]));
    for (const item of uiItems.filter(isComponent)) expect(printed.has(docsName(item)), item.name).toBe(true);
    for (const item of uiItems.filter((entry) => isComponent(entry) && docsName(entry).toLowerCase() !== entry.name)) {
      expect(printed.has(item.name), `${item.name} is printed beside its docs name`).toBe(false);
    }

    const added = { text: '' };
    const addIo = { stdout: { write: (chunk) => (added.text += chunk) }, stderr: { write() {} }, cwd: ROOT };
    expect(
      await main(
        ['add', 'Radio', '--dry-run', '--dir', 'nowhere', '--registry', path.join(ROOT, 'site/registry')],
        addIo,
      ),
    ).toBe(0);
    expect(added.text).toMatch(/^Items: .*\bRadio\b/m);
    expect(added.text).not.toMatch(/radio-group/);
  });
});

describe('MCP resolve', () => {
  it('every docs name finds its component', async () => {
    const failures = [];
    for (const name of docsNames) {
      const result = await client.callTool({ name: 'get_component', arguments: { name } });
      if (result.isError) failures.push(`${name}: ${text(result)}`);
      else if (!text(result).includes(`### ${sourceOf.get(name)} `))
        failures.push(`${name}: answered with another component`);
    }
    expect(failures).toEqual([]);
  });

  it('every registry name still finds its item', async () => {
    for (const item of registryItems) {
      const result = await client.callTool({ name: 'get_component', arguments: { name: item.name } });
      expect(result.isError, item.name).toBeFalsy();
    }
  });

  it('is case-insensitive in both spellings', async () => {
    for (const name of ['RADIO', 'radio', 'Radio-Group', 'toaster', 'FEATURECARD']) {
      const result = await client.callTool({ name: 'get_component', arguments: { name } });
      expect(result.isError, name).toBeFalsy();
    }
  });

  it('list_components counts the components the docs count, in the groups the docs have, without the runtime item', async () => {
    const result = text(await client.callTool({ name: 'list_components', arguments: {} }));
    const count = Number(result.match(/^(\d+) components/)[1]);
    expect(count).toBe(componentFiles.length);
    const categories = new Set([...result.matchAll(/ \[([^\]]+)\] — /g)].flatMap((match) => match[1].split(', ')));
    expect(categories).toEqual(new Set(GROUPS.map((group) => group.id)));
    expect(Number(result.match(/^\d+ components in (\d+) categories/)[1])).toBe(GROUPS.length);
    expect(result).not.toMatch(/^- (meridian-)?runtime\b/im);
    expect(result).not.toMatch(/\[[^\]]*foundation[^\]]*\] — /);
  });

  it('list_components prints the docs name only, one line per component', async () => {
    const result = text(await client.callTool({ name: 'list_components', arguments: {} }));
    const lines = result.split('\n').filter((line) => line.startsWith('- '));
    expect(lines.length).toBe(componentFiles.length);
    for (const item of uiItems.filter(isComponent)) {
      expect(
        lines.some((line) => line.startsWith(`- ${docsName(item)} [`)),
        item.name,
      ).toBe(true);
    }
    for (const line of lines) expect(line.split(' — ')[0], line).not.toContain(' + ');
  });

  it('search_components names a component by its docs name', async () => {
    const result = text(await client.callTool({ name: 'search_components', arguments: { query: 'radio' } }));
    expect(result).toMatch(/^- Radio — /m);
  });
});

describe('the shared name rules', () => {
  // Hand-checked against the docs catalogue and the registry on 2026-12-02.
  const known = [
    ['Radio', 'radio-group'],
    ['RadioGroup', 'radio-group'],
    ['Toaster', 'toast'],
    ['Toast', 'toast'],
    ['FeatureCard', 'featuregrid'],
    ['FeatureGrid', 'featuregrid'],
    ['MessageScroller', 'message-scroller'],
    ['DirectionProvider', 'direction'],
    ['Direction', 'direction'],
    ['Chart', 'chart'],
    ['Portal', 'portal'],
    ['Button', 'button'],
  ];
  it.each(known)('%s finds the item %s', (input, name) => {
    expect(findItem(registryItems, input)?.name).toBe(name);
  });

  it('finds nothing for a name no component has', () => {
    expect(findItem(registryItems, 'Nope')).toBeUndefined();
    expect(findItem(registryItems, 'radio-')).toBeUndefined();
  });

  it('keeps blocks, starters and the shared items reachable by registry name', () => {
    for (const name of [
      'meridian-runtime',
      'meridian-base',
      registryItems.find((item) => item.type === 'registry:block').name,
    ]) {
      expect(findItem(registryItems, name)?.name).toBe(name);
    }
  });

  it('no spelling finds two different components', () => {
    const owner = new Map();
    const clashes = [];
    for (const item of uiItems.filter(isComponent)) {
      for (const key of componentKeys(item)) {
        const seen = owner.get(key.toLowerCase());
        if (seen && seen !== item.name) clashes.push(`${key}: ${seen} and ${item.name}`);
        owner.set(key.toLowerCase(), item.name);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('the MCP package carries the same rules as the CLI source', () => {
    const generated = fs.readFileSync(path.join(ROOT, 'mcp/names.mjs'), 'utf8');
    const source = fs.readFileSync(path.join(ROOT, 'packages/cli/src/names.mjs'), 'utf8');
    expect(generated.endsWith(source)).toBe(true);
    expect(JSON.parse(fs.readFileSync(path.join(ROOT, 'mcp/package.json'), 'utf8')).files).toContain('names.mjs');
  });

  it('an index from before meta.docsName still lists every component, without the runtime item', () => {
    const old = registryItems.map((item) => Object.fromEntries(Object.entries(item).filter(([key]) => key !== 'meta')));
    const components = old.filter(isComponent);
    expect(components.length).toBe(uiItems.length - 1);
    expect(components.some((item) => item.name === 'meridian-runtime')).toBe(false);
    expect(docsName(old.find((item) => item.name === 'radio-group'))).toBe('radio-group');
    expect(findItem(old, 'Radio-Group')?.name).toBe('radio-group');
  });
});
