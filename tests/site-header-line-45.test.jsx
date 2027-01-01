// SiteHeader warns about the ways a site can still break line 45 of the header standard: a language given as a link in
// `links` (a full-width row in the phone menu, not a boxed tool), children that the part drops, and a fold without its stylesheet.
// The geometry against a hostile site stylesheet and at 320px is checked in real Chromium by scripts/check_site_header_menu.mjs.
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';

let warn;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  warn.mockRestore();
  document.querySelectorAll('style[data-test-fold]').forEach((s) => s.remove());
});
const warned = (text) => warn.mock.calls.some(([m]) => String(m).includes(text));

describe('SiteHeader: a language in `links` warns (header standard, line 45)', () => {
  // Each case has its own label, since each message is said once per page.
  it.each([
    ['carries hreflang', { label: 'Ganti ke ID', href: '/id/docs', hreflang: 'id' }],
    ['carries hrefLang', { label: 'Pindah bahasa', href: '/id/pricing', hrefLang: 'id' }],
    ['points to a language root', { label: 'Indonesian version', href: '/id' }],
    ['points to a language root with a region', { label: 'US site', href: '/en-US/' }],
    ['is named as a language in itself', { label: 'Bahasa Indonesia', href: '/id/home' }],
  ])('when the link %s', (_, link) => {
    renderToStaticMarkup(<SiteHeader brand="X" links={[{ label: 'Docs', href: '/docs' }, link]} />);
    expect(warned(`link "${link.label}"`)).toBe(true);
    expect(warned('tools.language')).toBe(true);
  });

  // /en on an English page is the site's own home, not a switch; on an Indonesian page it is one.
  it.each([
    ['en', '/en', '/id'],
    ['id', '/id/', '/en/'],
  ])("takes the root of the page's own language (%s) for its home", (lang, home, other) => {
    renderToStaticMarkup(<SiteHeader brand="X" lang={lang} links={[{ label: `Home ${lang}`, href: home }]} />);
    expect(warn).not.toHaveBeenCalled();
    renderToStaticMarkup(<SiteHeader brand="X" lang={lang} links={[{ label: `Away from ${lang}`, href: other }]} />);
    expect(warned(`link "Away from ${lang}"`)).toBe(true);
  });

  it('stays quiet for ordinary links', () => {
    renderToStaticMarkup(
      <SiteHeader
        brand="X"
        links={[
          { label: 'Docs', href: '/en/docs' },
          { label: 'Identity', href: '/identity' },
          { label: 'Integrations', href: '/id/integrations' },
        ]}
        tools={{ language: { code: 'id', href: '/id' } }}
      />,
    );
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('SiteHeader: children are dropped with a warning', () => {
  it('warns when children are given, and draws none of them', () => {
    const html = renderToStaticMarkup(
      <SiteHeader brand="X">
        <a href="/x">A hand-made tool</a>
      </SiteHeader>,
    );
    expect(html).not.toContain('A hand-made tool');
    expect(warned('draws no children')).toBe(true);
  });

  it('stays quiet without children', () => {
    renderToStaticMarkup(<SiteHeader brand="X" />);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('SiteHeader: a fold without its stylesheet warns', () => {
  it('warns when site-header-folds/<N>.css is not linked', () => {
    render(<SiteHeader brand="X" fold={899} />);
    expect(warned('site-header-folds/899.css')).toBe(true);
  });

  it('stays quiet when the fold stylesheet is on the page', () => {
    const style = document.createElement('style');
    style.setAttribute('data-test-fold', '');
    style.textContent = '.ef-site-header[data-fold="911"] .ef-site-header__menu{display:inline-flex}';
    document.head.append(style);
    render(<SiteHeader brand="X" fold={911} />);
    expect(warned('site-header-folds/911.css')).toBe(false);
  });

  it('stays quiet on the default fold, which is in the component', () => {
    render(<SiteHeader brand="X" />);
    expect(warned('site-header-folds')).toBe(false);
  });
});
