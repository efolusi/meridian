import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  AI_CRAWLERS,
  CONTENT_SIGNAL,
  agentResponse,
  agentSkillsIndex,
  jsonLdScript,
  linkHeader,
  llmsFullTxt,
  llmsTxt,
  markdownPage,
  markdownPath,
  robotsTxt,
  signInRobotsTxt,
  skillDescription,
  softwareApplicationJsonLd,
  wantsMarkdown,
} from '../scripts/npm/agent.js';

const SITE = 'https://komando.efolusi.com';

describe('robotsTxt', () => {
  const txt = robotsTxt({ sitemap: `${SITE}/sitemap.xml` });
  it('names * and all 16 crawlers, each allowed with the one Content-Signal', () => {
    expect(txt.match(/^User-agent:/gm)).toHaveLength(17);
    expect(txt.match(/^Allow: \/$/gm)).toHaveLength(17);
    expect(txt.match(new RegExp(`^Content-Signal: ${CONTENT_SIGNAL}$`, 'gm'))).toHaveLength(17);
    for (const bot of [...AI_CRAWLERS.search, ...AI_CRAWLERS.training, ...AI_CRAWLERS.user])
      expect(txt).toContain(`User-agent: ${bot}\n`);
  });
  it('keeps the decided signal and ends with the sitemap', () => {
    expect(CONTENT_SIGNAL).toBe('search=yes, ai-input=yes, ai-train=yes');
    expect(txt.endsWith(`\nSitemap: ${SITE}/sitemap.xml\n`)).toBe(true);
  });
  it('adds disallowed paths to every group', () => {
    expect(
      robotsTxt({ sitemap: `${SITE}/s.xml`, disallow: ['/_smoke.html'] }).match(/^Disallow: \/_smoke\.html$/gm),
    ).toHaveLength(17);
  });
  it('refuses a bad sitemap, signal or path, and line breaks', () => {
    expect(() => robotsTxt({ sitemap: '/sitemap.xml' })).toThrow(TypeError);
    expect(() => robotsTxt({ sitemap: 'javascript:alert(1)' })).toThrow(TypeError);
    expect(() => robotsTxt({ sitemap: `${SITE}/s.xml`, contentSignal: 'ai-train=maybe' })).toThrow(TypeError);
    expect(() => robotsTxt({ sitemap: `${SITE}/s.xml`, disallow: ['/a\nAllow: /x'] })).toThrow(TypeError);
  });
});

it('signInRobotsTxt keeps every crawler out and has no signal', () => {
  expect(signInRobotsTxt()).toBe('User-agent: *\nDisallow: /\n');
});

describe('Link header', () => {
  it('maps paths to their Markdown copy', () => {
    expect(markdownPath('/')).toBe('/index.md');
    expect(markdownPath('/docs/')).toBe('/docs/index.md');
    expect(markdownPath('/pricing')).toBe('/pricing.md');
    expect(markdownPath('/about.html')).toBe('/about.md');
  });
  it('matches the standard, with the skills index only when asked', () => {
    expect(linkHeader('/')).toBe(
      '</llms.txt>; rel="describedby"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown"',
    );
    expect(linkHeader('/', { skills: true })).toContain(
      '</.well-known/agent-skills/index.json>; rel="describedby"; type="application/json"',
    );
  });
});

describe('wantsMarkdown', () => {
  it.each([
    ['text/markdown', true],
    ['text/markdown, text/html;q=0.9', true],
    ['text/html, text/markdown;q=0.5', false],
    ['text/html, text/markdown', false],
    ['*/*', false],
    ['text/markdown;q=0', false],
    [null, false],
    ['text/markdown,'.repeat(200), false],
  ])('%s gives %s', (accept, want) => expect(wantsMarkdown(accept)).toBe(want));
});

