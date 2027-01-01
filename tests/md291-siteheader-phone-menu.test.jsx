// The phone menu of SiteHeader lies over the page. jsdom has no layout, so what is pinned here is the markup, the CSS text, the
// states and the focus; the geometry (the document does not grow, the scrim is hit under the panel, nothing scrolls behind it) is measured
// in Chromium by scripts/check_site_header_menu.mjs, and this file pins that the script and its CI step exist.
import { themeName } from './helpers/theme-name.mjs';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { init } from '../browser/marketing.js';

const links = [
  { label: 'Docs', href: '#docs', current: true },
  { label: 'Pricing', href: '#pricing' },
];
const tools = {
  language: { code: 'id', href: '#id' },
  github: '#github',
  primary: { label: 'Start free', href: '#start' },
};
const header = (extra = {}) => <SiteHeader brand="Komando" links={links} tools={tools} {...extra} />;
const css = () => document.getElementById('ef-css-site-header').textContent;
// the CSS of the phone width (the media block) and what is outside it
// The phone block of the default fold (inside) and the desktop rules (outside: the rest of the CSS).
const blockOf = (text, width) => {
  const start = text.indexOf(`@media (max-width:${width}px){`);
  if (start < 0) return [0, 0];
  let depth = 0;
  for (let i = text.indexOf('{', start); i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    if (text[i] === '}') depth -= 1;
    if (depth === 0) return [start, i + 1];
  }
  return [start, text.length];
};
const narrow = () => {
  const text = css();
  const [start, end] = blockOf(text, 859);
  return { inside: text.slice(start, end), outside: text.slice(0, start) + text.slice(end) };
};
let cleanup = () => {};
afterEach(() => {
  cleanup();
  cleanup = () => {};
  document.body.innerHTML = '';
});

