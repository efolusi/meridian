// A link that leaves the site opens a new tab and says so; a link inside the site stays in the tab. One function decides it for every
// part that draws a site link (renderLink in components/runtime/runtime.jsx), and scripts/check_outside_links.mjs finds the links a page
// writes by itself. The page's own host here is jsdom's, localhost:3000.
import React from 'react';
import { readFileSync, readdirSync } from 'node:fs';
import { cleanup, render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Link } from '../components/display/Link.jsx';
import { Button } from '../components/forms/Button.jsx';
import { FeatureCard } from '../components/marketing/FeatureCard.jsx';
import { IntegrationGrid } from '../components/marketing/IntegrationGrid.jsx';
import { LegalDocument } from '../components/marketing/LegalDocument.jsx';
import { SiteFooter } from '../components/marketing/SiteFooter.jsx';
import { SiteHeader } from '../components/marketing/SiteHeader.jsx';
import { leavesSite } from '../components/runtime/runtime.jsx';
import { checkOutsideLinks, judgeLinks, pagesOf, readLinks } from '../scripts/check_outside_links.mjs';

const HOST = 'localhost:3000';
const OUT = 'https://github.com/efolusi/meridian';
const OUTSIDE = [OUT, 'HTTPS://GITHUB.COM/x', 'http://localhost:4000/', '//cdn.example.com/x', 'https://efolusi.com'];
const INSIDE = [
  `http://${HOST}/docs`,
  `//${HOST}/docs`,
  '/id/docs',
  './docs',
  '?lang=id',
  '#top',
  'docs',
  'mailto:hello@site.example',
  'tel:+622155501000',
  'https://my.efolusi.com/sign-in',
];
const judge = () => judgeLinks(readLinks(), { hosts: [HOST] });

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('lang');
});

describe('what leaves the site', () => {
  it.each(OUTSIDE)('%s does', (href) => expect(leavesSite(href, HOST)).toBe(true));
  it.each(INSIDE)('%s does not', (href) => expect(leavesSite(href, HOST)).toBe(false));
  it('an address that is no address does not', () => expect(leavesSite('https://', HOST)).toBe(false));

  it('the site check draws the same line', () => {
    const { container } = render([...OUTSIDE, ...INSIDE].map((href) => <a key={href} href={href}>{`x`}</a>));
    const failing = [...container.querySelectorAll('a')].filter((a) => {
      const [link] = readLinks().filter((l) => l.href === a.href);
      return judgeLinks([link], { hosts: [HOST] }).length > 0;
    });
    expect(failing.map((a) => a.getAttribute('href'))).toEqual(OUTSIDE);
  });
});

describe('Link', () => {
  const link = (props) => render(<Link {...props}>Source</Link>).container.querySelector('a');
  const facts = (a) => [a.getAttribute('target'), a.getAttribute('rel'), a.textContent];

  it.each(OUTSIDE)('opens a new tab for %s and says so', (href) => {
    expect(facts(link({ href }))).toEqual(['_blank', 'noopener', 'Source (opens in a new tab)']);
  });

  it.each(INSIDE)('leaves %s in the tab', (href) => {
    expect(facts(link({ href }))).toEqual([null, null, 'Source']);
  });

  it('leaves a download in the tab', () => {
    expect(facts(link({ href: `${OUT}/a.zip`, download: true }))).toEqual([null, null, 'Source']);
  });

  it('follows the author: external false stays, external true opens, a target of their own holds', () => {
    expect(facts(link({ href: OUT, external: false }))).toEqual([null, null, 'Source']);
    expect(facts(link({ href: '/x', external: true }))).toEqual(['_blank', 'noopener', 'Source (opens in a new tab)']);
    expect(link({ href: OUT, target: '_self' }).getAttribute('target')).toBe('_self');
    expect(link({ href: OUT, rel: 'nofollow noopener' }).getAttribute('rel')).toBe('nofollow noopener');
  });

  it('draws the arrow mark only when external is written out', () => {
    expect(link({ href: OUT }).querySelector('[data-slot="icon"]')).toBeNull();
    expect(link({ href: OUT, external: true }).querySelector('[data-slot="icon"]')).not.toBeNull();
  });

  it('speaks the language of the link, then of the page', () => {
    expect(link({ href: OUT, lang: 'id' }).textContent).toBe('Source (membuka di tab baru)');
    document.documentElement.lang = 'id-ID';
    expect(link({ href: OUT }).textContent).toBe('Source (membuka di tab baru)');
    expect(link({ href: OUT, lang: 'en' }).textContent).toBe('Source (opens in a new tab)');
  });

  it('puts the words in the accessible name when there is one', () => {
    const a = link({ href: OUT, 'aria-label': 'Source on GitHub' });
    expect([a.getAttribute('aria-label'), a.textContent]).toEqual(['Source on GitHub (opens in a new tab)', 'Source']);
  });

  it('gives a router the links inside the site only', () => {
    const Router = (props) => <a data-router="" {...props} />;
    expect(link({ href: '/x', linkComponent: Router }).hasAttribute('data-router')).toBe(true);
    expect(link({ href: OUT, linkComponent: Router }).hasAttribute('data-router')).toBe(false);
  });

  it('is the anchor of a Button, with the look of the Button and the ref on the anchor', () => {
    const ref = React.createRef();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(
      <Button asChild ref={ref} variant="secondary">
        <Link variant="plain" href={OUT}>
          View on GitHub
        </Link>
      </Button>,
    );
    const a = container.querySelector('a');
    expect(ref.current).toBe(a);
    expect(a.className).toContain('ef-btn--secondary');
    expect(a.className).not.toContain('ef-link');
    expect(facts(a)).toEqual(['_blank', 'noopener', 'View on GitHub (opens in a new tab)']);
    // React's warnings only: jsdom reports the CSS it cannot parse through the same function
    expect(error.mock.calls.filter(([message]) => String(message).startsWith('Warning'))).toEqual([]);
    error.mockRestore();
  });

  it('counts a full address as another site on the server, where the host is not known', () => {
    expect(renderToStaticMarkup(<Link href={`http://${HOST}/docs`}>Docs</Link>)).toContain('target="_blank"');
    expect(renderToStaticMarkup(<Link href="/docs">Docs</Link>)).not.toContain('target');
  });

  it('hides the words from sight in tokens/base.css, not from a screen reader', () => {
    const rule = /\.ef-new-tab\{([^}]*)\}/.exec(readFileSync('tokens/base.css', 'utf8'))?.[1];
    expect(rule).toContain('clip-path:inset(50%)');
    expect(rule).not.toMatch(/display:none|visibility:hidden/);
  });
});

