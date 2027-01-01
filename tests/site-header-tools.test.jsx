import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SiteHeaderTools } from '../components/marketing/SiteHeaderTools.jsx';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { codeGlyph } from '../components/runtime/glyphs.jsx';
import { rulesOf } from './helpers/component-css.mjs';
import { themeName } from './helpers/theme-name.mjs';

// The header tools of every Efolusi site: language, theme, GitHub, an account action, the primary action, in that order, from
// data, all 44px high.
const cssOf = (file) => {
  const src = readFileSync(file, 'utf8');
  return src.slice(src.indexOf('const CSS = `') + 13, src.indexOf('`;'));
};
const toolsCss = cssOf('components/marketing/SiteHeaderTools.jsx');
const headerCss = cssOf('components/marketing/SiteHeader.jsx');
const rule = (css, selector) => rulesOf(css).find((r) => r.selector === selector)?.body ?? '';
const all = {
  language: { code: 'id', href: '/id/' },
  github: 'https://github.com/efolusi/meridian',
  account: { label: 'Sign in', href: '/sign-in' },
  primary: { label: 'Download', href: '/download' },
};
const kinds = (root) =>
  [...root.children].map((c) =>
    c.getAttribute('data-slot') === 'header-language'
      ? 'language'
      : c.getAttribute('data-slot') === 'theme-toggle'
        ? 'theme'
        : c.classList.contains('ef-header-tools__github')
          ? 'github'
          : c.classList.contains('ef-header-tools__account')
            ? 'account'
            : c.classList.contains('ef-header-tools__primary')
              ? 'primary'
              : c.className,
  );

// The download icon's arrow, as its SVG path starts (move to 12,15, line up to 3).
const DOWNLOAD_ARROW_PATH = ['M', '12 15V3'].join('');

describe('SiteHeaderTools: order and data', () => {
  it('draws language, theme, GitHub, account, primary in that order', () => {
    const { container } = render(<SiteHeaderTools {...all} />);
    expect(kinds(container.firstChild)).toEqual(['language', 'theme', 'github', 'account', 'primary']);
  });

  it('always draws the theme button; the other four only when given', () => {
    const { container } = render(<SiteHeaderTools />);
    expect(kinds(container.firstChild)).toEqual(['theme']);
    const { container: noRepo } = render(<SiteHeaderTools language={all.language} primary={all.primary} />);
    expect(kinds(noRepo.firstChild)).toEqual(['language', 'theme', 'primary']);
  });

  it('renders on the server to the same order, with no browser API', () => {
    const html = renderToStaticMarkup(<SiteHeaderTools {...all} lang="id" />);
    const at = (s) => html.indexOf(s);
    expect(at('data-slot="header-language"')).toBeGreaterThan(-1);
    expect(at('data-slot="header-language"')).toBeLessThan(at('data-slot="theme-toggle"'));
    expect(at('data-slot="theme-toggle"')).toBeLessThan(at('ef-header-tools__github'));
    expect(at('ef-header-tools__github')).toBeLessThan(at('ef-header-tools__account'));
    expect(at('ef-header-tools__account')).toBeLessThan(at('ef-header-tools__primary'));
  });
});

describe('SiteHeaderTools: the language button', () => {
  it('is a link with a globe and the code it switches to, the full name as tooltip and the name starting with the code', () => {
    const { container } = render(<SiteHeaderTools language={{ code: 'id', href: '/id/' }} />);
    const a = container.querySelector('[data-slot="header-language"]');
    expect(a.tagName).toBe('A');
    expect(a.getAttribute('href')).toBe('/id/');
    expect([a.getAttribute('lang'), a.getAttribute('hreflang')]).toEqual(['id', 'id']);
    expect(a.querySelector('.ef-header-tools__tip').textContent).toBe('Bahasa Indonesia');
    expect(a.getAttribute('aria-label')).toBe('ID, Bahasa Indonesia');
    expect(a.querySelector('.ef-header-tools__code').textContent).toBe('ID');
    expect(a.querySelector('[data-slot="icon"]').getAttribute('aria-hidden')).toBe('true');
  });

  it('names English in English, and takes a given name for any other code', () => {
    const { container } = render(<SiteHeaderTools language={{ code: 'en', href: '/en/' }} />);
    const a = container.querySelector('[data-slot="header-language"]');
    const tip = (el) => el.querySelector('.ef-header-tools__tip').textContent;
    expect([a.querySelector('.ef-header-tools__code').textContent, tip(a), a.getAttribute('aria-label')]).toEqual([
      'EN',
      'English',
      'EN, English',
    ]);
    const { container: jv } = render(<SiteHeaderTools language={{ code: 'jv', href: '/jv/', name: 'Basa Jawa' }} />);
    expect(tip(jv.querySelector('[data-slot="header-language"]'))).toBe('Basa Jawa');
  });

  it('keeps the visible code in the name once text in parentheses is dropped, as axe does (WCAG 2.5.3)', () => {
    for (const code of ['id', 'en', 'jv']) {
      const { container } = render(<SiteHeaderTools language={{ code, href: `/${code}/` }} />);
      const a = container.querySelector('[data-slot="header-language"]');
      const visible = a.querySelector('.ef-header-tools__code').textContent;
      const stripped = a
        .getAttribute('aria-label')
        .replace(/\([^)]*\)/g, '')
        .toLowerCase();
      expect(stripped.startsWith(visible.toLowerCase())).toBe(true);
    }
  });

  it('drops an address with an unsafe scheme', () => {
    const { container } = render(
      <SiteHeaderTools language={{ code: 'id', href: 'javascript:alert(1)' }} github="data:text/html,x" />,
    );
    expect(container.querySelector('[data-slot="header-language"]').hasAttribute('href')).toBe(false);
    expect(container.querySelector('.ef-header-tools__github').hasAttribute('href')).toBe(false);
  });
});

