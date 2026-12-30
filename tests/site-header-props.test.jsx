// SiteHeader against the header standard: the current desktop link takes the link's own corner (--radius-md, 16px) through
// --ef-site-header-link-radius; the phone menu rows are square at rest and take --radius-md only on :focus-visible, so the
// ring has a 16px corner; the first link's ring shows only after a keyboard open.
// The geometry and :focus-visible in a real browser are checked by scripts/check_site_header_menu.mjs.
import { readFileSync, readdirSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { init } from '../browser/marketing.js';

const links = [
  { label: 'Product', href: '#product', current: true },
  { label: 'Pricing', href: '#pricing' },
];
const header = () => <SiteHeader brand="X" links={links} tools={{ primary: { label: 'Download', href: '#dl' } }} />;
const css = () => document.getElementById('ef-css-site-header').textContent;
const rule = (text, selector) => {
  const at = text.indexOf(`${selector}{`);
  return at < 0 ? '' : text.slice(at, text.indexOf('}', at));
};

let spy;
afterEach(() => {
  spy?.mockRestore();
  document.body.innerHTML = '';
});

describe('the corner of the nav link', () => {
  it('draws the desktop link with --ef-site-header-link-radius, by default --radius-md', () => {
    render(header());
    expect(rule(css(), '.ef-site-header__link')).toContain(
      'border-radius:var(--ef-site-header-link-radius,var(--radius-md))',
    );
    expect(css()).not.toContain('--radius-full');
  });

  it('keeps the same rule in registry/components.css', () => {
    const text = readFileSync('registry/components.css', 'utf8');
    expect(rule(text, '.ef-site-header__link')).toContain(
      'border-radius:var(--ef-site-header-link-radius,var(--radius-md))',
    );
  });

  const panelRow = (scope) => `${scope} .ef-site-header__panel .ef-site-header__link`;
  it('keeps the phone menu rows square at rest and gives the focused row --radius-md at the default fold', () => {
    render(header());
    expect(rule(css(), panelRow('.ef-site-header'))).toContain('border-radius:0;');
    expect(rule(css(), `${panelRow('.ef-site-header')}:focus-visible`)).toContain('border-radius:var(--radius-md)');
  });

  const folds = readdirSync('site-header-folds').filter((f) => f.endsWith('.css'));
  it.each(folds)('keeps the phone menu rows square at rest, --radius-md on focus, in site-header-folds/%s', (file) => {
    const n = file.replace('.css', '');
    const text = readFileSync(`site-header-folds/${file}`, 'utf8');
    const row = panelRow(`.ef-site-header[data-fold="${n}"]`);
    expect(rule(text, row)).toContain('border-radius:0;');
    expect(rule(text, `${row}:focus-visible`)).toContain('border-radius:var(--radius-md)');
  });
});

// jsdom has no :focus-visible, so what is pinned is the option the menu passes: focusVisible true for a keyboard open (a click
// with detail 0, as Enter and Space give) and false for a pointer open (detail 1).
const firstFocus = (button) => {
  spy = vi.spyOn(HTMLElement.prototype, 'focus');
  return (detail) => {
    spy.mockClear();
    act(() => {
      fireEvent.click(button(), { detail });
    });
    const call = spy.mock.calls.find((_, i) => spy.mock.contexts[i].closest?.('.ef-site-header__panel'));
    return call?.[0];
  };
};

describe('the ring on the first link after opening the menu', () => {
  it.each([
    ['a keyboard open', 0, true],
    ['a pointer open', 1, false],
  ])('React: %s focuses the first link (click detail %i, focusVisible %s)', (_, detail, visible) => {
    const { container } = render(header());
    const button = () => container.querySelector('.ef-site-header__menu');
    const open = firstFocus(button);
    expect(open(detail)).toEqual({ preventScroll: true, focusVisible: visible });
    expect(document.activeElement.textContent).toBe('Product');
  });

  it.each([
    ['a keyboard open', 0, true],
    ['a pointer open', 1, false],
  ])('browser/marketing.js: %s focuses the first link (click detail %i, focusVisible %s)', (_, detail, visible) => {
    const host = document.createElement('div');
    host.innerHTML = renderToStaticMarkup(header());
    document.body.appendChild(host);
    init(); // the document, which importing marketing.js wired already
    const open = firstFocus(() => host.querySelector('.ef-site-header__menu'));
    expect(open(detail)).toEqual({ preventScroll: true, focusVisible: visible });
    expect(document.activeElement.textContent).toBe('Product');
  });
});

describe('the header standard boxes', () => {
  it('draws the bottom edge inside the bar, so the header is the standard height with its edge', () => {
    render(header());
    const bar = rule(css(), '.ef-site-header');
    expect(bar).toContain('box-shadow:inset 0 -1px 0 var(--border-default)');
    expect(bar).not.toContain('border-bottom');
  });

  it('shows the skip link below the bar', () => {
    render(header());
    expect(document.querySelector('.ef-skip').classList.contains('ef-site-header__skip')).toBe(true);
    expect(rule(css(), '.ef-skip.ef-site-header__skip')).toContain('position:fixed');
  });

  it('opens the tooltips in the menu from their start edge', () => {
    render(header());
    expect(css()).toContain(
      '.ef-site-header .ef-site-header__panel .ef-header-tools .ef-header-tools__tip{inset-inline-start:0;translate:none}',
    );
    expect(css()).toContain(
      '.ef-site-header .ef-site-header__panel .ef-header-tools .ef-theme-toggle__tip{inset-inline-start:0;inset-inline-end:auto}',
    );
  });

  it('gives a focused first row room under the bar (8px panel padding) at every fold', () => {
    render(header());
    const files = [
      css(),
      ...readdirSync('site-header-folds').map((f) => readFileSync(`site-header-folds/${f}`, 'utf8')),
    ];
    for (const text of files) expect(text).toContain('padding:var(--space-2) var(--space-6) var(--space-6)');
  });

  it('gives the menu actions the --radius-md corner at every fold', () => {
    render(header());
    const files = [
      css(),
      ...readdirSync('site-header-folds').map((f) => readFileSync(`site-header-folds/${f}`, 'utf8')),
    ];
    for (const text of files) expect(text).toMatch(/__panel-actions \.ef-btn\{[^}]*border-radius:var\(--radius-md\)/);
  });
});
