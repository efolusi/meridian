// MD291, the read of b801405e (F5, F6): the ref and the scrollbar.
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

describe('F5: a callback ref is called once, not on every render', () => {
  it('passes the node once while the menu opens and closes', () => {
    const calls = [];
    const { container } = render(<SiteHeader brand="K" links={links} ref={(node) => calls.push(node)} />);
    const button = container.querySelector('.ef-site-header__menu');
    fireEvent.click(button);
    fireEvent.click(button);
    expect(calls).toHaveLength(1);
    expect(calls[0].getAttribute('data-slot')).toBe('site-header');
  });

  it('still lets a consumer onBlur run', () => {
    const onBlur = vi.fn();
    const { container } = render(<SiteHeader brand="K" links={links} onBlur={onBlur} />);
    fireEvent.blur(container.querySelector('.ef-site-header__brand'));
    expect(onBlur).toHaveBeenCalled();
  });
});

describe('F6: the lock keeps the room of the scrollbar', () => {
  it('reserves the gutter in the same rule', () => {
    render(<SiteHeader brand="K" links={links} />);
    expect(css()).toContain('html:has(.ef-site-header__panel[data-open]){overflow:hidden;scrollbar-gutter:stable}');
  });
});
