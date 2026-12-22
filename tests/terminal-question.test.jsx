import React from 'react';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { Terminal } from '../components/code/Terminal.jsx';
import { rulesOf } from './helpers/component-css.mjs';

// A question line is a prompt that waits for an answer, such as `Continue? [y/N]`. It takes no `$` sign, it stands out
// from the output, and on a live terminal the caret waits on the same line, after the question.
const src = readFileSync('components/code/Terminal.jsx', 'utf8');
const css = src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
const ruleOf = (selector) =>
  rulesOf(css)
    .filter((r) =>
      r.selector
        .split(',')
        .map((s) => s.trim())
        .includes(selector),
    )
    .map((r) => r.body)
    .join(';');
const QUESTION = 'web1 is protected. Continue? [y/N]';

describe('Terminal line type "question"', () => {
  it('renders the question as its own line type, with no $ sign', () => {
    const { container } = render(
      <Terminal
        lines={[
          { type: 'cmd', text: 'tool restart web1' },
          { type: 'question', text: QUESTION },
        ]}
      />,
    );
    const line = container.querySelector('.ef-term__line--question');
    expect(line.textContent).toBe(QUESTION);
    expect(ruleOf('.ef-term__line--question::before')).toBe('');
    expect(css).not.toMatch(/\.ef-term__line--question::before/);
  });

  it('on a live terminal the caret waits on the question line, after its text', () => {
    const { container } = render(<Terminal live lines={[{ type: 'question', text: QUESTION }]} />);
    const line = container.querySelector('.ef-term__line--question');
    const caret = container.querySelector('.ef-term__caret');
    expect(caret.parentElement).toBe(line);
    expect(line.lastElementChild).toBe(caret);
    expect(caret.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('.ef-term__caret')).toHaveLength(1);
    expect(ruleOf('.ef-term__line--question .ef-term__caret')).toMatch(/margin-inline-start:/);
  });

  it('a question that is not the last line keeps no caret; the caret follows the last line as before', () => {
    const { container } = render(<Terminal live lines={[{ type: 'question', text: QUESTION }, { text: 'y' }]} />);
    expect(container.querySelector('.ef-term__line--question .ef-term__caret')).toBeNull();
    expect(container.querySelector('.ef-term__body > .ef-term__caret')).not.toBeNull();
  });

  it('without live there is no caret at all', () => {
    const { container } = render(<Terminal lines={[{ type: 'question', text: QUESTION }]} />);
    expect(container.querySelector('.ef-term__caret')).toBeNull();
  });

  it('stands out from the output: the brightest code ink, semibold; the primary page ink when quiet', () => {
    expect(ruleOf('.ef-term__line--question')).toMatch(/color:var\(--code-ink-bright\)/);
    expect(ruleOf('.ef-term__line--question')).toMatch(/font-weight:var\(--weight-semibold\)/);
    expect(ruleOf('.ef-term--quiet .ef-term__line--question')).toMatch(/color:var\(--text-primary\)/);
  });

  it('the contrast gate measures the question ink on the code surface, in light and dark', () => {
    const report = spawnSync('python3', ['scripts/check_contrast.py'], { encoding: 'utf8' }).stdout;
    for (const theme of ['light', 'dark']) {
      expect(report).toMatch(
        new RegExp(
          `ok\\s+${theme}\\s+--code-ink-bright\\s+on --surface-code\\s+[\\d.]+:1\\s+\\(min 4\\.5, [^)]*Terminal question lines`,
        ),
      );
    }
    for (const theme of ['light', 'dark', 'increased', 'increased-dark']) {
      expect(report).toMatch(
        new RegExp(
          `ok\\s+${theme}\\s+--text-primary\\s+on --surface-sunken\\s+[\\d.]+:1\\s+\\(min 4\\.5, Terminal quiet [^)]*question lines`,
        ),
      );
    }
  });
});
