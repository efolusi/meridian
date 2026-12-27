import React from 'react';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Terminal } from '../components/code/Terminal.jsx';
import { rulesOf } from './helpers/component-css.mjs';

// The quiet Terminal is a command line on the page itself, such as the install line under a hero: no window head,
// the sunken page ground and the page inks, so it follows the theme. The display size is the larger body of a
// terminal that is the picture of a section.
const src = readFileSync('components/code/Terminal.jsx', 'utf8');
const css = src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
const rules = rulesOf(css);
const quiet = rules.filter((r) => r.selector.includes('.ef-term--quiet'));
const LINES = [
  { type: 'cmd', text: 'tool version' },
  { text: 'tool 1.0.0' },
  { type: 'success', text: 'ok' },
  { type: 'danger', text: 'failed' },
  { type: 'info', text: 'a note', time: '10:00:00' },
];
const body = (selector) =>
  quiet
    .filter((r) =>
      r.selector
        .split(',')
        .map((s) => s.trim())
        .includes(selector),
    )
    .map((r) => r.body)
    .join(';');
const inkOf = (selector, property = 'color') =>
  body(selector).match(new RegExp(`(?:^|;)${property}:var\\((--[\\w-]+)\\)`))?.[1];

describe('Terminal variant="quiet"', () => {
  it('draws no window head, also with a host, and the host still names the log', () => {
    const { container } = render(<Terminal variant="quiet" host="web1" lines={LINES} />);
    expect(container.querySelector('.ef-term__head')).toBeNull();
    expect(container.querySelector('.ef-term').classList.contains('ef-term--quiet')).toBe(true);
    const body = container.querySelector('.ef-term__body');
    expect(body.getAttribute('role')).toBe('group');
    expect(body.getAttribute('aria-label')).toBe('web1');
  });

  it('leaves the default terminal as it was: head with a host, no variant class', () => {
    const { container } = render(<Terminal host="web1" lines={LINES} />);
    expect(container.querySelector('.ef-term__head')).not.toBeNull();
    expect(container.querySelector('.ef-term').className).toBe('ef-term');
    const unknown = render(<Terminal variant="loud" lines={LINES} />).container.querySelector('.ef-term');
    expect(unknown.className).toBe('ef-term');
  });

  it('paints the sunken page ground with the default edge and the secondary ink', () => {
    expect(inkOf('.ef-term--quiet', 'background')).toBe('--surface-sunken');
    expect(inkOf('.ef-term--quiet', 'border-color')).toBe('--border-default');
    expect(inkOf('.ef-term--quiet', 'color')).toBe('--text-secondary');
  });

  it('gives each line type, the prompt sign, the timestamp, the caret and the focus outline a page ink', () => {
    expect({
      cmd: inkOf('.ef-term--quiet .ef-term__line--cmd'),
      prompt: inkOf('.ef-term--quiet .ef-term__line--cmd::before'),
      out: inkOf('.ef-term--quiet .ef-term__line'),
      success: inkOf('.ef-term--quiet .ef-term__line--success'),
      danger: inkOf('.ef-term--quiet .ef-term__line--danger'),
      info: inkOf('.ef-term--quiet .ef-term__line--info'),
      time: inkOf('.ef-term--quiet .ef-term__time'),
      caret: inkOf('.ef-term--quiet .ef-term__caret', 'background'),
    }).toEqual({
      cmd: '--text-primary',
      prompt: '--text-muted',
      out: '--text-secondary',
      success: '--status-success-text',
      danger: '--status-danger-text',
      info: '--text-muted',
      time: '--text-muted',
      caret: '--text-primary',
    });
    expect(body('.ef-term--quiet .ef-term__body:focus-visible')).toContain('outline:2px solid var(--focus-ring-color)');
  });

  it('reads no code ink, no code surface and no ramp stop', () => {
    const all = quiet.map((r) => r.body).join(';');
    expect(all).not.toMatch(/--code-|--surface-code|--text-code|--(cream|caramel|sand|brand|cocoa|copper)-\d/);
  });

  it('the contrast gate measures every quiet ink on --surface-sunken in light, dark and both increased tables', () => {
    const report = spawnSync('python3', ['scripts/check_contrast.py'], { encoding: 'utf8' }).stdout;
    const inks = new Set(
      quiet.flatMap((r) => [...r.body.matchAll(/(?:^|;)(?:color|background):var\((--[\w-]+)\)/g)].map((m) => m[1])),
    );
    inks.delete('--surface-sunken');
    expect(inks.size).toBeGreaterThanOrEqual(5);
    for (const ink of inks) {
      for (const theme of ['light', 'dark', 'increased', 'increased-dark']) {
        expect(report, `${theme} ${ink}`).toMatch(
          new RegExp(`ok\\s+${theme}\\s+${ink}\\s+on --surface-sunken\\s+[\\d.]+:1\\s+\\(min 4\\.5, Terminal quiet`),
        );
      }
    }
    for (const theme of ['light', 'dark', 'increased', 'increased-dark']) {
      expect(report, `${theme} focus`).toMatch(
        new RegExp(
          `ok\\s+${theme}\\s+--focus-ring-color\\s+on --surface-sunken\\s+[\\d.]+:1\\s+\\(min 3\\.0, Terminal quiet`,
        ),
      );
    }
  });
});

describe('Terminal size="display"', () => {
  it('marks the root; the default size draws as before', () => {
    const { container } = render(<Terminal size="display" lines={LINES} />);
    expect(container.querySelector('.ef-term').classList.contains('ef-term--display')).toBe(true);
    expect(render(<Terminal size="huge" lines={LINES} />).container.querySelector('.ef-term').className).toBe(
      'ef-term',
    );
  });

  it('takes its text size and padding from the scale, a step larger from 768 px', () => {
    const display = rules.filter((r) => r.selector.includes('.ef-term--display'));
    expect(display.length).toBeGreaterThan(0);
    for (const r of display) expect(r.body, r.selector).not.toMatch(/font-size:\d|padding:[^;]*\d+px/);
    expect(css).toMatch(
      /@media \(min-width:768px\)\{\.ef-term--display \.ef-term__body\{[^}]*font-size:var\(--text-md\)/,
    );
    expect(css).toMatch(/\.ef-term--display \.ef-term__body\{[^}]*padding:var\(--space-6\)/);
  });

  it('sizes the caret in em, so it follows the text size', () => {
    const caret = rules.find((r) => r.selector === '.ef-term__caret').body;
    expect(caret).toMatch(/width:[\d.]+em/);
    expect(caret).toMatch(/height:[\d.]+em/);
  });

  it('combines with quiet', () => {
    const { container } = render(<Terminal variant="quiet" size="display" lines={LINES} />);
    expect(container.querySelector('.ef-term').className).toBe('ef-term ef-term--quiet ef-term--display');
  });
});
