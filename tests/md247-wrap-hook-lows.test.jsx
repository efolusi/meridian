// MD247: three lows of the MD221/MD224 read. (1) The browser check has a scene where only the data-wrap-buttons hook decides, so an
// Item that loses its opt-in turns it red (the label is wider than any row, so wrapping the row cannot save it). (2) A registry item
// whose component sets the hook lists button.json, where the wrap rules live. (3) The CHANGELOG names the widths the short-label
// parity check skips for Hero and AlertDialog.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const registry = (name) => JSON.parse(readFileSync(`site/registry/${name}.json`, 'utf8'));
// The v2.9.5 section, which holds the MD247 entry: the text between its "## v2.9.5" heading and the next "## v" heading.
const newest = readFileSync('CHANGELOG.md', 'utf8')
  .split(/^## v/m)
  .find((section) => section.startsWith('2.9.5 '));

describe('a scene where only the hook decides', () => {
  const script = readFileSync('scripts/check_actions_wrap.mjs', 'utf8');

  it('has a label wider than any row', () => {
    expect(script).toMatch(/const XLONG = '[^']{80,}'/);
  });

  it('runs it for the Item actions', () => {
    expect(script).toContain("const ALL_KINDS = ['long', 'mid', 'short', 'xlong'];");
    expect(script).toMatch(/\n {2}item: \{[^}]*kinds: ALL_KINDS/);
  });
});

describe('the registry items of the containers that set the hook', () => {
  it.each(['card', 'alert', 'item', 'hero', 'alertdialog', 'dialog', 'siteheader'])('%s lists button.json', (name) => {
    expect(registry(name).registryDependencies.some((url) => url.endsWith('/button.json'))).toBe(true);
  });

  // Drawer and Sheet reuse the Dialog footer, so they reach button.json through dialog.json.
  it.each(['drawer', 'sheet'])('%s lists dialog.json, which lists button.json', (name) => {
    expect(registry(name).registryDependencies.some((url) => url.endsWith('/dialog.json'))).toBe(true);
    expect(registry('dialog').registryDependencies.some((url) => url.endsWith('/button.json'))).toBe(true);
  });

  it('the generator derives it from the attribute, not from a list', () => {
    expect(readFileSync('scripts/build_registry.py', 'utf8')).toContain('"data-wrap-buttons" in jsx.read_text()');
  });
});

describe('the CHANGELOG parity sentence', () => {
  it('names the widths skipped for Hero and AlertDialog', () => {
    expect(newest).toMatch(/skip[^.]*Hero[^.]*640px[^.]*AlertDialog[^.]*520px/);
  });
});
