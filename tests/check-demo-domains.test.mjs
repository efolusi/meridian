import { describe, expect, it } from 'vitest';
import {
  ALLOWED_EMAILS,
  ALLOWED_HOSTS,
  allowReason,
  demoHostInventory,
  emailViolations,
  hostnames,
  isReserved,
  ownedDomainHits,
  scanTree,
  trackedFiles,
} from '../scripts/check_demo_domains.mjs';

// Demo content may only name a domain we own (efolusi.com) or a name reserved for
// examples, never a domain we do not own. The fixtures build the foreign domain
// from parts so this file never names one itself.
const FOREIGN = ['efolusi', 'dev'].join('.');
const OTHER = ['efolusi', 'io'].join('.');

describe('owned-domain rule: no efolusi.<tld> other than efolusi.com', () => {
  it('flags a foreign efolusi domain, with its subdomain and its line', () => {
    const hits = ownedDomainHits(`ok\n<WebPreview url="https://demo.${FOREIGN}" />`);
    expect(hits).toEqual([{ line: 2, host: `demo.${FOREIGN}` }]);
  });

  it('flags every other top-level domain, not just .dev', () => {
    expect(ownedDomainHits(`see ${OTHER}`).map((h) => h.host)).toEqual([OTHER]);
    expect(ownedDomainHits('efolusi.org and www.efolusi.net').map((h) => h.host)).toEqual([
      'efolusi.org',
      'www.efolusi.net',
    ]);
  });

  it('allows efolusi.com and its subdomains', () => {
    expect(ownedDomainHits('https://meridian.efolusi.com/styles.css, efolusi.com, my.efolusi.com')).toEqual([]);
  });

  it('allows the reverse-DNS extension key and names that only contain the word', () => {
    expect(
      ownedDomainHits("$extensions['com.efolusi.meridian'] notefolusi.org efolusi-dev @efolusi/meridian efolusi_theme"),
    ).toEqual([]);
  });

  it('is case-insensitive', () => {
    expect(ownedDomainHits(`DEMO.${FOREIGN.toUpperCase()}`)).toHaveLength(1);
  });
});

describe('hostname inventory', () => {
  it('finds hosts in URLs, quoted values, domain props, emails and prose', () => {
    const text = [
      '<a href="https://a.test-site.com/x">',
      "<SourceCard domain='b.acme.co' />",
      'mail ada@c.example.org now',
      'deliveries to hooks.acme.io returned 503',
      'value: "api.acme.efolusi.com"',
    ].join('\n');
    expect(hostnames(text).map((h) => h.host)).toEqual([
      'a.test-site.com',
      'b.acme.co',
      'c.example.org',
      'hooks.acme.io',
      'api.acme.efolusi.com',
    ]);
  });

  it('ignores file names, property access and version numbers', () => {
    const text =
      'import x from "./Foo.jsx"; brand.css README.md install.sh window.EfolusiDesignSystem_4ffc3d row.id 1.27.0 e.g. i.e.';
    expect(hostnames(text)).toEqual([]);
  });
});

describe('reserved names and the allow-list', () => {
  it('treats .example, .invalid, .test, localhost and the IANA example domains as reserved', () => {
    for (const host of [
      'fernwick.example',
      'status.fernwick.example',
      'x.invalid',
      'a.b.test',
      'localhost',
      'example.com',
      'www.example.org',
      'foo.example.net',
      'fernwick.example.com',
    ]) {
      expect(isReserved(host), host).toBe(true);
    }
  });

  it('does not reserve look-alikes', () => {
    for (const host of [
      'example.co',
      'notexample.com',
      'example.com.evil.co',
      'acme.com',
      'test.com',
      'fernwick.examples.dev',
    ]) {
      expect(isReserved(host), host).toBe(false);
    }
  });

  it('gives every allow-list entry a written reason', () => {
    expect(ALLOWED_HOSTS.length).toBeGreaterThan(0);
    for (const { host, reason } of ALLOWED_HOSTS) {
      expect(host, 'host').toMatch(/^[a-z0-9.-]+\.[a-z]+$/);
      expect(reason.trim().length, `${host} needs a reason`).toBeGreaterThan(10);
    }
  });

  it('matches an allow-list entry by exact host only', () => {
    expect(allowReason('unpkg.com')).toMatch(/\S/);
    expect(allowReason('evil.unpkg.com')).toBeUndefined();
    expect(allowReason('status.efolusi.com')).toBeUndefined();
  });
});

describe('demo inventory', () => {
  const files = [
    {
      path: 'components/x/X.prompt.md',
      text: 'url="https://demo.fernwick.example" https://unpkg.com/react@18 https://acme.co/a',
    },
    { path: 'site/examples/x.jsx', text: '<SourceCard domain="acme.co" />' },
    { path: 'scripts/not-demo.mjs', text: 'https://only-in-scripts.com' },
  ];

  it('lists unreviewed hosts with the files naming them, skips reserved, allowed and out-of-scope files', () => {
    const { unreviewed, reservedCount, allowedUsed } = demoHostInventory(files);
    expect([...unreviewed]).toEqual([['acme.co', ['components/x/X.prompt.md', 'site/examples/x.jsx']]]);
    expect(reservedCount).toBe(1);
    expect([...allowedUsed]).toEqual(['unpkg.com']);
  });
});