describe('the panel is a labelled navigation over the page, not a dialog', () => {
  it('holds the links in a nav named Menu, then the primary action, then the header tools without the primary', () => {
    const { container } = render(header());
    const panel = container.querySelector('.ef-site-header__panel');
    expect([...panel.children].map((c) => c.className)).toEqual([
      'ef-site-header__panel-nav',
      'ef-site-header__panel-actions',
      'ef-header-tools',
    ]);
    expect(panel.querySelector('nav').getAttribute('aria-label')).toBe('Menu');
    expect(panel.querySelector('.ef-site-header__panel-actions a').textContent).toBe('Start free');
    const row = panel.querySelector('.ef-header-tools');
    expect([...row.children].map((c) => c.getAttribute('data-slot') || c.className)).toEqual([
      'header-language',
      'theme-toggle',
      'ef-header-tools__button ef-header-tools__github',
    ]);
    expect(panel.hasAttribute('role')).toBe(false);
    expect(panel.hasAttribute('aria-modal')).toBe(false);
  });

  it('puts the scrim right after the panel (the CSS reaches it by that order) and hides it from assistive technology', () => {
    const { container } = render(header());
    const panel = container.querySelector('.ef-site-header__panel');
    expect(panel.nextElementSibling.className).toBe('ef-site-header__scrim');
    expect(panel.nextElementSibling.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws the theme button in the bar and in the menu even with no tools, and no primary row without a primary', () => {
    const { container } = render(<SiteHeader brand="Komando" links={links} />);
    expect(container.querySelectorAll('[data-slot="theme-toggle"]')).toHaveLength(2);
    expect(container.querySelector('.ef-site-header__panel-actions')).toBeNull();
    expect(container.querySelector('[data-slot="header-language"]')).toBeNull();
    expect(container.querySelector('.ef-header-tools__github')).toBeNull();
  });

  it('names the menu, its button and the theme button in Indonesian', () => {
    const { container, getByRole } = render(header({ lang: 'id' }));
    expect(container.querySelector('.ef-site-header__panel nav').getAttribute('aria-label')).toBe('Menu');
    expect(themeName(container.querySelector('.ef-site-header__panel [data-slot="theme-toggle"]'))).toMatch(
      /^Ganti ke tema /,
    );
    fireEvent.click(getByRole('button', { name: 'Menu' }));
    expect(getByRole('button', { name: 'Menu' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('lets labels override the name, open and closed', () => {
    const { getByRole } = render(header({ labels: { menu: 'Navigatie' } }));
    fireEvent.click(getByRole('button', { name: 'Navigatie' }));
    expect(getByRole('button', { name: 'Navigatie' }).getAttribute('aria-expanded')).toBe('true');
  });
});

describe('the CSS: over the page on a phone, nothing changes on a desktop', () => {
  it('takes the open panel out of the flow, under the bar, over a scrim from the overlay token, inside the phone media block', () => {
    const { inside } = narrow();
    expect(inside).toMatch(/\.ef-site-header__panel\[data-open\]\{[^}]*position:absolute[^}]*inset-block-start:100%/);
    expect(inside).toMatch(/\.ef-site-header__panel\[data-open\]\{[^}]*box-shadow:var\(--shadow-md\)/);
    expect(inside).toMatch(
      /\.ef-site-header__panel\[data-open\]~\.ef-site-header__scrim\{[^}]*background:var\(--overlay-scrim\)/,
    );
    expect(inside).toMatch(/\.ef-site-header__panel\[data-open\]\{[^}]*overflow-y:auto/);
  });

  it('keeps the page behind from scrolling while the menu is open, and lets go above 859px', () => {
    const { inside, outside } = narrow();
    expect(inside).toContain('html:has(.ef-site-header__panel[data-open]){overflow:hidden;scrollbar-gutter:stable}');
    expect(outside).not.toContain('overflow:hidden');
  });

  it('keeps the desktop rules as they were: the panel and the scrim are hidden, and no new rule sits outside the phone block', () => {
    const { outside } = narrow();
    expect(outside).toContain('.ef-site-header__panel{display:none}');
    expect(outside).toContain('.ef-site-header__scrim{display:none}');
    // the X lies over the menu icon in the menu button; nothing else is taken out of the flow
    expect(
      outside.match(/[^{}]+\{[^{}]*position:absolute/g).map((r) => r.replace(/\/\*[^]*?\*\//g, '').trim()),
    ).toEqual(['.ef-site-header__menu [data-icon="x"]{position:absolute']);
    expect(outside).not.toContain('.ef-site-header__panel-actions');
    render(header());
    const { inside } = narrow();
    expect(inside).toContain(
      '.ef-site-header .ef-site-header__nav,.ef-site-header .ef-site-header__inner>.ef-header-tools{display:none}',
    );
  });

  it('lays the links out as 52px rows, the primary as a full-width large button, the tools as a row that may wrap', () => {
    const { inside } = narrow();
    expect(inside).toMatch(/\.ef-site-header__panel \.ef-site-header__link\{min-height:52px/);
    expect(inside).toMatch(
      /\.ef-site-header__panel-actions \.ef-btn\{width:100%;[^}]*min-height:var\(--control-h-lg\)/,
    );
    expect(inside).toContain('.ef-site-header__panel .ef-header-tools{flex-wrap:wrap}');
    expect(inside).toMatch(/\.ef-site-header__menu\{display:inline-flex;margin-inline-start:auto\}/);
  });

  it('fades the panel and the scrim in from the motion tokens and cross-fades the icon, both only where motion is welcome', () => {
    const text = css().replace(/\/\*[^]*?\*\//g, '');
    const welcome = text.match(/@media \(prefers-reduced-motion:no-preference\)\{((?:[^{}]*\{[^{}]*\})*)\s*\}/);
    expect(welcome[1]).toContain(
      '.ef-site-header__panel,.ef-site-header__scrim{animation:ef-site-header-in var(--dur-slow) var(--ease-enter)}',
    );
    expect(welcome[1]).toContain(
      '.ef-site-header__menu [data-icon]{transition:opacity var(--dur-fast) var(--ease-enter)}',
    );
    expect(text).toContain('@keyframes ef-site-header-in{from{opacity:0}}');
    expect(text.replace(welcome[0], '')).not.toMatch(/animation|transition:opacity/);
  });
});

// The same steps through the React component and through the same markup wired by browser/marketing.js: the states must be equal.
const state = (root) => {
  const button = root.querySelector('.ef-site-header__menu');
  const panel = root.querySelector('.ef-site-header__panel');
  const active = document.activeElement;
  return {
    expanded: button.getAttribute('aria-expanded'),
    name: button.getAttribute('aria-label'),
    open: panel.hasAttribute('data-open'),
    focus: active === button ? 'button' : panel.contains(active) ? `panel:${active.textContent}` : active?.tagName,
  };
};
const steps = {
  open: (root) => fireEvent.click(root.querySelector('.ef-site-header__menu')),
  escape: () => fireEvent.keyDown(document, { key: 'Escape' }),
  scrim: (root) => fireEvent.click(root.querySelector('.ef-site-header__scrim')),
  link: (root) => fireEvent.click(root.querySelector('.ef-site-header__panel-nav a:nth-child(2)')),
  action: (root) => fireEvent.click(root.querySelector('.ef-site-header__panel-actions a')),
  switch: (root) => fireEvent.click(root.querySelector('.ef-site-header__panel [data-slot="theme-toggle"]')),
  language: (root) => fireEvent.click(root.querySelector('.ef-site-header__panel [data-slot="header-language"]')),
  github: (root) => fireEvent.click(root.querySelector('.ef-site-header__panel .ef-header-tools__github')),
  tabOut: (root) => {
    const outside = document.createElement('button');
    document.body.append(outside);
    act(() => outside.focus());
    fireEvent.focusOut(root.querySelector('[data-slot="site-header"]'), { relatedTarget: outside });
    outside.remove();
  },
};
const run = (mode, sequence) => {
  let root;
  let rendered;
  if (mode === 'react') {
    rendered = render(header());
    root = rendered.container;
  } else {
    document.body.innerHTML = renderToStaticMarkup(header());
    cleanup = init();
    root = document.body;
  }
  const log = [state(root)];
  for (const name of sequence) {
    act(() => steps[name](root));
    log.push(state(root));
  }
  // nothing of this run stays on the document for the next one
  if (rendered) rendered.unmount();
  else cleanup();
  cleanup = () => {};
  document.body.innerHTML = '';
  return log;
};

describe('opening and closing', () => {
  const closes = ['escape', 'scrim', 'link', 'action', 'language', 'github'];
  it.each(closes)('closes with %s, gives focus back to the menu button and keeps its name', (how) => {
    const log = run('react', ['open', how]);
    expect(log[0]).toEqual({ expanded: 'false', name: 'Menu', open: false, focus: 'BODY' });
    expect(log[1].expanded).toBe('true');
    expect(log[1].name).toBe('Menu');
    expect(log[1].open).toBe(true);
    expect(log[2]).toEqual({ expanded: 'false', name: 'Menu', open: false, focus: 'button' });
  });

  it('closes with the close button (the same button) and returns focus to it', () => {
    const log = run('react', ['open', 'open']);
    expect(log[2]).toEqual({ expanded: 'false', name: 'Menu', open: false, focus: 'button' });
  });

  it('moves focus into the panel when it opens, on the first link', () => {
    expect(run('react', ['open'])[1].focus).toBe('panel:Docs');
  });

  it('keeps the menu open when the theme button is used', () => {
    const log = run('react', ['open', 'switch']);
    expect(log[2].expanded).toBe('true');
    expect(log[2].open).toBe(true);
  });

  it('closes without taking focus back when focus tabs out into the page', () => {
    const log = run('react', ['open', 'tabOut']);
    expect(log[2].expanded).toBe('false');
    expect(log[2].focus).not.toBe('button');
  });

  it('opens again after it closed', () => {
    const log = run('react', ['open', 'escape', 'open']);
    expect(log[3]).toEqual(log[1]);
  });
});

describe('browser/marketing.js gives the same states as the React component', () => {
  const sequences = [
    ['open', 'escape'],
    ['open', 'scrim'],
    ['open', 'link'],
    ['open', 'action'],
    ['open', 'language'],
    ['open', 'github'],
    ['open', 'open'],
    ['open', 'switch'],
    ['open', 'tabOut'],
    ['open', 'escape', 'open', 'scrim', 'open', 'link'],
  ];
  it.each(sequences)('after %s', (...sequence) => {
    const reactLog = run('react', sequence);
    const plainLog = run('plain', sequence);
    expect(plainLog).toEqual(reactLog);
  });

  it('leaves the name the markup has, open and closed', () => {
    document.body.innerHTML =
      '<header data-slot="site-header" lang="id"><button type="button" class="ef-site-header__menu" aria-expanded="false" aria-controls="p" aria-label="Navigasi"></button><div id="p" class="ef-site-header__panel"><a href="#a">A</a></div><div class="ef-site-header__scrim"></div></header>';
    cleanup = init();
    const button = document.querySelector('.ef-site-header__menu');
    button.click();
    expect(button.getAttribute('aria-label')).toBe('Navigasi');
    button.click();
    expect(button.getAttribute('aria-label')).toBe('Navigasi');
  });

  it('closes an open menu when the window becomes wider than the phone width, without taking focus', () => {
    // importing marketing.js wired the document already; unwire it so that init() below sees the stub
    init()();
    const listeners = {};
    let matches = true;
    window.matchMedia = (query) => ({
      get matches() {
        return query.includes('859') ? matches : false;
      },
      addEventListener: (_, f) => {
        listeners[query] = f;
      },
      removeEventListener: () => {},
    });
    document.body.innerHTML = renderToStaticMarkup(header());
    const stop = init();
    cleanup = () => {
      stop();
      delete window.matchMedia;
    };
    const button = document.querySelector('.ef-site-header__menu');
    button.click();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    matches = false;
    act(() => listeners['(max-width: 859px)']());
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.getAttribute('aria-label')).toBe('Menu');
    expect(document.getElementById(button.getAttribute('aria-controls')).hasAttribute('data-open')).toBe(false);
  });
});

describe('the browser check is in the repository and in CI', () => {
  it('has the script and the workflow step', () => {
    const script = readFileSync('scripts/check_site_header_menu.mjs', 'utf8');
    const workflow = readFileSync('.github/workflows/checks.yml', 'utf8');
    expect(workflow).toContain('scripts/check_site_header_menu.mjs');
    for (const claim of [
      'document height',
      'a tap at',
      'the page scrolled to',
      'on opening, focus is on',
      'the primary is not on top',
      'widened to 1280px',
    ]) {
      expect(script).toContain(claim);
    }
    for (const mode of ["'react', 'plain'", '[320, 360, 390]', "['light', 'dark']"]) expect(script).toContain(mode);
  });
});
