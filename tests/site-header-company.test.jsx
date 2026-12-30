// The company site's shape on SiteHeader: five links with the current mark, a brand of a mark and a word linking to the
// language's home, the tools language, theme and Sign in with no GitHub (left out by not passing `github`, never drawn and
// hidden), and the phone menu order every site shares.
import React from 'react';
import { render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';

const LINKS = {
  en: ['Products', 'About', 'Security', 'Careers', 'Token'],
  id: ['Produk', 'Tentang', 'Keamanan', 'Karier', 'Token'],
};
const company = (lang) => (
  <SiteHeader
    lang={lang}
    brand={
      <>
        <svg data-mark="" width="32" height="32" aria-hidden="true" />
        Efolusi
      </>
    }
    brandHref={`/${lang}`}
    brandLabel={lang === 'en' ? 'Efolusi home' : 'Beranda Efolusi'}
    links={LINKS[lang].map((label, i) => ({ label, href: `/${lang}/${i}`, current: i === 0 }))}
    tools={{
      language: { code: lang === 'en' ? 'id' : 'en', href: lang === 'en' ? '/id' : '/en' },
      account: { label: lang === 'en' ? 'Sign in' : 'Masuk', href: '/signin' },
      primary: { label: lang === 'en' ? 'Contact us' : 'Hubungi kami', href: `/${lang}/contact` },
    }}
  />
);

describe.each(['en', 'id'])('the company shape (%s)', (lang) => {
  it('draws the five links in order, the first marked current, in the bar and in the menu', () => {
    const { container } = render(company(lang));
    for (const nav of ['.ef-site-header__nav', '.ef-site-header__panel-nav']) {
      const links = [...container.querySelectorAll(`${nav} a`)];
      expect(links.map((a) => a.textContent)).toEqual(LINKS[lang]);
      expect(links.map((a) => a.getAttribute('aria-current'))).toEqual(['page', null, null, null, null]);
    }
  });

  it('links the brand, mark and word, to the language home with its name', () => {
    const { container } = render(company(lang));
    const brand = container.querySelector('.ef-site-header__brand');
    expect(brand.getAttribute('href')).toBe(`/${lang}`);
    expect(brand.getAttribute('aria-label')).toBe(lang === 'en' ? 'Efolusi home' : 'Beranda Efolusi');
    expect(brand.querySelector('[data-mark]')).not.toBeNull();
    expect(brand.textContent).toBe('Efolusi');
  });

  it('leaves GitHub out of the markup when no github is passed, in the bar and in the menu', () => {
    const html = renderToStaticMarkup(company(lang));
    expect(html).not.toContain('ef-header-tools__github');
    expect(html).not.toContain('GitHub');
  });

  it('keeps the menu order every site shares: links, the primary then Sign in, then language and theme in one row', () => {
    const { container } = render(company(lang));
    const panel = container.querySelector('.ef-site-header__panel');
    expect([...panel.children].map((c) => c.className)).toEqual([
      'ef-site-header__panel-nav',
      'ef-site-header__panel-actions',
      'ef-header-tools',
    ]);
    expect([...panel.querySelectorAll('.ef-site-header__panel-actions a')].map((a) => a.textContent)).toEqual([
      lang === 'en' ? 'Contact us' : 'Hubungi kami',
      lang === 'en' ? 'Sign in' : 'Masuk',
    ]);
    const row = panel.querySelector('.ef-header-tools');
    expect([...row.children].map((c) => c.dataset.slot)).toEqual(['header-language', 'theme-toggle']);
  });
});

describe('the company actions', () => {
  it('draws the mail icon on the primary and the log-in icon on Sign in, both with the --radius-md corner', () => {
    const { container } = render(
      <SiteHeader
        brand="Efolusi"
        tools={{
          account: { label: 'Sign in', href: '/signin', icon: 'log-in' },
          primary: { label: 'Contact us', href: '/contact', icon: 'mail' },
        }}
      />,
    );
    const bar = container.querySelector('.ef-site-header__inner .ef-header-tools');
    // A named icon loads its glyph later; what is pinned is one hidden icon box per action, and no download arrow on either.
    for (const [sel, label] of [
      ['.ef-header-tools__primary', 'Contact us'],
      ['.ef-header-tools__account', 'Sign in'],
    ]) {
      const action = bar.querySelector(sel);
      expect(action.textContent).toBe(label);
      const icons = [...action.querySelectorAll('[data-slot="icon"]')];
      expect(icons).toHaveLength(1);
      expect(icons[0].getAttribute('aria-hidden')).toBe('true');
      expect(icons[0].innerHTML).not.toContain(['M', '12 15V3'].join('')); // the download arrow, split so it reads as no row ID
    }
    const tools = document.getElementById('ef-css-header-tools').textContent;
    expect(tools).toMatch(
      /:is\(\.ef-header-tools__account,\.ef-header-tools__primary\)\{[^}]*border-radius:var\(--radius-md\)/,
    );
  });

  it('draws no icon on the account action when none is named', () => {
    const { container } = render(<SiteHeader brand="X" tools={{ account: { label: 'Sign in', href: '/s' } }} />);
    expect(container.querySelector('.ef-site-header__inner .ef-header-tools__account [data-slot="icon"]')).toBeNull();
  });
});
