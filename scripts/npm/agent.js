// What every Efolusi site serves to AI agents: robots.txt with the named crawlers and
// one Content-Signal, the Link header, the Markdown answer by Accept, llms.txt and
// llms-full.txt, the SoftwareApplication JSON-LD and the Agent Skills index.
// No React, no DOM: it runs in a build script, a Cloudflare Worker or Next.js middleware.

/** One value for every site, so all of them change together. */
export const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes';

/** Named so the policy reads at a glance; `User-agent: *` already covers the rest. */
export const AI_CRAWLERS = Object.freeze({
  search: ['OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot', 'Amzn-SearchBot', 'DuckAssistBot', 'Meta-WebIndexer'],
  training: ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bytespider', 'Amazonbot'],
  user: ['ChatGPT-User', 'Claude-User', 'Perplexity-User'],
});

export const SKILLS_INDEX_PATH = '/.well-known/agent-skills/index.json';
const SKILLS_SCHEMA = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json';
const SIGNAL = /^search=(yes|no), ai-input=(yes|no), ai-train=(yes|no)$/;
const LINE_BREAK = /[\r\n]/;

function absoluteUrl(value, name) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError(`${name} must be an absolute URL`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new TypeError(`${name} must be http or https`);
  return url.href;
}

function oneLine(value, name) {
  if (typeof value !== 'string' || value === '' || LINE_BREAK.test(value))
    throw new TypeError(`${name} must be one line of text`);
  return value;
}

/** robots.txt for a public site: `*` plus every named crawler, each `Allow: /` and the Content-Signal line. */
export function robotsTxt({ sitemap, contentSignal = CONTENT_SIGNAL, disallow = [] } = {}) {
  const map = absoluteUrl(sitemap, 'sitemap');
  if (!SIGNAL.test(contentSignal))
    throw new TypeError('contentSignal must read search=<yes|no>, ai-input=<yes|no>, ai-train=<yes|no>');
  const extra = disallow.map((p) => {
    if (typeof p !== 'string' || !p.startsWith('/') || LINE_BREAK.test(p))
      throw new TypeError('disallow paths start with / and hold one line');
    return `Disallow: ${p}`;
  });
  const agents = ['*', ...AI_CRAWLERS.search, ...AI_CRAWLERS.training, ...AI_CRAWLERS.user];
  const groups = agents.map((a) =>
    [`User-agent: ${a}`, `Content-Signal: ${contentSignal}`, 'Allow: /', ...extra].join('\n'),
  );
  return `${groups.join('\n\n')}\n\nSitemap: ${map}\n`;
}

/** robots.txt for an account or app site behind sign-in (today my.efolusi.com): every crawler kept out. */
export function signInRobotsTxt() {
  return 'User-agent: *\nDisallow: /\n';
}

/** The Markdown copy of a page path: `/` gives `/index.md`, `/docs/` gives `/docs/index.md`, `/pricing` gives `/pricing.md`. */
export function markdownPath(pathname) {
  if (typeof pathname !== 'string' || !pathname.startsWith('/')) throw new TypeError('pathname must start with /');
  if (pathname.endsWith('/')) return `${pathname}index.md`;
  return `${pathname.replace(/\.html$/, '')}.md`;
}

/** The Link header of an HTML page: llms.txt, its Markdown copy and, where a skill ships, the skills index. */
export function linkHeader(pathname, { skills = false } = {}) {
  const parts = [
    '</llms.txt>; rel="describedby"; type="text/plain"',
    `<${markdownPath(pathname)}>; rel="alternate"; type="text/markdown"`,
  ];
  if (skills) parts.push(`<${SKILLS_INDEX_PATH}>; rel="describedby"; type="application/json"`);
  return parts.join(', ');
}

/** True when the client ranks text/markdown above text/html (q-values; ties go to HTML). */
export function wantsMarkdown(accept) {
  if (typeof accept !== 'string' || accept.length > 1024) return false;
  let md = 0;
  let html = 0;
  for (const part of accept.split(',')) {
    const [type, ...params] = part.trim().toLowerCase().split(';');
    const qParam = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const q = qParam ? Number(qParam.slice(2)) : 1;
    if (!Number.isFinite(q)) continue;
    if (type.trim() === 'text/markdown') md = Math.max(md, q);
    else if (type.trim() === 'text/html') html = Math.max(html, q);
  }
  return md > 0 && md > html;
}

function addVaryAccept(headers) {
  const vary = headers.get('vary');
  if (!vary) headers.set('vary', 'Accept');
  else if (!vary.split(',').some((v) => ['accept', '*'].includes(v.trim().toLowerCase())))
    headers.set('vary', `${vary}, Accept`);
}

/**
 * Wrap a page answer for agents. `html` is the page's Response; `markdown` loads its
 * Markdown copy (a Response, or null when there is none). Both answers get
 * `Vary: Accept`; HTML also gets the Link header.
 */
