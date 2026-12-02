import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SideNav } from '../components/navigation/SideNav.jsx';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { SiteFooter } from '../components/marketing/SiteFooter.jsx';
import { TabBar } from '../components/navigation/TabBar.jsx';
import { SidebarMenuButton, SidebarMenuSubButton, SidebarProvider } from '../components/navigation/Sidebar.jsx';

// Every address a consumer hands to a link list goes through `safeHref`: SideNav account link rows, SiteHeader links,
// SiteFooter columns, socials and legal links, TabBar items and the Sidebar buttons. React 18 renders a `javascript:`
// address raw. A refused address leaves the item in place with its label, without an `href`: an anchor with no
// address is inert; a Sidebar button without one is a button. A phone link (`tel:`) is kept where a phone link makes
// sense (account menu, header links, footer) and refused in the app navigation (TabBar, Sidebar).
const SAFE = [
  'https://efolusi.com/x',
  'http://localhost:3000/',
  'mailto:hi@example.com',
  '/path',
  './p',
  '#top',
  '?x=1',
  'page',
  'HTTPS://EFOLUSI.COM',
];
const TEL = 'tel:+622155501000';
const DANGEROUS = [
  'javascript:alert(1)',
  'JavaScript:alert(1)',
  '  javascript:alert(1)',
  '\n\tjavascript:alert(1)',
  'jav\tascript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'DATA:text/html;base64,AAAA',
  '  Data:text/html,x',
  'vbscript:msgbox(1)',
  'foo:bar',
];
const NO_SCRIPT = /javascript:|data:text|vbscript:/i;
const groups = [{ items: [{ id: 'home', label: 'Overview', icon: 'house' }] }];

beforeEach(() => {
  localStorage.clear();
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => {
  delete window.matchMedia;
});

describe('SideNav account link rows', () => {
  const rail = (href) =>
    render(
      <SideNav
        groups={groups}
        value="home"
        account={{
          name: 'Ada Obi',
          email: 'ada@example.com',
          items: [{ kind: 'link', id: 'help', label: 'Help', href }],
        }}
      />,
    );
  const open = () => {
    fireEvent.click(screen.getByRole('button', { name: /Ada Obi/ }));
    return screen.getByRole('menuitem', { name: 'Help' });
  };

  it.each([...SAFE, TEL])('keeps %s', (href) => {
    rail(href);
    expect(open().getAttribute('href')).toBe(href);
  });

  it.each(DANGEROUS)('draws the row for %j without an address', (href) => {
    const { baseElement } = rail(href);
    const row = open();
    expect(row.hasAttribute('href')).toBe(false);
    expect(baseElement.innerHTML).not.toMatch(NO_SCRIPT);
    expect(row.textContent).toContain('Help');
  });

  it('draws no address on a row that never had one', () => {
    rail(undefined);
    expect(open().hasAttribute('href')).toBe(false);
  });
});

describe('SiteHeader links', () => {
  const header = (href) => render(<SiteHeader brand="Efolusi" links={[{ label: 'Pricing', href }]} />);
  const links = (container) => [...container.querySelectorAll('.ef-site-header__link')];

  it.each([...SAFE, TEL])('keeps %s in the bar and in the mobile panel', (href) => {
    const { container } = header(href);
    expect(links(container).length).toBeGreaterThan(0);
    for (const a of links(container)) expect(a.getAttribute('href')).toBe(href);
  });

  it.each(DANGEROUS)('draws the link for %j without an address, in both places', (href) => {
    const { container } = header(href);
    expect(links(container).length).toBeGreaterThan(0);
    for (const a of links(container)) {
      expect(a.hasAttribute('href')).toBe(false);
      expect(a.textContent).toBe('Pricing');
    }
    expect(container.innerHTML).not.toMatch(NO_SCRIPT);
  });
});

describe('SiteFooter columns, socials and legal links', () => {
  const footer = (href) =>
    render(
      <SiteFooter
        brand="Efolusi"
        columns={[{ heading: 'Company', links: [{ label: 'About', href }] }]}
        socials={[{ label: 'Social', href, icon: <span>S</span> }]}
        legal={[{ label: 'Terms', href }]}
      />,
    );
  const anchors = (container) =>
    ['About', 'Social', 'Terms'].map((name) => ({ name, el: screen.getByRole('link', { name: new RegExp(name) }) }));

  it.each([...SAFE, TEL])('keeps %s in all three lists', (href) => {
    const { container } = footer(href);
    for (const { el } of anchors(container)) expect(el.getAttribute('href')).toBe(href);
  });

  it.each(DANGEROUS)('draws the links for %j without an address', (href) => {
    const { container } = footer(href);
    const a = container.querySelectorAll('.ef-site-footer__link, .ef-site-footer__social, .ef-site-footer__legal-link');
    expect(a).toHaveLength(3);
    for (const el of a) expect(el.hasAttribute('href')).toBe(false);
    expect(container.innerHTML).not.toMatch(NO_SCRIPT);
  });

  it('still opens an http link in a new tab, as before', () => {
    const { container } = footer('https://efolusi.com');
    expect(container.querySelector('.ef-site-footer__link').getAttribute('target')).toBe('_blank');
  });
});

describe('TabBar items', () => {
  const bar = (href) => render(<TabBar items={[{ id: 'a', label: 'Home', href }]} value="a" />);

  it.each(SAFE)('keeps %s', (href) => {
    bar(href);
    expect(screen.getByRole('link', { name: 'Home' }).getAttribute('href')).toBe(href);
  });

  it.each([...DANGEROUS, TEL])('draws the item for %j without an address', (href) => {
    const { container } = bar(href);
    const a = container.querySelector('.ef-tabbar__item');
    expect(a.hasAttribute('href')).toBe(false);
    expect(a.textContent).toBe('Home');
    expect(container.innerHTML).not.toMatch(NO_SCRIPT);
  });
});

describe('Sidebar buttons', () => {
  const menu = (href) =>
    render(
      <SidebarProvider>
        <SidebarMenuButton href={href}>Runs</SidebarMenuButton>
        <SidebarMenuSubButton href={href}>Logs</SidebarMenuSubButton>
      </SidebarProvider>,
    );

  it.each(SAFE)('keeps %s on a link', (href) => {
    menu(href);
    expect(screen.getByRole('link', { name: 'Runs' }).getAttribute('href')).toBe(href);
    expect(screen.getByRole('link', { name: 'Logs' }).getAttribute('href')).toBe(href);
  });

  it.each([...DANGEROUS, TEL])('draws buttons for %j, with no address', (href) => {
    const { container } = menu(href);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('button', { name: 'Runs' }).hasAttribute('href')).toBe(false);
    expect(screen.getByRole('button', { name: 'Logs' }).hasAttribute('href')).toBe(false);
    expect(container.innerHTML).not.toMatch(NO_SCRIPT);
  });

  it('is a button when no address is given, as before', () => {
    menu(undefined);
    expect(screen.getByRole('button', { name: 'Runs' })).toBeTruthy();
  });

  it('keeps a render element and drops a dangerous address from it', () => {
    const { container } = render(
      <SidebarProvider>
        <SidebarMenuButton href="javascript:alert(1)" render={<a data-x="1" />}>
          Runs
        </SidebarMenuButton>
      </SidebarProvider>,
    );
    const el = container.querySelector('[data-x="1"]');
    expect(el.hasAttribute('href')).toBe(false);
  });
});
