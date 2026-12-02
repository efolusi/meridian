// MD291, the read of b801405e (F3, F4): theme toggles passed the old way, and one icon.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { ThemeToggle } from '../components/marketing/ThemeToggle.jsx';
import { LanguageSwitch } from '../components/marketing/LanguageSwitch.jsx';
import { init } from '../browser/marketing.js';

const links = [
  { label: 'Docs', href: '#docs' },
  { label: 'Pricing', href: '#pricing' },
];
const languages = [
  { code: 'id', label: 'ID', href: '#id', name: 'Bahasa Indonesia' },
  { code: 'en', label: 'EN', href: '#en', name: 'English' },
];
const css = () => document.getElementById('ef-css-site-header').textContent;
let cleanup = () => {};
afterEach(() => {
  cleanup();
  cleanup = () => {};
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});
// the same header through React and through its server markup wired by marketing.js
const mount = (mode, element) => {
  if (mode === 'react') return render(element).container;
  document.body.innerHTML = renderToStaticMarkup(element);
  init()();
  const stop = init();
  cleanup = stop;
  return document.body;
};

describe('F3: a ThemeToggle passed the old way, in actions', () => {
  const actions = (
    <>
      <ThemeToggle />
      <button type="button" className="ef-btn">
        Sign in
      </button>
    </>
  );
  it('is drawn in the settings group as themeToggle would be, and the bar shows it once', () => {
    const { container } = render(<SiteHeader brand="K" links={links} actions={actions} />);
    const panel = container.querySelector('.ef-site-header__panel');
    expect(panel.querySelector('.ef-site-header__panel-settings [data-slot="theme-toggle"]')).toBeTruthy();
    expect(panel.querySelector('.ef-site-header__panel-actions [data-slot="theme-toggle"]')).toBeNull();
    expect(panel.querySelector('.ef-site-header__panel-actions .ef-btn').textContent).toBe('Sign in');
    expect(container.querySelectorAll('.ef-site-header__actions [data-slot="theme-toggle"]')).toHaveLength(1);
    expect([...container.querySelectorAll('.ef-site-header__setting-label')].map((l) => l.textContent)).toEqual([
      'Theme',
    ]);
  });

  it('is also found in a LanguageSwitch passed in actions', () => {
    const { container } = render(
      <SiteHeader
        brand="K"
        links={links}
        actions={
          <>
            <LanguageSwitch current="en" languages={languages} />
            <a className="ef-btn" href="#go">
              Go
            </a>
          </>
        }
      />,
    );
    expect(container.querySelector('.ef-site-header__panel-settings [data-slot="language-switch"]')).toBeTruthy();
    expect(container.querySelector('.ef-site-header__panel-actions [data-slot="language-switch"]')).toBeNull();
  });

  it('leaves actions alone when nothing in them is a ThemeToggle, and when the themeToggle slot is given', () => {
    const own = (
      <button type="button" data-slot="theme-toggle" id="mine">
        Dark
      </button>
    );
    const { container } = render(<SiteHeader brand="K" links={links} themeToggle={own} actions={actions} />);
    const panel = container.querySelector('.ef-site-header__panel');
    expect(panel.querySelector('.ef-site-header__panel-settings #mine')).toBeTruthy();
    // the slot wins; the ThemeToggle in actions stays where the consumer put it
    expect(panel.querySelector('.ef-site-header__panel-actions [data-slot="theme-toggle"]')).toBeTruthy();
  });

  it.each(['react', 'plain'])(
    '%s: using any theme toggle in the panel, in the settings group or among the actions, keeps the menu open',
    (mode) => {
      const root = mount(
        mode,
        <SiteHeader
          brand="K"
          links={links}
          actions={
            <>
              <button type="button" data-slot="theme-toggle" id="own">
                Dark
              </button>
              <button type="button" className="ef-btn">
                Sign in
              </button>
            </>
          }
        />,
      );
      const button = root.querySelector('.ef-site-header__menu');
      act(() => fireEvent.click(button));
      act(() => fireEvent.click(root.querySelector('.ef-site-header__panel-actions #own')));
      expect(button.getAttribute('aria-expanded')).toBe('true');
      act(() => fireEvent.click(root.querySelector('.ef-site-header__panel-actions .ef-btn')));
      expect(button.getAttribute('aria-expanded')).toBe('false');
    },
  );
});

describe('F4: one icon in React and in marketing.js', () => {
  it('draws both glyphs and lets CSS show the one that matches aria-expanded', () => {
    const { container } = render(<SiteHeader brand="K" links={links} />);
    const button = container.querySelector('.ef-site-header__menu');
    expect([...button.querySelectorAll('[data-slot="icon"]')].map((i) => i.getAttribute('data-icon'))).toEqual([
      'menu',
      'x',
    ]);
    expect(css()).toContain('.ef-site-header__menu [data-icon="x"]{display:none}');
    expect(css()).toContain('.ef-site-header__menu[aria-expanded="true"] [data-icon="menu"]{display:none}');
    expect(css()).toContain('.ef-site-header__menu[aria-expanded="true"] [data-icon="x"]{display:inline-flex}');
  });

  it('gives marketing.js the close label React was given (labels.close), whatever the page language', () => {
    const root = mount('plain', <SiteHeader brand="K" links={links} lang="id" labels={{ close: 'Sluit' }} />);
    const button = root.querySelector('.ef-site-header__menu');
    expect(button.getAttribute('data-label-close')).toBe('Sluit');
    act(() => fireEvent.click(button));
    expect(button.getAttribute('aria-label')).toBe('Sluit');
    act(() => fireEvent.click(button));
    expect(button.getAttribute('aria-label')).toBe('Menu');
  });
});