describe('SiteHeaderTools: the theme, GitHub and primary buttons', () => {
  it('gives the theme button the action as its name and its tooltip, in English and Indonesian', () => {
    const { container } = render(<SiteHeaderTools />);
    const t = container.querySelector('[data-slot="theme-toggle"]');
    expect(themeName(t)).toMatch(/^Switch to (dark|light) theme$/);
    expect(t.querySelector('.ef-theme-toggle__tip')).not.toBeNull();
    const { container: id } = render(<SiteHeaderTools lang="id" />);
    expect(themeName(id.querySelector('[data-slot="theme-toggle"]'))).toMatch(/^Ganti ke tema (gelap|terang)$/);
  });

  it('draws GitHub as an icon-only link that opens a new tab and says so, with the tooltip GitHub', () => {
    const { container } = render(<SiteHeaderTools github={all.github} />);
    const g = container.querySelector('.ef-header-tools__github');
    expect([
      g.tagName,
      g.getAttribute('href'),
      g.getAttribute('aria-label'),
      g.querySelector('.ef-header-tools__tip').textContent,
    ]).toEqual(['A', all.github, 'GitHub (opens in a new tab)', 'GitHub']);
    expect([g.getAttribute('target'), g.getAttribute('rel')]).toEqual(['_blank', 'noopener']);
    expect(g.textContent).toBe('GitHub'); // the tooltip only: no visible label
  });

  it('hides a header tooltip on Escape without moving focus, and shows it again on the next hover or focus (WCAG 1.4.13)', () => {
    const { container } = render(<SiteHeaderTools {...all} />);
    for (const button of container.querySelectorAll('.ef-header-tools__button')) {
      // Keyboard focus: Escape dismisses, focus stays, the next focus shows it again.
      act(() => button.focus());
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(button.hasAttribute('data-tip-dismissed')).toBe(true);
      expect(document.activeElement).toBe(button);
      act(() => button.blur());
      expect(button.hasAttribute('data-tip-dismissed')).toBe(false);
      // Hover: Escape dismisses, leaving the button lets the next hover show it.
      fireEvent.pointerEnter(button);
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(button.hasAttribute('data-tip-dismissed')).toBe(true);
      fireEvent.pointerLeave(button);
      expect(button.hasAttribute('data-tip-dismissed')).toBe(false);
    }
    // The CSS hides a dismissed tip on hover and on focus alike.
    expect(toolsCss).toContain('[data-tip-dismissed]>.ef-header-tools__tip{display:none');
    expect(toolsCss).toContain('[data-tip-dismissed] .ef-theme-toggle__tip');
  });

  it('draws the download icon on the primary action by default, another icon from primary.icon, none for null', () => {
    const icons = (primary) => {
      const { container } = render(<SiteHeaderTools primary={primary} />);
      const p = container.querySelector('.ef-header-tools__primary');
      return { p, spans: [...p.querySelectorAll('[data-slot="icon"]')] };
    };
    const byDefault = icons(all.primary);
    expect(byDefault.spans).toHaveLength(1);
    expect(byDefault.spans[0].innerHTML).toContain(DOWNLOAD_ARROW_PATH); // the download arrow
    const glyph = icons({ ...all.primary, icon: codeGlyph });
    expect(glyph.spans).toHaveLength(1);
    expect(glyph.spans[0].innerHTML).not.toContain(DOWNLOAD_ARROW_PATH);
    expect(glyph.spans[0].innerHTML).toContain(codeGlyph.svg.match(/ d="([^"]+)"/)[1]); // the code glyph's own path
    const named = icons({ ...all.primary, icon: 'code' });
    expect(named.spans).toHaveLength(1);
    expect(named.spans[0].innerHTML).not.toContain(DOWNLOAD_ARROW_PATH);
    const none = icons({ ...all.primary, icon: null });
    expect(none.spans).toHaveLength(0);
    for (const { p } of [byDefault, glyph, named, none]) {
      expect(p.textContent).toBe('Download'); // the accessible name stays the label: the icon is hidden
      expect(p.querySelector('[data-slot="icon"]:not([aria-hidden="true"])')).toBeNull();
    }
  });

  it('draws the primary action as a large Button link, through a router link when one is given', () => {
    const { container } = render(<SiteHeaderTools primary={all.primary} />);
    const p = container.querySelector('.ef-header-tools__primary');
    expect([p.tagName, p.getAttribute('href'), p.textContent]).toEqual(['A', '/download', 'Download']);
    expect(p.className).toContain('ef-btn--lg');
    const Link = React.forwardRef((props, ref) => <a ref={ref} data-router="" {...props} />);
    const { container: routed } = render(<SiteHeaderTools primary={all.primary} linkComponent={Link} />);
    expect(routed.querySelector('.ef-header-tools__primary').hasAttribute('data-router')).toBe(true);
  });
});

