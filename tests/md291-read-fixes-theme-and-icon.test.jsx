// The read of b801405e (F4): one icon in React and in marketing.js. F3 (theme toggles passed in actions) went with the actions slot.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { init } from '../browser/marketing.js';

const links = [
  { label: 'Docs', href: '#docs' },
  { label: 'Pricing', href: '#pricing' },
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

describe('F4: one icon in React and in marketing.js', () => {
  it('draws both glyphs and lets CSS show the one that matches aria-expanded', () => {
    const { container } = render(<SiteHeader brand="K" links={links} />);
    const button = container.querySelector('.ef-site-header__menu');
    expect([...button.querySelectorAll('[data-slot="icon"]')].map((i) => i.getAttribute('data-icon'))).toEqual([
      'menu',
      'x',
    ]);
    // both stay drawn, so one can fade into the other; the opacity picks the one that shows
    expect(css()).toContain('.ef-site-header__menu [data-icon="x"]{position:absolute;inset:0;margin:auto;opacity:0}');
    expect(css()).toContain('.ef-site-header__menu[aria-expanded="true"] [data-icon="menu"]{opacity:0}');
    expect(css()).toContain('.ef-site-header__menu[aria-expanded="true"] [data-icon="x"]{opacity:1}');
  });

  it('keeps the name React was given while marketing.js opens and closes the menu', () => {
    const root = mount('plain', <SiteHeader brand="K" links={links} lang="id" labels={{ menu: 'Navigatie' }} />);
    const button = root.querySelector('.ef-site-header__menu');
    act(() => fireEvent.click(button));
    expect([button.getAttribute('aria-label'), button.getAttribute('aria-expanded')]).toEqual(['Navigatie', 'true']);
    act(() => fireEvent.click(button));
    expect([button.getAttribute('aria-label'), button.getAttribute('aria-expanded')]).toEqual(['Navigatie', 'false']);
  });
});