describe.each(['en', 'id'])('every part that draws a site link (%s)', (lang) => {
  const words = lang === 'id' ? '(membuka di tab baru)' : '(opens in a new tab)';
  const PARTS = {
    'SiteHeader, its links, GitHub and actions': [
      6,
      (href) => (
        <SiteHeader
          brand="Komando"
          lang={lang}
          links={[{ label: 'Docs', href }]}
          tools={{ github: href, primary: { label: 'Download', href } }}
        />
      ),
    ],
    'SiteFooter, its columns, socials and legal links': [
      3,
      (href) => (
        <SiteFooter
          lang={lang}
          columns={[{ heading: 'More', links: [{ label: 'Status', href }] }]}
          socials={[{ label: 'Social', href, icon: <svg aria-hidden="true" /> }]}
          legal={[{ label: 'Terms', href }]}
        />
      ),
    ],
    LegalDocument: [1, (href) => <LegalDocument lang={lang} title="Terms" intro={[`See [the source](${href}).`]} />],
    FeatureCard: [1, (href) => <FeatureCard lang={lang} title="Source" href={href} />],
    IntegrationGrid: [1, (href) => <IntegrationGrid lang={lang} label="Tools" items={[{ name: 'GitHub', href }]} />],
  };

  it.each(Object.entries(PARTS))('%s: a new tab outside, the same tab inside', (_, [count, part]) => {
    document.documentElement.lang = lang;
    const outside = render(part(OUT)).container.querySelectorAll(`a[href="${OUT}"]`);
    expect(outside).toHaveLength(count);
    for (const a of outside) {
      expect([a.getAttribute('target'), a.getAttribute('rel')]).toEqual(['_blank', 'noopener']);
      expect(a.getAttribute('aria-label') ?? a.textContent).toContain(words);
    }
    expect(judge()).toEqual([]);
    cleanup();
    const inside = render(part('/x')).container.querySelectorAll('a[href="/x"]');
    expect(inside).toHaveLength(count);
    for (const a of inside) {
      expect(a.hasAttribute('target')).toBe(false);
      expect(a.getAttribute('aria-label') ?? a.textContent).not.toContain(words);
    }
  });
});

describe('external on the data of the header and the footer', () => {
  it('keeps a sign-in elsewhere that returns in the tab', () => {
    const { container } = render(
      <SiteHeader
        brand="K"
        links={[{ label: 'Partner', href: OUT, external: false }]}
        tools={{ account: { label: 'Sign in', href: 'https://login.example/', external: false } }}
      />,
    );
    const links = container.querySelectorAll('a[href^="https://"]');
    expect(links).toHaveLength(4);
    for (const a of links) expect(a.hasAttribute('target')).toBe(false);
  });
});

