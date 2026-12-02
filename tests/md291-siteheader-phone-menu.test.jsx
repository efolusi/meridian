// MD291: the phone menu of SiteHeader lies over the page. jsdom has no layout, so what is pinned here is the markup, the CSS text, the
// states and the focus; the geometry (the document does not grow, the scrim is hit under the panel, nothing scrolls behind it) is measured
// in Chromium by scripts/check_site_header_menu.mjs, and this file pins that the script and its CI step exist.
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { LanguageSwitch } from '../components/marketing/LanguageSwitch.jsx';
import { init } from '../browser/marketing.js';

const links = [
  { label: 'Docs', href: '#docs', current: true },
  { label: 'Pricing', href: '#pricing' },
];
const languages = [
  { code: 'id', label: 'ID', href: '#id', name: 'Bahasa Indonesia' },
  { code: 'en', label: 'EN', href: '#en', name: 'English' },
];
const header = (extra = {}) => (
  <SiteHeader
    brand="Komando"
    links={links}
    languageSwitch={<LanguageSwitch current="en" languages={languages} />}
    themeToggle={
      <button type="button" data-slot="theme-toggle">
        Dark
      </button>
    }
    actions={
      <>
        <button type="button" className="ef-btn">
          Sign in
        </button>
        <a className="ef-btn" href="#start">
          Start free
        </a>
      </>
    }
    {...extra}
  />
);
const css = () => document.getElementById('ef-css-site-header').textContent;
// the CSS of the phone width (the media block) and what is outside it
const narrow = () => {
  const text = css();
  const start = text.indexOf('@media (max-width:860px){');
  let depth = 0;
  let end = start;
  for (let i = text.indexOf('{', start); i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    if (text[i] === '}') depth -= 1;
    if (depth === 0) {
      end = i + 1;
      break;
    }
  }
  return { inside: text.slice(start, end), outside: text.slice(0, start) + text.slice(end) };
};
let cleanup = () => {};
afterEach(() => {
  cleanup();
  cleanup = () => {};
  document.body.innerHTML = '';
});

