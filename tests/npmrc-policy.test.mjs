import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The repository's .npmrc holds the dependency age rule and nothing else: no token, no registry auth, no other key.
// A credential here would be published with every clone, so any line beyond the two allowed ones fails the run.
const ALLOWED = new Map([
  ['min-release-age', '14'],
  ['min-release-age-exclude[]', '@efolusi/*'],
]);

const raw = readFileSync('.npmrc', 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter(Boolean);
// Comments count too: a commented-out credential is still published with every clone.
const lines = raw.filter((line) => !line.startsWith('#') && !line.startsWith(';'));

describe('.npmrc', () => {
  it('holds no credential, also not in a comment', () => {
    // Report the line number only: the public CI log must not print a credential.
    const bad = raw.map((line, i) => (/_auth|token|password/i.test(line) ? i + 1 : 0)).filter(Boolean);
    expect(bad, `entries that look like a credential (count among non-empty lines): ${bad.join(', ')}`).toEqual([]);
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
