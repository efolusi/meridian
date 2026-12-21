import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The parts a product landing page draws on its stage and its dark band (design-tokens v0.16.0).
const colors = readFileSync('tokens/colors.css', 'utf8');
const lightBlock = colors.match(/:root(?:,\s*\[data-theme="light"\])?\s*\{([\s\S]*?)\n\}/)[1];
const darkBlock = colors.match(/\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/)[1];

describe('tokens of the stage, the dark band and the drawings', () => {
  const SLOTS = [
    '--surface-stage',
    ...['fill', 'on-fill', 'muted', 'edge', 'action', 'on-action'].map((s) => `--tone-band-dark-${s}`),
    ...['ink', 'face-top', 'face-left', 'face-right', 'accent-top', 'accent-left', 'accent-right'].map((s) => `--illustration-${s}`),
    '--cocoa-925',
  ];

  it.each(SLOTS)('%s is defined in light', (name) => {
    expect(lightBlock).toMatch(new RegExp(`${name}:`));
  });

  it('the stage, the dark band fill and the plain faces change in dark; the accent faces do not', () => {
    for (const name of ['--surface-stage', '--tone-band-dark-fill', '--illustration-ink', '--illustration-face-top', '--illustration-face-left', '--illustration-face-right']) {
      expect(darkBlock, name).toMatch(new RegExp(`${name}:`));
    }
    for (const name of ['--illustration-accent-top', '--illustration-accent-left', '--illustration-accent-right']) {
      expect(darkBlock, name).not.toMatch(new RegExp(`${name}:`));
    }
  });

  it('the lock names v0.16.0', () => {
    expect(JSON.parse(readFileSync('tokens/design-tokens.lock.json', 'utf8')).ref).toBe('v0.16.0');
  });
});
