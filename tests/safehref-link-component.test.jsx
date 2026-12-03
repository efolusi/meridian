// The SideNav branch refuses a dangerous address in a link list (`safeHref`); the phone-menu branch draws the same links through an optional
// `linkComponent` (a router's Link). Together: a refused address must not reach the router's Link at all. Next's Link throws when it gets no
// `href`, so the stand-in below throws the same way. The refused item stays in place, with its label, as an <a> with no `href`.
import React from 'react';
import { render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { SiteFooter } from '../components/marketing/SiteFooter.jsx';
import { renderLink } from '../components/runtime/runtime.jsx';

// A stand-in for a strict router Link: no string `href`, no element.
const StrictLink = React.forwardRef(function StrictLink({ href, children, ...rest }, ref) {
  if (typeof href !== 'string')
    throw new Error('Failed prop type: The prop `href` expects a `string` or `object` in `<Link>`');
  return (
    <a ref={ref} data-router="" href={href} {...rest}>
      {children}
    </a>
  );
});

const DANGEROUS = [
  'javascript:alert(1)',
  '  JavaScript:alert(1)',
  'jav\tascript:alert(1)',
  'data:text/html,x',
  'vbscript:msgbox(1)',
  'foo:bar',
];
const NO_SCRIPT = /javascript:|data:text|vbscript:/i;

describe('renderLink with a refused address', () => {
  it('draws a plain anchor with no href, and never calls the component, when the address was refused', () => {
    const html = renderToStaticMarkup(renderLink(StrictLink, { className: 'x', href: undefined }, 'Go'));
    expect(html).toBe('<a class="x">Go</a>');
  });

  it('still draws the component when it has an address', () => {
    expect(renderToStaticMarkup(renderLink(StrictLink, { className: 'x', href: '/a' }, 'Go'))).toBe(
      '<a data-router="" href="/a" class="x">Go</a>',
    );
  });
});

describe('SiteHeader through linkComponent', () => {
  const header = (href, brandHref) => (
    <SiteHeader
      brand="Komando"
      brandHref={brandHref}
      links={[
        { label: 'Docs', href: '/docs' },
        { label: 'Hostile', href },
      ]}
      linkComponent={StrictLink}
    />
  );

  it.each(DANGEROUS)(
    'draws the link for %j, in the bar and in the phone menu, as an anchor without an address',
    (href) => {
      const { container } = render(header(href));
      const hostile = [...container.querySelectorAll('.ef-site-header__link')].filter(
        (a) => a.textContent === 'Hostile',
      );
      expect(hostile).toHaveLength(2);
      for (const a of hostile) {
        expect(a.hasAttribute('href')).toBe(false);
        expect(a.hasAttribute('data-router')).toBe(false);
      }
      expect(container.innerHTML).not.toMatch(NO_SCRIPT);
    },
  );

  it('keeps routing the links that have an address', () => {
    const { container } = render(header('javascript:alert(1)'));
    const docs = [...container.querySelectorAll('.ef-site-header__link')].filter((a) => a.textContent === 'Docs');
    expect(docs).toHaveLength(2);
    for (const a of docs) expect([a.hasAttribute('data-router'), a.getAttribute('href')]).toEqual([true, '/docs']);
  });

  it.each(DANGEROUS)('sends the brand for %j to the home page through the component', (brandHref) => {
    const { container } = render(header('/x', brandHref));
    const brand = container.querySelector('.ef-site-header__brand');
    expect([brand.hasAttribute('data-router'), brand.getAttribute('href')]).toEqual([true, '/']);
  });

  it('keeps a phone link (tel:) in the header links, as before the merge', () => {
    const { container } = render(header('tel:+622155501000'));
    const hostile = [...container.querySelectorAll('.ef-site-header__link')].filter((a) => a.textContent === 'Hostile');
    for (const a of hostile) expect(a.getAttribute('href')).toBe('tel:+622155501000');
  });
});

describe('SiteFooter through linkComponent', () => {
  const footer = (href, brandHref) => (
    <SiteFooter
      brand="Komando"
      brandHref={brandHref}
      name="Efolusi"
      year={2026}
      columns={[
        {
          heading: 'Product',
          links: [
            { label: 'Docs', href: '/docs' },
            { label: 'Hostile', href },
          ],
        },
      ]}
      legal={[
        { label: 'Terms', href: '/terms' },
        { label: 'Bad terms', href },
      ]}
      linkComponent={StrictLink}
    />
  );

  it.each(DANGEROUS)('draws the column and legal links for %j as anchors without an address', (href) => {
    const { container } = render(footer(href));
    const hostile = [...container.querySelectorAll('.ef-site-footer__link, .ef-site-footer__legal-link')].filter((a) =>
      /Hostile|Bad terms/.test(a.textContent),
    );
    expect(hostile).toHaveLength(2);
    for (const a of hostile) {
      expect(a.hasAttribute('href')).toBe(false);
      expect(a.hasAttribute('data-router')).toBe(false);
    }
    expect(container.innerHTML).not.toMatch(NO_SCRIPT);
  });

  it('keeps routing the links that have an address', () => {
    const { container } = render(footer('javascript:alert(1)'));
    const routed = [...container.querySelectorAll('[data-router]')].map((a) => a.getAttribute('href'));
    expect(routed).toEqual(['/', '/docs', '/terms']);
  });

  it.each(DANGEROUS)('sends the brand for %j to the home page through the component', (brandHref) => {
    const { container } = render(footer('/x', brandHref));
    const brand = container.querySelector('.ef-site-footer__brand-link');
    expect([brand.hasAttribute('data-router'), brand.getAttribute('href')]).toEqual([true, '/']);
  });
});