describe('agentResponse', () => {
  const html = () => new Response('<h1>Hi</h1>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
  const markdown = () => new Response('# Hi\n', { headers: { 'content-type': 'text/plain' } });
  it('answers Markdown when asked, with Vary: Accept', async () => {
    const r = await agentResponse(new Request(`${SITE}/`, { headers: { accept: 'text/markdown' } }), {
      html,
      markdown,
    });
    expect(r.headers.get('content-type')).toBe('text/markdown; charset=utf-8');
    expect(r.headers.get('vary')).toBe('Accept');
    expect(await r.text()).toBe('# Hi\n');
  });
  it('answers HTML otherwise, with Vary and the Link header of that path', async () => {
    const r = await agentResponse(new Request(`${SITE}/docs/`), { html, markdown, skills: true });
    expect(r.headers.get('content-type')).toContain('text/html');
    expect(r.headers.get('vary')).toBe('Accept');
    expect(r.headers.get('link')).toContain('</docs/index.md>');
    expect(r.headers.get('link')).toContain('agent-skills');
  });
  it('adds Accept to Vary once, keeping what the page sent', async () => {
    const withVary = () =>
      new Response('h', { headers: { 'content-type': 'text/html', vary: 'Accept-Encoding, accept' } });
    expect((await agentResponse(new Request(`${SITE}/`), { html: withVary, markdown })).headers.get('vary')).toBe(
      'Accept-Encoding, accept',
    );
    const other = () => new Response('h', { headers: { 'content-type': 'text/html', vary: 'Cookie' } });
    expect((await agentResponse(new Request(`${SITE}/`), { html: other, markdown })).headers.get('vary')).toBe(
      'Cookie, Accept',
    );
    const mdVary = () => new Response('# m', { headers: { vary: 'Accept' } });
    const r = await agentResponse(new Request(`${SITE}/`, { headers: { accept: 'text/markdown' } }), {
      html,
      markdown: mdVary,
    });
    expect(r.headers.get('vary')).toBe('Accept');
  });
  it('falls back to HTML when a page has no Markdown copy', async () => {
    const r = await agentResponse(new Request(`${SITE}/x`, { headers: { accept: 'text/markdown' } }), {
      html,
      markdown: () => null,
    });
    expect(r.headers.get('content-type')).toContain('text/html');
  });
  it('sends no Link header on a non-HTML answer', async () => {
    const css = () => new Response('a{}', { headers: { 'content-type': 'text/css' } });
    expect((await agentResponse(new Request(`${SITE}/a.css`), { html: css, markdown })).headers.get('link')).toBeNull();
  });
});

describe('Markdown, llms.txt and llms-full.txt', () => {
  it('markdownPage starts with front matter', () => {
    expect(markdownPage({ title: 'Komando', description: 'One CLI "for" servers', body: '\n# Komando\n' })).toBe(
      '---\ntitle: "Komando"\ndescription: "One CLI \\"for\\" servers"\n---\n\n# Komando\n',
    );
    expect(() => markdownPage({ title: 'a\nb', description: 'x', body: '' })).toThrow(TypeError);
  });
  const site = { name: 'Komando', summary: 'Servers from one CLI.' };
  it('llmsTxt follows the llmstxt.org form', () => {
    const t = llmsTxt({
      ...site,
      sections: [
        {
          title: 'Docs',
          links: [
            { title: 'Install', url: `${SITE}/install.md`, note: 'macOS, Linux' },
            { title: 'Home', url: `${SITE}/index.md` },
          ],
        },
      ],
    });
    expect(t).toBe(
      `# Komando\n\n> Servers from one CLI.\n\n## Docs\n\n- [Install](${SITE}/install.md): macOS, Linux\n- [Home](${SITE}/index.md)\n`,
    );
    expect(() =>
      llmsTxt({ ...site, sections: [{ title: 'D', links: [{ title: 'x', url: 'javascript:1' }] }] }),
    ).toThrow(TypeError);
  });
  it('llmsFullTxt joins every page under the same head', () => {
    const t = llmsFullTxt({
      ...site,
      pages: [
        { url: `${SITE}/index.md`, markdown: '# Home\n' },
        { url: `${SITE}/install.md`, markdown: '# Install' },
      ],
    });
    expect(t.startsWith('# Komando\n\n> Servers from one CLI.\n\n')).toBe(true);
    expect(t.indexOf('# Home')).toBeLessThan(t.indexOf('# Install'));
  });
});

describe('SoftwareApplication JSON-LD', () => {
  const app = {
    name: 'Komando',
    url: SITE,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: ['macOS', 'Linux'],
    version: 'v2.8.1',
  };
  it('carries the required fields and the tag as softwareVersion', () => {
    const d = softwareApplicationJsonLd(app);
    expect(d).toMatchObject({
      '@type': 'SoftwareApplication',
      softwareVersion: '2.8.1',
      operatingSystem: 'macOS, Linux',
      url: `${SITE}/`,
    });
    expect(d).not.toHaveProperty('offers');
  });
  it('writes offers only as given', () => {
    const offers = { '@type': 'Offer', price: '0', priceCurrency: 'IDR' };
    expect(softwareApplicationJsonLd({ ...app, offers }).offers).toEqual(offers);
  });
  it('refuses a version that is not a tag', () => {
    expect(() => softwareApplicationJsonLd({ ...app, version: 'latest' })).toThrow(TypeError);
  });
  it('jsonLdScript cannot close its script tag', () => {
    expect(jsonLdScript({ name: '</script><b>' })).not.toContain('<');
  });
});

describe('agentSkillsIndex', () => {
  const md = '---\nname: komando\ndescription: "Manage servers through komando."\n---\n\n# komando\n';
  it('reads the description and hashes the exact bytes', async () => {
    const idx = await agentSkillsIndex([{ name: 'komando', content: md }]);
    expect(idx.$schema).toBe('https://schemas.agentskills.io/discovery/0.2.0/schema.json');
    expect(idx.skills[0]).toEqual({
      name: 'komando',
      type: 'skill-md',
      description: 'Manage servers through komando.',
      url: '/.well-known/agent-skills/komando/SKILL.md',
      digest: `sha256:${createHash('sha256').update(md).digest('hex')}`,
    });
  });
  it('reads folded and literal block descriptions', () => {
    expect(
      skillDescription('---\nname: k\ndescription: >\n  Manage servers\n  through komando.\nlicense: MIT\n---\n'),
    ).toBe('Manage servers through komando.');
    expect(skillDescription('---\ndescription: |-\n  Line one.\n  Line two.\n---\n')).toBe('Line one.\nLine two.');
    expect(() => skillDescription('---\ndescription: >\nname: k\n---\n')).toThrow(TypeError);
  });
  it('refuses a bad name or a SKILL.md without a description', async () => {
    await expect(agentSkillsIndex([{ name: '../x', content: md }])).rejects.toThrow(TypeError);
    expect(() => skillDescription('# no front matter')).toThrow(TypeError);
  });
});
