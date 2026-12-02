import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { safeHref } from '../components/runtime/runtime.jsx';
import { SideNav } from '../components/navigation/SideNav.jsx';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { SiteFooter } from '../components/marketing/SiteFooter.jsx';

// `brandHref` of SideNav, SiteHeader and SiteFooter goes through one helper. It accepts https, http, mailto and a
// relative path, and refuses every other scheme: React 18 renders a `javascript:` address raw. Without a dangerous
// value nothing changes. SideNav then draws no link (as without the prop); SiteHeader and SiteFooter draw the
// link to '/' they draw without the prop.
const SAFE = [
  'https://efolusi.com',
  'http://localhost:3000/',
  'mailto:hi@example.com',
  '/',
  '/id/home',
  './home',
  '../up',
  '#top',
  '?tab=1',
  'home',
  '//cdn.example.com/x',
  'HTTPS://EFOLUSI.COM',
  'Mailto:hi@example.com',
];
const DANGEROUS = [
  'javascript:alert(1)',
  'JavaScript:alert(1)',
  'JAVASCRIPT:alert(1)',
  '  javascript:alert(1)',
  '\n\tjavascript:alert(1)',
  'jav\tascript:alert(1)',
  'java\nscript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'DATA:text/html;base64,AAAA',
  '  Data:text/html,x',
  'vbscript:msgbox(1)',
  'file:///etc/passwd',
  'foo:bar',
];
const groups = [{ items: [{ id: 'home', label: 'Overview', icon: 'house' }] }];

beforeEach(() => {
  localStorage.clear();
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => {
  delete window.matchMedia;
});

describe('safeHref', () => {
  it.each(SAFE)('keeps %s', (value) => {
    expect(safeHref(value)).toBe(value);
  });

  it('trims the spaces around a safe address and returns the trimmed value', () => {
    expect(safeHref('  https://efolusi.com ')).toBe('https://efolusi.com');
    expect(safeHref('\n/home\t')).toBe('/home');
  });

  it.each(DANGEROUS)('refuses %j', (value) => {
    expect(safeHref(value)).toBeUndefined();
  });

  it.each([undefined, null, '', '   ', 42, {}, ['/']])('refuses %j (not an address)', (value) => {
    expect(safeHref(value)).toBeUndefined();
  });
});

describe('SideNav brandHref', () => {
  it.each(SAFE)('draws the link for %s', (value) => {
    render(<SideNav groups={groups} value="home" brand="Efolusi" brandHref={value} />);
    expect(screen.getByRole('link', { name: /Efolusi/ }).getAttribute('href')).toBe(value.trim());
  });

  it.each(DANGEROUS)('draws no link for %j and shows the brand as without the prop', (value) => {
    const { container } = render(<SideNav groups={groups} value="home" brand="Efolusi" brandHref={value} />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('.ef-sidenav__home')).toBeNull();
    expect(container.innerHTML).not.toMatch(/javascript:|data:text/i);
    const kids = [...container.querySelector('.ef-sidenav__brand').children].map((el) => el.className);
    expect(kids.slice(0, 2)).toEqual(['ef-sidenav__mark', 'ef-sidenav__name']);
  });
});

describe('SiteHeader brandHref', () => {
  it.each(SAFE)('links the brand to %s', (value) => {
    const { container } = render(<SiteHeader brand="Efolusi" brandHref={value} />);
    expect(container.querySelector('.ef-site-header__brand').getAttribute('href')).toBe(value.trim());
  });

  it('links the brand to / when no address is given, as before', () => {
    const { container } = render(<SiteHeader brand="Efolusi" />);
    expect(container.querySelector('.ef-site-header__brand').getAttribute('href')).toBe('/');
  });

  it.each(DANGEROUS)('falls back to the link it draws without the prop for %j', (value) => {
    const { container } = render(<SiteHeader brand="Efolusi" brandHref={value} />);
    expect(container.querySelector('.ef-site-header__brand').getAttribute('href')).toBe('/');
    expect(container.innerHTML).not.toMatch(/javascript:|data:text/i);
  });
});

describe('SiteFooter brandHref', () => {
  it.each(SAFE)('links the brand to %s', (value) => {
    const { container } = render(<SiteFooter brand="Efolusi" brandHref={value} />);
    expect(container.querySelector('.ef-site-footer__brand-link').getAttribute('href')).toBe(value.trim());
  });

  it('links the brand to / when no address is given, as before', () => {
    const { container } = render(<SiteFooter brand="Efolusi" />);
    expect(container.querySelector('.ef-site-footer__brand-link').getAttribute('href')).toBe('/');
  });

  it.each(DANGEROUS)('falls back to the link it draws without the prop for %j', (value) => {
    const { container } = render(<SiteFooter brand="Efolusi" brandHref={value} />);
    expect(container.querySelector('.ef-site-footer__brand-link').getAttribute('href')).toBe('/');
    expect(container.innerHTML).not.toMatch(/javascript:|data:text/i);
  });
});