describe('SiteHeaderTools: one size, boxed', () => {
  const box = rule(toolsCss, '.ef-header-tools .ef-header-tools__button');
  it('boxes every tool button and makes it 44px high at any pointer and density', () => {
    expect(box).toMatch(/height:var\(--tap-min\)/);
    expect(box).toMatch(/min-width:var\(--tap-min\)/);
    expect(box).toMatch(/border:1px solid var\(--border-control\)/);
    expect(box).toMatch(/border-radius:var\(--radius-md\)/);
  });

  it('makes the theme and GitHub buttons 44px square, beating the ThemeToggle pill', () => {
    expect(
      rule(toolsCss, '.ef-header-tools .ef-header-tools__button:is(.ef-theme-toggle,.ef-header-tools__github)'),
    ).toBe('width:var(--tap-min);padding:0');
    const { container } = render(<SiteHeaderTools github={all.github} />);
    expect(container.querySelector('[data-slot="theme-toggle"]').classList.contains('ef-header-tools__button')).toBe(
      true,
    );
  });

  it('holds the primary action to 44px at least, and shows a focus ring on every tool', () => {
    expect(rule(toolsCss, '.ef-header-tools :is(.ef-header-tools__account,.ef-header-tools__primary)')).toMatch(
      /min-height:var\(--tap-min\)/,
    );
    expect(rule(toolsCss, '.ef-header-tools .ef-header-tools__button:focus-visible')).toMatch(
      /box-shadow:var\(--focus-ring\)/,
    );
  });
});

describe('SiteHeader draws the tools from data', () => {
  it('puts the tools after the links, on the right of the bar', () => {
    const { container } = render(
      <SiteHeader brand="Meridian" links={[{ label: 'Docs', href: '/docs' }]} tools={all} />,
    );
    const inner = container.querySelector('.ef-site-header__inner');
    expect([...inner.children].map((c) => c.className.split(' ')[0])).toEqual([
      'ef-site-header__brand',
      'ef-site-header__nav',
      'ef-header-tools',
      'ef-site-header__menu',
    ]);
    expect(kinds(inner.querySelector('.ef-header-tools'))).toEqual([
      'language',
      'theme',
      'github',
      'account',
      'primary',
    ]);
    expect(rule(headerCss, '.ef-site-header__inner>.ef-header-tools')).toContain('margin-inline-start:auto');
  });

  it('gives the theme button its Indonesian labels from lang', () => {
    const { container } = render(<SiteHeader brand="Efolusi" lang="id" tools={all} />);
    for (const t of container.querySelectorAll('[data-slot="theme-toggle"]'))
      expect(themeName(t)).toMatch(/^Ganti ke tema /);
  });

  it('boxes the menu button at the tools size', () => {
    const menu = rule(headerCss, '.ef-site-header__menu');
    expect(menu).toMatch(/width:var\(--tap-min\);height:var\(--tap-min\)/);
    expect(menu).toMatch(/border:1px solid var\(--border-control\)/);
    expect(menu).toMatch(/border-radius:var\(--radius-md\)/);
  });

  it('takes no free markup for the tools: the old slots are gone', () => {
    const src = readFileSync('components/marketing/SiteHeader.jsx', 'utf8');
    expect(src).not.toMatch(/languageSwitch|themeToggle|actions:|takeSettings/);
  });
});

