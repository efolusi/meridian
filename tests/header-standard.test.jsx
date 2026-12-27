import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SiteHeaderTools } from '../components/marketing/SiteHeaderTools.jsx';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { ThemeToggle } from '../components/marketing/ThemeToggle.jsx';
import { moonGlyph, sunGlyph } from '../components/runtime/glyphs.jsx';
import { rulesOf } from './helpers/component-css.mjs';

// The header standard every product site follows: the tool boxes, the theme icon that is right with script off, the fold
// per site, the menu button and the phone rows.
const cssOf = (file) => {
  const src = readFileSync(file, 'utf8');
  const at = src.indexOf('const CSS = `') + 13;
  return src.slice(at, src.indexOf('`;', at));
};
const toolsCss = cssOf('components/marketing/SiteHeaderTools.jsx');
const headerCss = cssOf('components/marketing/SiteHeader.jsx');
const themeCss = cssOf('components/marketing/ThemeToggle.jsx');
const rule = (css, selector) => rulesOf(css).find((r) => r.selector === selector)?.body ?? '';

describe('header tools: boxes and tooltips', () => {
  it('draws every boxed tool with the control edge, not the faint strong border', () => {
    expect(rule(toolsCss, '.ef-header-tools .ef-header-tools__button')).toContain(
      'border:1px solid var(--border-control)',
    );
    expect(toolsCss).not.toContain('--border-strong');
    expect(rule(headerCss, '.ef-site-header__menu')).toContain('border:1px solid var(--border-control)');
  });

  it('gives the language and GitHub a tooltip that shows on hover and on keyboard focus', () => {
    const { container } = render(
      <SiteHeaderTools language={{ code: 'id', href: '/id/' }} github="https://github.com/efolusi/meridian" />,
    );
    const lang = container.querySelector('[data-slot="header-language"] .ef-header-tools__tip');
    const gh = container.querySelector('.ef-header-tools__github .ef-header-tools__tip');
    expect([lang?.textContent, lang?.getAttribute('aria-hidden')]).toEqual(['Bahasa Indonesia', 'true']);
    expect([gh?.textContent, gh?.getAttribute('aria-hidden')]).toEqual(['GitHub', 'true']);
    expect(container.querySelector('[title]')).toBeNull();
    const shown = (state) => rulesOf(toolsCss).find((r) => r.selector.endsWith(`${state}>.ef-header-tools__tip`))?.body;
    expect(shown(':focus-visible')).toContain('display:block');
    expect(shown(':hover')).toContain('display:block');
    expect(toolsCss).toContain(
      '@media (hover:hover){.ef-header-tools .ef-header-tools__button:hover>.ef-header-tools__tip',
    );
  });
});