describe('the panel is a labelled navigation over the page, not a dialog', () => {
  it('holds the links in a nav named Menu, then the actions, then a labelled settings group', () => {
    const { container } = render(header());
    const panel = container.querySelector('.ef-site-header__panel');
    expect([...panel.children].map((c) => c.className)).toEqual([
      'ef-site-header__panel-nav',
      'ef-site-header__panel-actions',
      'ef-site-header__panel-settings',
    ]);
    expect(panel.querySelector('nav').getAttribute('aria-label')).toBe('Menu');
    const group = panel.querySelector('[role="group"]');
    expect(group.getAttribute('aria-label')).toBe('Settings');
    expect([...group.querySelectorAll('.ef-site-header__setting-label')].map((l) => l.textContent)).toEqual([
      'Language',
      'Theme',
    ]);
    expect(group.querySelector('[data-slot="language-switch"]')).toBeTruthy();
    expect(group.querySelector('[data-slot="theme-toggle"]')).toBeTruthy();
    expect(panel.hasAttribute('role')).toBe(false);
    expect(panel.hasAttribute('aria-modal')).toBe(false);
  });

  it('puts the scrim right after the panel (the CSS reaches it by that order) and hides it from assistive technology', () => {
    const { container } = render(header());
    const panel = container.querySelector('.ef-site-header__panel');
    expect(panel.nextElementSibling.className).toBe('ef-site-header__scrim');
    expect(panel.nextElementSibling.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows the theme slot in the bar and in the settings group, and draws no settings group when there is nothing for it', () => {
    const { container, rerender } = render(header());
    expect(container.querySelector('.ef-site-header__actions [data-slot="theme-toggle"]')).toBeTruthy();
    rerender(<SiteHeader brand="Komando" links={links} />);
    expect(container.querySelector('.ef-site-header__panel-settings')).toBeNull();
    expect(container.querySelector('.ef-site-header__panel-actions')).toBeNull();
  });

  it('names the settings group and the close button in Indonesian', () => {
    const { container, getByRole } = render(header({ lang: 'id' }));
    expect(container.querySelector('[role="group"]').getAttribute('aria-label')).toBe('Pengaturan');
    expect([...container.querySelectorAll('.ef-site-header__setting-label')].map((l) => l.textContent)).toEqual([
      'Bahasa',
      'Tema',
    ]);
    fireEvent.click(getByRole('button', { name: 'Menu' }));
    expect(getByRole('button', { name: 'Tutup menu' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('lets labels override the new names', () => {
    const { container, getByRole } = render(
      header({ labels: { close: 'Sluit', settings: 'Instellingen', language: 'Taal', theme: 'Thema' } }),
    );
    fireEvent.click(getByRole('button', { name: 'Menu' }));
    expect(getByRole('button', { name: 'Sluit' })).toBeTruthy();
    expect(container.querySelector('[role="group"]').getAttribute('aria-label')).toBe('Instellingen');
    expect([...container.querySelectorAll('.ef-site-header__setting-label')].map((l) => l.textContent)).toEqual([
      'Taal',
      'Thema',
    ]);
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

  it('keeps the page behind from scrolling while the menu is open, and lets go above 860px', () => {
    const { inside, outside } = narrow();
    expect(inside).toContain('html:has(.ef-site-header__panel[data-open]){overflow:hidden;scrollbar-gutter:stable}');
    expect(outside).not.toContain('overflow:hidden');
  });

  it('keeps the desktop rules as they were: the panel and the scrim are hidden, and no new rule sits outside the phone block', () => {
    const { outside } = narrow();
    expect(outside).toContain('.ef-site-header__panel{display:none}');
    expect(outside).toContain('.ef-site-header__scrim{display:none}');
    expect(outside).not.toMatch(/position:absolute/);
    expect(outside).not.toContain('.ef-site-header__setting');
    expect(outside).not.toContain('.ef-site-header__panel-actions');
    render(header());
    const { inside } = narrow();
    expect(inside).toContain('.ef-site-header__nav,.ef-site-header__actions{display:none}');
  });

  it('lays the links out as 44px rows, the actions as full-width large buttons with the primary on top, the settings as 56px rows', () => {
    const { inside } = narrow();
    expect(inside).toMatch(/\.ef-site-header__panel \.ef-site-header__link\{min-height:var\(--tap-min\)/);
    expect(inside).toMatch(/\.ef-site-header__panel-actions\{[^}]*flex-direction:column-reverse/);
    expect(inside).toMatch(
      /\.ef-site-header__panel-actions \.ef-btn:not\(\.ef-btn--link\)\{width:100%;[^}]*min-height:var\(--control-h-lg\)/,
    );
    expect(inside).toMatch(/\.ef-site-header__setting\{[^}]*min-height:calc\(var\(--tap-min\) \+ var\(--space-3\)\)/);
  });

  it('opens and closes at once: the panel and the scrim have no animation, so reduced motion has nothing to stop', () => {
    expect(css()).not.toMatch(/animation|@keyframes/);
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
  switch: (root) => fireEvent.click(root.querySelector('.ef-site-header__panel-settings button')),
  language: (root) => fireEvent.click(root.querySelector('.ef-site-header__panel-settings a[hreflang]')),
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
  const closes = ['escape', 'scrim', 'link', 'action', 'language'];
  it.each(closes)('closes with %s, gives focus back to the menu button and puts the menu name back', (how) => {
    const log = run('react', ['open', how]);
    expect(log[0]).toEqual({ expanded: 'false', name: 'Menu', open: false, focus: 'BODY' });
    expect(log[1].expanded).toBe('true');
    expect(log[1].name).toBe('Close menu');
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

  it('keeps the menu open when a switch of the settings group is used', () => {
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

  it('puts back the name the markup had, and leaves a button with no name without one', () => {
    document.body.innerHTML =
      '<header data-slot="site-header" lang="id"><button type="button" class="ef-site-header__menu" aria-expanded="false" aria-controls="p" aria-label="Navigasi"></button><div id="p" class="ef-site-header__panel"><a href="#a">A</a></div><div class="ef-site-header__scrim"></div></header>';
    cleanup = init();
    const button = document.querySelector('.ef-site-header__menu');
    button.click();
    expect(button.getAttribute('aria-label')).toBe('Tutup menu');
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
        return query.includes('860') ? matches : false;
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
    act(() => listeners['(max-width: 860px)']());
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
    for (const mode of ["'react', 'plain'", '[360, 390]', "['light', 'dark']"]) expect(script).toContain(mode);
  });
});
