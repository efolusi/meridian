import React from 'react';
import { renderToString } from 'react-dom/server';
import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Terminal } from '../components/code/Terminal.jsx';
import { rulesOf } from './helpers/component-css.mjs';

const LINES = [{ type: 'cmd', text: 'make' }, 'ok'];

// Static output is not a log: no live region, and no tab stop unless the body really scrolls.
describe('Terminal: static output', () => {
  it('server markup has no log role, no aria-live and no tab stop', () => {
    const html = renderToString(<Terminal host="build-01" lines={LINES} />);
    expect(html).not.toMatch(/role="log"/);
    expect(html).not.toMatch(/aria-live/);
    expect(html).not.toMatch(/tabindex="0"/i);
    expect(html).toMatch(/role="group"/);
    expect(html).toMatch(/aria-label="build-01"/);
  });

  it('a body that does not scroll stays out of the tab order', () => {
    const { container } = render(<Terminal lines={LINES} />);
    expect(container.querySelector('.ef-term__body').hasAttribute('tabindex')).toBe(false);
  });

  it('a static body wider than its box takes a tab stop', () => {
    const proto = Element.prototype;
    const sw = Object.getOwnPropertyDescriptor(proto, 'scrollWidth');
    const cw = Object.getOwnPropertyDescriptor(proto, 'clientWidth');
    Object.defineProperty(proto, 'scrollWidth', { configurable: true, get: () => 900 });
    Object.defineProperty(proto, 'clientWidth', { configurable: true, get: () => 300 });
    try {
      const { container } = render(<Terminal lines={LINES} />);
      const body = container.querySelector('.ef-term__body');
      expect(body.getAttribute('role')).toBe('group');
      expect(body.getAttribute('tabindex')).toBe('0');
    } finally {
      Object.defineProperty(proto, 'scrollWidth', sw);
      Object.defineProperty(proto, 'clientWidth', cw);
    }
  });

  it('a live terminal stays a polite log in the tab order', () => {
    const html = renderToString(<Terminal live host="web1" lines={LINES} />);
    expect(html).toMatch(/role="log"/);
    expect(html).toMatch(/aria-live="polite"/);
    expect(html).toMatch(/tabindex="0"/i);
  });

  it('lines keep their breaks and scroll sideways, never wrap', () => {
    const line = rulesOf(readFileSync('components/code/Terminal.jsx', 'utf8')).find(
      (r) => r.selector === '.ef-term__line',
    );
    expect(line.body).toMatch(/white-space:pre(;|$)/);
    expect(line.body).not.toMatch(/pre-wrap/);
  });
});