describe('ThemeToggle: the icon of the theme a click switches to, right without script', () => {
  it('renders both faces on the server; the light face is the moon named "Switch to dark theme"', () => {
    const html = renderToStaticMarkup(<ThemeToggle />);
    const div = document.createElement('div');
    div.innerHTML = html;
    const light = div.querySelector('[data-theme-for="light"]');
    const dark = div.querySelector('[data-theme-for="dark"]');
    expect(light.textContent).toBe('Switch to dark theme');
    expect(dark.textContent).toBe('Switch to light theme');
    const pathOf = (glyph) => glyph.svg.match(/d="([^"]+)"/)[1];
    expect(light.querySelector('svg path').getAttribute('d')).toBe(pathOf(moonGlyph));
    expect(dark.querySelector('svg path').getAttribute('d')).toBe(pathOf(sunGlyph));
    const button = div.querySelector('button');
    expect(button.hasAttribute('aria-label')).toBe(false);
    expect(button.hasAttribute('title')).toBe(false);
  });

  it('speaks Indonesian on an Indonesian page', () => {
    const { container } = render(<ThemeToggle lang="id" />);
    expect(container.querySelector('[data-theme-for="light"]').textContent).toBe('Ganti ke tema gelap');
    expect(container.querySelector('[data-theme-for="dark"]').textContent).toBe('Ganti ke tema terang');
  });

  it('picks the face from data-theme in CSS, with the device theme as the no-script fallback', () => {
    expect(rule(themeCss, '.ef-theme-toggle [data-theme-for]')).toContain('display:none');
    const pick = rulesOf(themeCss).find((r) =>
      r.selector.includes(':root[data-theme="dark"] .ef-theme-toggle [data-theme-for="dark"]'),
    );
    expect(pick?.selector).toContain(':root[data-theme="light"] .ef-theme-toggle [data-theme-for="light"]');
    expect(themeCss).toMatch(
      /@media \(prefers-color-scheme:dark\)\{:root:not\(\[data-theme\]\) \.ef-theme-toggle \[data-theme-for="dark"\]/,
    );
    expect(themeCss).toMatch(
      /@media \(prefers-color-scheme:light\)\{:root:not\(\[data-theme\]\) \.ef-theme-toggle \[data-theme-for="light"\]/,
    );
  });

  it('keeps the name inside the face, so the name swaps with the icon', () => {
    const { container } = render(<ThemeToggle />);
    const name = container.querySelector('[data-theme-for="light"] .ef-theme-toggle__tip');
    expect(name?.textContent).toBe('Switch to dark theme');
    expect(name?.hasAttribute('aria-hidden')).toBe(false);
  });
});

describe('SiteHeader: the menu button and the phone rows', () => {
  const links = [
    { label: 'Product', href: '/', current: true },
    { label: 'Docs', href: 'https://github.com/efolusi/x#readme', offsite: 'GitHub' },
  ];

  it('names the closed button "Open menu" and the open one "Close menu", in English and Indonesian', () => {
    const { getByRole, unmount } = render(<SiteHeader brand="X" links={links} />);
    const b = getByRole('button', { name: 'Open menu' });
    expect(b.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(b);
    expect([b.getAttribute('aria-label'), b.getAttribute('aria-expanded')]).toEqual(['Close menu', 'true']);
    unmount();
    const { getByRole: id } = render(<SiteHeader brand="X" links={links} lang="id" />);
    fireEvent.click(id('button', { name: 'Buka menu' }));
    expect(id('button', { name: 'Tutup menu' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('names a link that leaves the site with its destination, the visible text first', () => {
    const { container } = render(<SiteHeader brand="X" links={links} />);
    const a = container.querySelector('.ef-site-header__nav a[href^="https://github.com"]');
    expect([a.textContent, a.getAttribute('aria-label')]).toEqual(['Docs', 'Docs, on GitHub']);
    const { container: id } = render(
      <SiteHeader brand="X" lang="id" links={[{ label: 'Dokumentasi', href: '/d', offsite: 'GitHub' }]} />,
    );
    expect(id.querySelector('.ef-site-header__nav a').getAttribute('aria-label')).toBe('Dokumentasi, di GitHub');
  });

  it('draws phone rows 52px high with a divider, and the current page semibold with no ground', () => {
    const block = headerCss.slice(headerCss.indexOf('@media (max-width:860px){'));
    const row = rule(block, '.ef-site-header .ef-site-header__panel .ef-site-header__link');
    expect(row).toContain('min-height:52px');
    expect(row).toContain('border-bottom:1px solid var(--border-default)');
    expect(row).toContain('font-weight:var(--weight-regular)');
    expect(row).toContain('color:var(--text-primary)');
    expect(row).toContain('background:none');
    const current = rule(block, '.ef-site-header .ef-site-header__panel .ef-site-header__link[aria-current="page"]');
    expect(current).toContain('font-weight:var(--weight-semibold)');
    expect(current).toContain('background:none');
  });
});

describe('SiteHeader: the fold per site', () => {
  it('folds at 860px by default with no extra style', () => {
    const html = renderToStaticMarkup(<SiteHeader brand="X" />);
    expect(html).toContain('data-fold="860"');
    expect(html).not.toContain('<style');
  });

  it('never folds below the 860px floor', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(renderToStaticMarkup(<SiteHeader brand="X" fold={600} />)).toContain('data-fold="860"');
    warn.mockRestore();
  });
});

describe('header tools: the one download action', () => {
  it('draws the primary action with a download icon before its label, in the bar and in the phone menu', () => {
    const { container } = render(
      <SiteHeader brand="X" tools={{ primary: { label: 'Unduh', href: '/unduh' } }} lang="id" />,
    );
    const actions = container.querySelectorAll('a[href="/unduh"]');
    expect(actions.length).toBe(2);
    for (const a of actions) {
      expect(a.textContent).toBe('Unduh');
      const icon = a.querySelector('svg');
      expect(icon).not.toBeNull();
      expect(
        icon.compareDocumentPosition(a.querySelector('.ef-btn__label') ?? a.lastChild) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });
});

describe('SiteHeader: the 900px fold lives in the static stylesheet', () => {
  it('renders no <style> element for fold 900, so a strict style-src holds', () => {
    const html = renderToStaticMarkup(<SiteHeader brand="X" fold={900} />);
    expect(html).toContain('data-fold="900"');
    expect(html).not.toContain('<style');
  });

  it('holds, for fold 900, exactly the 860px phone rules scoped to data-fold="900"', () => {
    const blockAt = (w) => {
      const at = headerCss.indexOf(`@media (max-width:${w}px){`);
      return headerCss.slice(at, headerCss.indexOf('\n}\n', at) + 2);
    };
    const rules = (text) =>
      rulesOf(text)
        .map((r) => `${r.selector.replace(/^@media[^{]*\{\s*/, '')}{${r.body}}`)
        .filter((r) => r.includes('ef-site-header'));
    const wide = rules(blockAt(900)).map((r) => r.replaceAll('.ef-site-header[data-fold="900"] ', '.ef-site-header '));
    expect(wide).toEqual(rules(blockAt(860)));
    expect(wide.length).toBeGreaterThan(10);
  });

  it('falls back to 860 with a warning for a fold it has no rules for', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(renderToStaticMarkup(<SiteHeader brand="X" fold={880} />)).toContain('data-fold="860"');
    expect(warn.mock.calls.some(([m]) => String(m).includes('fold={880}'))).toBe(true);
    warn.mockRestore();
  });
});