export async function agentResponse(request, { html, markdown, skills = false }) {
  const { pathname } = new URL(request.url);
  if (wantsMarkdown(request.headers.get('accept'))) {
    const md = await markdown();
    if (md && md.ok) {
      const headers = new Headers(md.headers);
      headers.set('content-type', 'text/markdown; charset=utf-8');
      addVaryAccept(headers);
      return new Response(md.body, { status: md.status, headers });
    }
  }
  const page = await html();
  const headers = new Headers(page.headers);
  addVaryAccept(headers);
  if ((headers.get('content-type') || '').startsWith('text/html'))
    headers.set('link', linkHeader(pathname, { skills }));
  return new Response(page.body, { status: page.status, statusText: page.statusText, headers });
}

/** Front matter (title, description) above the page text, the form of every `.md` copy. */
export function markdownPage({ title, description, body }) {
  const quote = (s) => JSON.stringify(oneLine(s, 'title and description'));
  return `---\ntitle: ${quote(title)}\ndescription: ${quote(description)}\n---\n\n${String(body).trim()}\n`;
}

/** llms.txt: `# name`, a `> ` summary, then `## ` sections of `[title](url): note` links. */
export function llmsTxt({ name, summary, sections = [] }) {
  const out = [`# ${oneLine(name, 'name')}`, '', `> ${oneLine(summary, 'summary')}`];
  for (const s of sections) {
    out.push('', `## ${oneLine(s.title, 'section title')}`, '');
    for (const l of s.links) {
      const link = `- [${oneLine(l.title, 'link title')}](${absoluteUrl(l.url, 'link url')})`;
      out.push(l.note ? `${link}: ${oneLine(l.note, 'link note')}` : link);
    }
  }
  return `${out.join('\n')}\n`;
}

/** llms-full.txt: the same head as llms.txt, then every Markdown page in full, in the order given. */
export function llmsFullTxt({ name, summary, pages = [] }) {
  const head = [`# ${oneLine(name, 'name')}`, '', `> ${oneLine(summary, 'summary')}`];
  const body = pages.map((p) => `<!-- ${absoluteUrl(p.url, 'page url')} -->\n\n${String(p.markdown).trim()}`);
  return `${[head.join('\n'), ...body].join('\n\n')}\n`;
}

/** The SoftwareApplication JSON-LD of a product site. `softwareVersion` is the newest release tag, `v` dropped. */
export function softwareApplicationJsonLd({
  name,
  url,
  applicationCategory,
  operatingSystem,
  version,
  offers,
  description,
}) {
  const v = String(version || '').replace(/^v/, '');
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(v)) throw new TypeError('version must be a release tag such as v1.2.3');
  const data = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: oneLine(name, 'name'),
    url: absoluteUrl(url, 'url'),
    applicationCategory: oneLine(applicationCategory, 'applicationCategory'),
    operatingSystem: Array.isArray(operatingSystem)
      ? operatingSystem.join(', ')
      : oneLine(operatingSystem, 'operatingSystem'),
    softwareVersion: v,
  };
  // No made-up price: offers appear only when the site gives them.
  if (offers) data.offers = offers;
  if (description) data.description = oneLine(description, 'description');
  return data;
}

/** The JSON-LD as the text of a `<script type="application/ld+json">`, with `<` escaped so it cannot close the tag. */
export function jsonLdScript(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** The `description:` of a SKILL.md front matter: one line, quoted, or a `>` / `|` block scalar. */
export function skillDescription(skillMd) {
  const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(String(skillMd));
  const lines = front ? front[1].split(/\r?\n/) : [];
  const at = lines.findIndex((l) => /^description:/.test(l));
  if (at < 0) throw new TypeError('SKILL.md has no description in its front matter');
  const value = lines[at].slice('description:'.length).trim();
  const block = /^([>|])[+-]?$/.exec(value);
  let text;
  if (block) {
    const body = [];
    for (const l of lines.slice(at + 1)) {
      if (l.trim() !== '' && !/^\s/.test(l)) break;
      body.push(l.trim());
    }
    text = block[1] === '|' ? body.join('\n').trim() : body.join(' ').replace(/\s+/g, ' ').trim();
  } else {
    text = value.replace(/^(['"])(.*)\1$/, '$2');
  }
  if (!text) throw new TypeError('SKILL.md has an empty description');
  return text;
}

async function sha256Hex(text) {
  const bytes = typeof text === 'string' ? new TextEncoder().encode(text) : text;
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The Agent Skills index, digests computed from the exact SKILL.md bytes the site serves. */
export async function agentSkillsIndex(skills) {
  const entries = [];
  for (const { name, content } of skills) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name))
      throw new TypeError('skill name must be lower case letters, digits and hyphens');
    entries.push({
      name,
      type: 'skill-md',
      description: skillDescription(typeof content === 'string' ? content : new TextDecoder().decode(content)),
      url: `/.well-known/agent-skills/${name}/SKILL.md`,
      digest: `sha256:${await sha256Hex(content)}`,
    });
  }
  return { $schema: SKILLS_SCHEMA, skills: entries };
}
