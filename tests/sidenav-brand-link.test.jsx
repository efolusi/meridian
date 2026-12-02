import { readFileSync } from 'node:fs';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SideNav } from '../components/navigation/SideNav.jsx';

// The brand of the rail head goes home when `brandHref` is given (owner, 2026-12-02: "kenapa logo efolusi ga bisa di click?").
// Without the prop nothing changes: no link, and the head is drawn as before. With it the logo, the mark and the name are
// one real link whose name starts with the visible brand; the badge and the collapse button stay outside it.
const sideCss = /const CSS = `([\s\S]*?)`;/
  .exec(readFileSync('components/navigation/SideNav.jsx', 'utf8'))[1]
  .replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (selector) =>
  [...sideCss.matchAll(/(?:^|\n|\}|,)([^{}@]*?)\{([^}]*)\}/g)]
    .filter(([, sel]) =>
      sel
        .split(',')
        .map((s) => s.trim())
        .includes(selector),
    )
    .map(([, , body]) => body)
    .join(';');
const groups = [
  {
    items: [
      { id: 'home', label: 'Overview', icon: 'house' },
      { id: 'runs', label: 'Runs', icon: 'bot' },
    ],
  },
];
const rail = (props = {}) => render(<SideNav groups={groups} value="home" brand="Efolusi" {...props} />);
const head = (container) => container.querySelector('.ef-sidenav__brand');

beforeEach(() => {
  localStorage.clear();
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(() => {
  delete window.matchMedia;
});

describe('without brandHref', () => {
  it('draws no link in the head: the logo, the mark and the name are direct children of the head', () => {
    const { container } = rail({ logoSrc: '/logo.svg', brandBadge: 'Beta' });
    expect(within(head(container)).queryByRole('link')).toBeNull();
    expect(container.querySelector('.ef-sidenav__home')).toBeNull();
    const kids = [...head(container).children].map((el) => el.className);
    expect(kids.slice(0, 3)).toEqual(['ef-sidenav__logo', 'ef-sidenav__mark', 'ef-sidenav__name']);
  });

  it('does not add the brand words to the rail', () => {
    const { container } = rail();
    expect(container.textContent).not.toContain('home page');
  });
});

describe('with brandHref', () => {
  it('draws one real link to that address, in the same tab', () => {
    const { container } = rail({ brandHref: 'https://efolusi.com' });
    const links = within(head(container)).getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('https://efolusi.com');
    expect(links[0].hasAttribute('target')).toBe(false);
    expect(links[0].hasAttribute('rel')).toBe(false);
    // The row layout and the focus ring live on this class; without it the head loses both.
    expect(links[0].classList.contains('ef-sidenav__home')).toBe(true);
  });

  it('names the link with the visible brand first, then the words after a comma', () => {
    rail({ brandHref: '/' });
    const link = screen.getByRole('link', { name: 'Efolusi, to the home page' });
    expect(link.querySelector('.ef-sidenav__name').textContent).toBe('Efolusi');
    expect(link.getAttribute('aria-label')).toBe('Efolusi, to the home page');
    expect(link.getAttribute('aria-label').startsWith(link.querySelector('.ef-sidenav__name').textContent)).toBe(true);
  });

  it('says the words in Indonesian with lang="id", and takes them from labels.home', () => {
    const first = rail({ brandHref: '/', lang: 'id' });
    expect(screen.getByRole('link', { name: 'Efolusi, ke beranda' })).toBeTruthy();
    first.unmount();
    rail({ brandHref: '/', labels: { home: 'to the company site' } });
    expect(screen.getByRole('link', { name: 'Efolusi, to the company site' })).toBeTruthy();
  });

  it('wraps the logo, the mark and the name; the logo stays decorative so the name is not read twice', () => {
    const { container } = rail({ brandHref: '/', logoSrc: '/logo.svg' });
    const link = screen.getByRole('link');
    expect(link.querySelector('img').getAttribute('alt')).toBe('');
    expect(link.querySelector('.ef-sidenav__mark').getAttribute('aria-hidden')).toBe('true');
    expect(link.contains(container.querySelector('.ef-sidenav__logo'))).toBe(true);
  });

  it('keeps the badge and the collapse button outside the link, in the head', () => {
    const { container } = rail({ brandHref: '/', brandBadge: 'Beta' });
    const link = screen.getByRole('link');
    const toggle = screen.getByRole('button', { name: 'Collapse sidebar' });
    expect(link.contains(toggle)).toBe(false);
    expect(link.contains(container.querySelector('.ef-sidenav__badge'))).toBe(false);
    expect(head(container).contains(link)).toBe(true);
  });

  it('keeps its name while the rail is collapsed, when the visible name is cut to a pixel', () => {
    rail({ brandHref: '/', collapsed: true });
    expect(screen.getByRole('link', { name: 'Efolusi, to the home page' })).toBeTruthy();
  });

  it('is the first stop of the keyboard, before the collapse button', async () => {
    const user = userEvent.setup();
    rail({ brandHref: '/' });
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link'));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Collapse sidebar' }));
  });
});

describe('the tooltip of the collapsed link', () => {
  it('shows the name of the link on hover and on focus, like the rows of the rail', () => {
    rail({ brandHref: '/', collapsed: true, onCollapsedChange() {} });
    const link = screen.getByRole('link');
    fireEvent.mouseEnter(link);
    expect(screen.getByRole('tooltip').textContent).toBe('Efolusi, to the home page');
    fireEvent.mouseLeave(link);
    expect(screen.queryByRole('tooltip')).toBeNull();
    fireEvent.focus(link);
    expect(link.getAttribute('aria-describedby')).toBe(screen.getByRole('tooltip').id);
    fireEvent.blur(link);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('shows none while expanded', () => {
    rail({ brandHref: '/' });
    const link = screen.getByRole('link');
    fireEvent.mouseEnter(link);
    fireEvent.focus(link);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('leaves the link as it was at rest: class, address, name and no description', () => {
    rail({ brandHref: '/home' });
    const link = screen.getByRole('link');
    expect(link.className).toBe('ef-sidenav__home');
    expect(link.getAttribute('href')).toBe('/home');
    expect(link.getAttribute('aria-label')).toBe('Efolusi, to the home page');
    expect(link.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('the stylesheet that reaches the page', () => {
  it('carries the rules of the link, injected when the rail renders', () => {
    rail({ brandHref: '/' });
    const css = document.getElementById('ef-css-sidenav').textContent;
    expect(css).toContain('.ef-sidenav__home:focus-visible{outline:none;box-shadow:var(--focus-ring)}');
    expect(css).toContain('.ef-sidenav[data-collapsed] .ef-sidenav__home{flex-direction:column');
  });
});

describe('the look of the link', () => {
  it('shows the focus ring of the other controls and takes no outline of its own', () => {
    const ring = rule('.ef-sidenav__home:focus-visible');
    expect(ring).toContain('outline:none');
    expect(ring).toContain('box-shadow:var(--focus-ring)');
  });

  it('repeats the head row and sets no size, padding or margin, so the brand stays where it was', () => {
    const base = rule('.ef-sidenav__home');
    expect(base).toContain('display:flex');
    expect(base).toContain('align-items:center');
    expect(base).toContain('gap:var(--space-2)');
    expect(base).toContain('color:inherit');
    expect(base).toContain('text-decoration:none');
    expect(base).not.toMatch(/(^|;)(width|height|min-|max-|padding|margin)/);
    const collapsed = rule('.ef-sidenav[data-collapsed] .ef-sidenav__home');
    expect(collapsed).toContain('flex-direction:column');
    expect(collapsed).toContain('gap:var(--space-2)');
  });
});