describe('the site check', () => {
  const anchor = (html, lang = 'en') => {
    document.body.innerHTML = `<div lang="${lang}">${html}</div>`;
    const found = judge();
    document.body.innerHTML = '';
    return found.join('\n');
  };
  const words = '<span> (opens in a new tab)</span>';

  it('names what is missing on an outside link', () => {
    expect(anchor(`<a href="${OUT}">Source</a>`)).toContain('has no target="_blank"');
    expect(anchor(`<a href="${OUT}" target="_blank">Source${words}</a>`)).toContain('without rel="noopener"');
    expect(anchor(`<a href="${OUT}" target="_blank" rel="noopener">Source</a>`)).toContain('does not say "new tab"');
    expect(anchor(`<a href="${OUT}" target="_blank" rel="noopener">Source${words}</a>`)).toBe('');
    expect(anchor(`<a href="${OUT}" target="_blank" rel="noreferrer">Source${words}</a>`)).toBe('');
  });

  it('wants the words in the language of the link', () => {
    const link = (text) => `<a href="${OUT}" target="_blank" rel="noopener">Sumber ${text}</a>`;
    expect(anchor(link('(opens in a new tab)'), 'id')).toContain('does not say "tab baru"');
    expect(anchor(link('(membuka di tab baru)'), 'id')).toBe('');
  });

  it('fails an inside link that opens a new tab, and lets a download be', () => {
    expect(anchor('<a href="/x" target="_blank">Full screen</a>')).toContain('stays on the site and opens a new tab');
    expect(anchor(`<a href="${OUT}/a.zip" download>Get it</a>`)).toBe('');
  });

  it('follows pages of the site, not files, other sites or anchors', () => {
    const links = ['/a', '/a#b', '/b.html', '/v1.2', '/llms.txt', OUT, 'mailto:x@site.example'].map((href) => ({
      href: new URL(href, 'https://site.example').href,
    }));
    expect(pagesOf(links, ['site.example'])).toEqual(
      ['/a', '/b.html', '/v1.2'].map((path) => `https://site.example${path}`),
    );
  });

  // A stand-in for a Playwright page: `site` maps an address to its links.
  const walk = (site, options, starts = ['https://site.example/']) => {
    let at;
    const page = {
      goto: async (address) => {
        at = address;
        return { ok: () => address in site, status: () => 404 };
      },
      waitForSelector: async () => {},
      waitForTimeout: async () => {},
      evaluate: async () =>
        site[at].map((href) => ({ href, name: 'x', target: '', rel: '', download: false, lang: 'en' })),
    };
    return checkOutsideLinks(page, starts, options);
  };

  it('walks every page once and names the page of a wrong link', async () => {
    const result = await walk({
      'https://site.example/': ['https://site.example/a', 'https://site.example/'],
      'https://site.example/a': ['https://site.example/', OUT],
    });
    expect([result.pages, result.links]).toEqual([2, 4]);
    expect(result.failures).toEqual([expect.stringMatching(/^https:\/\/site\.example\/a: .*has no target="_blank"$/)]);
  });

  it('is no pass when it saw less than the site: a dead page, too many pages, no links', async () => {
    const site = { 'https://site.example/': ['https://site.example/gone'] };
    expect((await walk(site)).failures).toEqual([expect.stringContaining('did not load (404)')]);
    expect((await walk(site, { max: 1 })).failures).toEqual([expect.stringContaining('more than 1 pages')]);
    expect((await walk({ 'https://site.example/': [] })).failures).toEqual([
      'https://site.example/: no link was found',
    ]);
  });

  it('fails a start page with no link also when another page has one, and lets a page behind it have none', async () => {
    const empty = {
      'https://site.example/': [],
      'https://site.example/id': ['https://site.example/a'],
      'https://site.example/a': [],
    };
    const { failures } = await walk(empty, {}, ['https://site.example/', 'https://site.example/id']);
    expect(failures).toEqual(['https://site.example/: no link was found']);
  });

  it('names the addresses it did not open because they end like a file', async () => {
    const result = await walk({
      'https://site.example/': ['/docs/node.js', '/docs/node.js#top', '/a'].map(
        (path) => `https://site.example${path}`,
      ),
      'https://site.example/a': [],
    });
    expect([result.pages, result.files, result.failures]).toEqual([2, ['https://site.example/docs/node.js'], []]);
  });
});

describe("Meridian's own docs site", () => {
  const pages = readdirSync('site').filter((f) => f.endsWith('.dc.html'));

  it.each(pages)('site/%s: every outside link opens a new tab and says so, no inside link does', (file) => {
    const doc = new DOMParser().parseFromString(readFileSync(`site/${file}`, 'utf8'), 'text/html');
    const links = [...doc.querySelectorAll('a[href]')].map((a) => ({
      // an address filled in by the page's script: the one marked as an outside link stands for another site
      href: a.getAttribute('href').startsWith('{{')
        ? a.closest('sc-if[value="{{ l.outside }}"]')
          ? OUT
          : 'https://meridian.efolusi.com/x'
        : new URL(a.getAttribute('href'), `https://meridian.efolusi.com/site/${file}`).href,
      name: a.textContent,
      target: a.getAttribute('target') || '',
      rel: a.getAttribute('rel') || '',
      download: a.hasAttribute('download'),
      lang: 'en',
    }));
    expect(links.filter((l) => l.href.startsWith('https://github.com')).length).toBeGreaterThan(3);
    expect(judgeLinks(links, { hosts: ['meridian.efolusi.com'] })).toEqual([]);
    for (const span of doc.querySelectorAll('a .ef-new-tab'))
      expect(span.getAttribute('data-lang-id')).toBe(' (membuka di tab baru)');
  });

  it('opens an example at full size in the same tab', () => {
    expect(readFileSync('site/BlockFrame.jsx', 'utf8')).not.toContain('_blank');
  });
});
