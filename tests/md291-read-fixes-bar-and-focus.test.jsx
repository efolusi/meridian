// MD291, the read of b801405e (F1, F2): the panel's height and moving focus.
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

describe('F1: the panel is sized from the real bottom edge of the bar', () => {
  it('uses a custom property for it in the CSS', () => {
    render(<SiteHeader brand="K" links={links} />);
    expect(css()).toContain('max-block-size:calc(100dvh - var(--ef-site-header-bottom,100%))');
  });

  it.each(['react', 'plain'])('%s: sets it from the bar on opening and again when the window is resized', (mode) => {
    let bottom = 105;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      const own = this.getAttribute?.('data-slot') === 'site-header' ? bottom : 0;
      return { top: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0, bottom: own, toJSON() {} };
    });
    const root = mount(mode, <SiteHeader brand="K" links={links} />);
    const header = root.querySelector('[data-slot="site-header"]');
    fireEvent.click(root.querySelector('.ef-site-header__menu'));
    expect(header.style.getPropertyValue('--ef-site-header-bottom')).toBe('105px');
    bottom = 65;
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(header.style.getPropertyValue('--ef-site-header-bottom')).toBe('65px');
  });
});

describe('F2: moving focus never scrolls the page', () => {
  const steps = {
    open: (root) => fireEvent.click(root.querySelector('.ef-site-header__menu')),
    escape: () => fireEvent.keyDown(document, { key: 'Escape' }),
    scrim: (root) => fireEvent.click(root.querySelector('.ef-site-header__scrim')),
    link: (root) => fireEvent.click(root.querySelector('.ef-site-header__panel-nav a')),
  };
  it.each([
    ['react', 'escape'],
    ['react', 'scrim'],
    ['react', 'link'],
    ['plain', 'escape'],
    ['plain', 'scrim'],
    ['plain', 'link'],
  ])('%s, %s: every focus() call asks for preventScroll', (mode, closer) => {
    const calls = [];
    const real = HTMLElement.prototype.focus;
    vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function focus(options) {
      calls.push(options);
      return real.call(this, options);
    });
    const root = mount(mode, <SiteHeader brand="K" links={links} />);
    act(() => steps.open(root));
    act(() => steps[closer](root));
    // one into the panel, one back to the button
    expect(calls).toHaveLength(2);
    for (const options of calls) expect(options).toEqual({ preventScroll: true });
  });
});