describe('scanTree', () => {
  it('fails on a foreign domain anywhere in the tree, in any file type', () => {
    const { ownedViolations } = scanTree([
      { path: 'llms-full.txt', text: `<WebPreview url="https://demo.${FOREIGN}">` },
      { path: 'site/registry/x.json', text: `{"content": "https://status.${FOREIGN}"}` },
    ]);
    expect(ownedViolations.map((v) => `${v.path}:${v.line}:${v.host}`)).toEqual([
      `llms-full.txt:1:demo.${FOREIGN}`,
      `site/registry/x.json:1:status.${FOREIGN}`,
    ]);
  });

  it('does not scan its own script and test, which have to name the pattern', () => {
    const { ownedViolations } = scanTree([
      { path: 'scripts/check_demo_domains.mjs', text: `// e.g. demo.${FOREIGN}` },
      { path: 'tests/check-demo-domains.test.mjs', text: `'demo.${FOREIGN}'` },
    ]);
    expect(ownedViolations).toEqual([]);
  });

  it('fails on an allow-list entry that nothing uses any more', () => {
    const { unusedAllowed } = scanTree([{ path: 'components/x/X.prompt.md', text: 'https://unpkg.com/react@18' }]);
    expect(unusedAllowed).toContain('github.com');
    expect(unusedAllowed).not.toContain('unpkg.com');
  });
});

describe('the real tree', () => {
  it('names no efolusi domain other than efolusi.com, and every allow-list entry is used', () => {
    const { ownedViolations, unusedAllowed } = scanTree(trackedFiles());
    expect(ownedViolations.map((v) => `${v.path}:${v.line}: ${v.host}`)).toEqual([]);
    expect(unusedAllowed).toEqual([]);
  });
});

describe('host rule: demo content and docs name only reserved or allow-listed hosts', () => {
  it('fails on a real domain of someone else, with the files naming it', () => {
    const { hostViolations } = scanTree([
      { path: 'site/examples/x.jsx', text: '<SourceCard domain="acme.co" />' },
      { path: 'README.md', text: 'see https://news.acme.com/post' },
    ]);
    expect(hostViolations).toEqual([
      { host: 'acme.co', paths: ['site/examples/x.jsx'] },
      { host: 'news.acme.com', paths: ['README.md'] },
    ]);
  });

  it('passes reserved names and allow-listed hosts, and leaves the changelog alone', () => {
    const { hostViolations } = scanTree([
      { path: 'site/examples/x.jsx', text: 'https://status.acme.example https://github.com/efolusi/meridian' },
      { path: 'CHANGELOG.md', text: 'removed acme.co' },
    ]);
    expect(hostViolations).toEqual([]);
  });

  it('covers docs, not only demos', () => {
    const { hostViolations } = scanTree([{ path: 'SUPPORT.md', text: 'ask at https://forum.acme.co' }]);
    expect(hostViolations.map((v) => v.host)).toEqual(['forum.acme.co']);
  });

  it('gives every allow-listed host its reason (checked above) and keeps the list in sync with the tree', () => {
    const { hostViolations, unusedAllowed } = scanTree(trackedFiles());
    expect(hostViolations).toEqual([]);
    expect(unusedAllowed).toEqual([]);
  });
});

describe('mailbox rule: only hi@, security@ and noreply@ at efolusi.com', () => {
  it('names exactly the three allowed addresses, each with a reason', () => {
    expect(ALLOWED_EMAILS.map((a) => a.email)).toEqual([
      'hi@efolusi.com',
      'security@efolusi.com',
      'noreply@efolusi.com',
    ]);
    for (const { reason } of ALLOWED_EMAILS) expect(reason.length).toBeGreaterThan(5);
  });

  it('allows the three, in any case, and samples on reserved names', () => {
    expect(emailViolations('hi@efolusi.com Security@Efolusi.com noreply@efolusi.com')).toEqual([]);
    expect(emailViolations('ada@fernwick.example ada@example.com t@example.invalid x@a.test')).toEqual([]);
  });

  it('fails on any other mailbox at efolusi.com: no alias', () => {
    for (const box of ['admin', 'ops', 'support', 'hello', 'contact', 'hi+news', 'security2']) {
      expect(
        emailViolations(`\nmail ${box}@efolusi.com`).map((v) => v.email),
        box,
      ).toEqual([`${box}@efolusi.com`]);
    }
  });

  it('fails on a mailbox at a real domain, even one on the host allow-list', () => {
    expect(emailViolations('ada@acme.co and dev@github.com').map((v) => v.email)).toEqual([
      'ada@acme.co',
      'dev@github.com',
    ]);
  });

  it('does not take package versions or scopes for mailboxes', () => {
    expect(emailViolations('react-dom@18.3.1 meridian-tokens@2.7.2 @efolusi/meridian @fontsource/x')).toEqual([]);
  });

  it('scans demo content and docs through scanTree, not the changelog', () => {
    const { emailViolations: bad } = scanTree([
      { path: 'blocks/login.html', text: 'you@company.com' },
      { path: 'CHANGELOG.md', text: 'ops@efolusi.com' },
    ]);
    expect(bad).toEqual([{ path: 'blocks/login.html', line: 1, email: 'you@company.com' }]);
  });

  it('the real tree shows no other mailbox', () => {
    expect(scanTree(trackedFiles()).emailViolations).toEqual([]);
  });
});