describe('SiteHeaderTools: the account action', () => {
  it('is a large secondary Button link just before the primary, which stays primary', () => {
    const { container } = render(<SiteHeaderTools account={all.account} primary={all.primary} />);
    const a = container.querySelector('.ef-header-tools__account');
    expect([a.tagName, a.getAttribute('href'), a.textContent]).toEqual(['A', '/sign-in', 'Sign in']);
    expect(a.className).toContain('ef-btn--secondary');
    expect(a.className).toContain('ef-btn--lg');
    expect(a.nextElementSibling.className).toContain('ef-btn--primary');
    expect(rule(toolsCss, '.ef-header-tools :is(.ef-header-tools__account,.ef-header-tools__primary)')).toMatch(
      /min-height:var\(--tap-min\)/,
    );
  });

  it('may come without GitHub and without a primary, and is absent when not given', () => {
    const { container } = render(<SiteHeaderTools language={all.language} account={all.account} />);
    expect(kinds(container.firstChild)).toEqual(['language', 'theme', 'account']);
    const { container: none } = render(<SiteHeaderTools github={all.github} primary={all.primary} />);
    expect(none.querySelector('.ef-header-tools__account')).toBeNull();
  });

  it('carries the words it is given in English and Indonesian, beside the theme labels of lang', () => {
    const { container: en } = render(<SiteHeaderTools lang="en" account={{ label: 'Sign in', href: '/en/sign-in' }} />);
    expect(en.querySelector('.ef-header-tools__account').textContent).toBe('Sign in');
    expect(themeName(en.querySelector('[data-slot="theme-toggle"]'))).toMatch(/^Switch to /);
    const { container: id } = render(<SiteHeaderTools lang="id" account={{ label: 'Masuk', href: '/id/masuk' }} />);
    expect(id.querySelector('.ef-header-tools__account').textContent).toBe('Masuk');
    expect(themeName(id.querySelector('[data-slot="theme-toggle"]'))).toMatch(/^Ganti ke tema /);
  });

  it('goes through a router link when one is given, and drops an unsafe address', () => {
    const Link = React.forwardRef((props, ref) => <a ref={ref} data-router="" {...props} />);
    const { container } = render(<SiteHeaderTools account={all.account} linkComponent={Link} />);
    expect(container.querySelector('.ef-header-tools__account').hasAttribute('data-router')).toBe(true);
    const { container: bad } = render(<SiteHeaderTools account={{ label: 'Sign in', href: 'javascript:alert(1)' }} />);
    expect(bad.querySelector('.ef-header-tools__account').hasAttribute('href')).toBe(false);
  });

  it('sits under the primary in the phone menu, both full width', () => {
    const { container } = render(
      <SiteHeader
        brand="Efolusi"
        lang="id"
        tools={{
          account: { label: 'Masuk', href: '/masuk' },
          primary: { label: 'Hubungi kami', href: '/kontak' },
        }}
      />,
    );
    const buttons = [...container.querySelectorAll('.ef-site-header__panel-actions .ef-btn')];
    expect(buttons.map((b) => b.textContent)).toEqual(['Hubungi kami', 'Masuk']);
    expect(buttons.map((b) => b.className.includes('ef-btn--secondary'))).toEqual([false, true]);
    expect(headerCss).toContain(
      '.ef-site-header__panel-actions{display:flex;flex-direction:column;gap:var(--space-3)}',
    );
  });
});

describe('the theme button on a first visit', () => {
  const media = (dark) => {
    const state = { dark };
    const listeners = new Set();
    window.matchMedia = () => ({
      get matches() {
        return state.dark;
      },
      addEventListener: (_, f) => listeners.add(f),
      removeEventListener: (_, f) => listeners.delete(f),
    });
    return (v) => {
      state.dark = v;
      listeners.forEach((f) => f());
    };
  };
  afterEach(() => {
    delete window.matchMedia;
    localStorage.clear();
    document.cookie = 'efolusi_theme=; Path=/; Max-Age=0';
    document.documentElement.removeAttribute('data-theme');
  });

  it('follows the device setting live and stores nothing until the visitor presses it', () => {
    localStorage.clear();
    const setDark = media(true);
    const { container } = render(<SiteHeaderTools />);
    const toggle = container.querySelector('[data-slot="theme-toggle"]');
    expect(toggle.getAttribute('data-theme-shown')).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    act(() => setDark(false));
    expect(toggle.getAttribute('data-theme-shown')).toBe('light');
    expect(localStorage.getItem('efolusi-theme')).toBeNull();
    act(() => fireEvent.click(toggle));
    expect(localStorage.getItem('efolusi-theme')).toBe('dark');
    act(() => setDark(false));
    expect(toggle.getAttribute('data-theme-shown')).toBe('dark');
  });
});
