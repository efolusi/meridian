// MD291, the read of b801405e (F5, F6): the ref and the scrollbar.
import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';

const links = [
  { label: 'Docs', href: '#docs' },
  { label: 'Pricing', href: '#pricing' },
];
const css = () => document.getElementById('ef-css-site-header').textContent;
afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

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
