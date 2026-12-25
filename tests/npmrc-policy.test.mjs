import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The repository's .npmrc holds the dependency age rule and nothing else: no token, no registry auth, no other key.
// A credential here would be published with every clone, so any line beyond the two allowed ones fails the run.
const ALLOWED = new Map([
  ['min-release-age', '14'],
  ['min-release-age-exclude[]', '@efolusi/*'],
]);

const lines = readFileSync('.npmrc', 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#') && !line.startsWith(';'));

describe('.npmrc', () => {
  it('holds no credential', () => {
    for (const line of lines) expect(line).not.toMatch(/_auth|token|password/i);
  });

  it('holds only the two release-age keys, with their values', () => {
    const entries = lines.map((line) => {
      const at = line.indexOf('=');
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    });
    expect(entries.map(([key]) => key).sort()).toEqual([...ALLOWED.keys()].sort());
    for (const [key, value] of entries) expect(value).toBe(ALLOWED.get(key));
  });
});
