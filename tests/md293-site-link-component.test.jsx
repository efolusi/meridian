// MD293: SiteHeader and SiteFooter take an optional `linkComponent` (a router's Link), so a client-routed site keeps client navigation and
// no product needs its own header only for that. Without the prop the output is the plain <a> elements it always was.
import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { SiteFooter } from '../components/marketing/SiteFooter.jsx';
import { LanguageSwitch } from '../components/marketing/LanguageSwitch.jsx';
import { renderLink } from '../components/runtime/runtime.jsx';

// A stand-in for a router's Link: it takes the props of an <a>, marks itself, and renders the <a>.
const Link = React.forwardRef(function RouterLink({ href, children, ...rest }, ref) {
  return (
    <a ref={ref} data-router="" href={href} {...rest}>
      {children}
    </a>
  );
});
const links = [
  { label: 'Docs', href: '/docs', current: true },
  { label: 'Pricing', href: '/pricing' },
];
const languages = [
  { code: 'id', label: 'ID', href: '/id', name: 'Bahasa Indonesia' },
  { code: 'en', label: 'EN', href: '/en', name: 'English' },
];

describe('renderLink', () => {
  it('draws a plain anchor, or the component given, with the props and the children', () => {
    expect(renderToStaticMarkup(renderLink(undefined, { href: '/a', className: 'x' }, 'Go'))).toBe(
      '<a href="/a" class="x">Go</a>',
    );
    expect(renderToStaticMarkup(renderLink(Link, { href: '/a', className: 'x' }, 'Go'))).toBe(
      '<a data-router="" href="/a" class="x">Go</a>',
    );
  });
});

describe('SiteHeader linkComponent', () => {
  const header = (extra = {}) => (
    <SiteHeader
      brand="Komando"
      brandHref="/home"
      brandLabel="Komando home"
      links={links}
      languageSwitch={<LanguageSwitch current="en" languages={languages} />}
      actions={
        <a className="ef-btn" href="/start">
          Start
        </a>
      }
      {...extra}
    />
  );

  it('draws the brand and every link of the bar and of the phone menu through the component, with their props', () => {
    const { container } = render(header({ linkComponent: Link }));
    const routed = [...container.querySelectorAll('[data-router]')];
    // the brand, two links in the bar, two links in the phone menu
    expect(routed).toHaveLength(5);
    const brand = container.querySelector('.ef-site-header__brand');
    expect(brand.hasAttribute('data-router')).toBe(true);
    expect([brand.getAttribute('href'), brand.getAttribute('aria-label')]).toEqual(['/home', 'Komando home']);
    const docs = [...container.querySelectorAll('.ef-site-header__link')].filter((a) => a.textContent === 'Docs');
    expect(docs).toHaveLength(2);
    for (const a of docs) {
      expect(a.hasAttribute('data-router')).toBe(true);
      expect(a.getAttribute('href')).toBe('/docs');
      expect(a.getAttribute('aria-current')).toBe('page');
    }
  });

  it('leaves the skip link, the language switch and the actions as they are', () => {
    const { container } = render(header({ linkComponent: Link }));
    expect(container.querySelector('.ef-skip').hasAttribute('data-router')).toBe(false);
    expect(container.querySelector('[data-slot="language-switch"] a').hasAttribute('data-router')).toBe(false);
    expect(container.querySelector('.ef-btn').hasAttribute('data-router')).toBe(false);
  });

  it('still closes the phone menu when a link made by the component is chosen', () => {
    const { container, getByRole } = render(header({ linkComponent: Link }));
    const button = getByRole('button', { name: 'Menu' });
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    // a router's Link handles the click itself (and stops the page load); the click still reaches the panel
    const panelLink = container.querySelector('.ef-site-header__panel-nav [data-router]');
    panelLink.addEventListener('click', (e) => e.preventDefault());
    fireEvent.click(panelLink);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });

  it("draws plain anchors only, nothing marked, with no prop, with undefined and with 'a' (equal to each other)", () => {
    const html = renderToStaticMarkup(header());
    expect(html).not.toContain('data-router');
    const withDefault = renderToStaticMarkup(header({ linkComponent: undefined }));
    expect(withDefault).toBe(html);
    const plainLink = renderToStaticMarkup(header({ linkComponent: 'a' }));
    expect(plainLink).toBe(html);
  });
});

describe('SiteFooter linkComponent', () => {
  const footer = (extra = {}) => (
    <SiteFooter
      brand="Komando"
      brandHref="/home"
      name="Efolusi"
      year={2026}
      columns={[
        {
          heading: 'Product',
          links: [
            { label: 'Docs', href: '/docs' },
            { label: 'Status', href: 'https://status.example' },
          ],
        },
      ]}
      socials={[{ label: 'GitHub', href: 'https://github.com/efolusi', icon: <svg aria-hidden="true" /> }]}
      legal={[{ label: 'Terms', href: '/terms' }]}
      {...extra}
    />
  );

  it('draws the brand, the column links and the legal links through the component', () => {
    const { container } = render(footer({ linkComponent: Link }));
    const routed = [...container.querySelectorAll('[data-router]')].map((a) => a.textContent || a.className);
    expect(routed).toEqual(['Komando', 'Docs', 'Terms']);
    expect(container.querySelector('.ef-site-footer__brand-link').getAttribute('href')).toBe('/home');
  });

  it('keeps a link to another site, and the social icons, as plain anchors that open a new tab', () => {
    const { container } = render(footer({ linkComponent: Link }));
    const status = [...container.querySelectorAll('.ef-site-footer__link')].find((a) =>
      a.textContent.startsWith('Status'),
    );
    expect(status.hasAttribute('data-router')).toBe(false);
    expect([status.getAttribute('target'), status.getAttribute('rel')]).toEqual(['_blank', 'noopener noreferrer']);
    expect(container.querySelector('.ef-site-footer__social').hasAttribute('data-router')).toBe(false);
  });

  it('is the same markup as before without the prop', () => {
    const html = renderToStaticMarkup(footer());
    expect(html).not.toContain('data-router');
    expect(renderToStaticMarkup(footer({ linkComponent: undefined }))).toBe(html);
    expect(renderToStaticMarkup(footer({ linkComponent: 'a' }))).toBe(html);
  });
});
