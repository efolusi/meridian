# Agent readiness

Every public Efolusi site serves the same files to AI agents, built by the same code. The target is level 3 ("Agent-Readable") on isitagentready.com, and level 4 where the product ships an agent skill.

`@efolusi/meridian/agent` has the code. It has no React and no DOM, so it runs in a build script, a Cloudflare Worker or Next.js middleware.

## What each part does

| Part                                                                                                                     | Gives                                                                                                                                                        | Where it runs |
| ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| `robotsTxt({ sitemap, disallow? })`                                                                                      | `User-agent: *` plus 16 named AI crawlers. Each gets `Allow: /` and `Content-Signal: search=yes, ai-input=yes, ai-train=yes`. The file ends with the sitemap | build         |
| `signInRobotsTxt()`                                                                                                      | `User-agent: *` and `Disallow: /`, for a site behind sign-in                                                                                                 | build         |
| `agentResponse(request, { html, markdown, skills? })`                                                                    | Markdown when `Accept` ranks `text/markdown` above `text/html`, otherwise HTML. Both answers get `Vary: Accept`. HTML gets the `Link` header                 | request       |
| `linkHeader(path, { skills? })`, `markdownPath(path)`                                                                    | the `Link` value: llms.txt, the `.md` copy of the page and, where a skill ships, the skills index                                                            | either        |
| `markdownPage({ title, description, body })`                                                                             | one `.md` copy: front matter, then the page text                                                                                                             | build         |
| `llmsTxt({ name, summary, sections })`                                                                                   | `# name`, a `> ` summary, `## ` sections of links                                                                                                            | build         |
| `llmsFullTxt({ name, summary, pages })`                                                                                  | the same head, then every `.md` page in full                                                                                                                 | build         |
| `softwareApplicationJsonLd({ name, url, applicationCategory, operatingSystem, version, offers? })`, `jsonLdScript(data)` | the JSON-LD of a product. `version` must be a release tag. `jsonLdScript` escapes `<`                                                                        | build         |
| `agentSkillsIndex([{ name, content }])`                                                                                  | `/.well-known/agent-skills/index.json`, with the sha256 digest of the exact SKILL.md bytes the site serves                                                   | build         |

`CONTENT_SIGNAL` is a single constant shared by all sites. To change it, change Meridian and release it, and every site follows when it bumps.

## A site behind sign-in

An account or app site (today `my.efolusi.com`) serves only `signInRobotsTxt()`. It has no Content-Signal, no llms.txt, no Markdown, no JSON-LD and no skills index.

## Example: a Worker with static assets

```js
import { agentResponse, markdownPath } from '@efolusi/meridian/agent';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.endsWith('/') && url.pathname.includes('.')) return env.ASSETS.fetch(request);
    return agentResponse(request, {
      html: () => env.ASSETS.fetch(request),
      markdown: async () => {
        const r = await env.ASSETS.fetch(new URL(markdownPath(url.pathname), url));
        return r.ok ? r : null;
      },
      skills: true,
    });
  },
};
```

The `.md` copies, `robots.txt`, `llms.txt`, `llms-full.txt` and the skills index are written at build time. Nothing is converted per request.

## Example: the build step

```js
import { readFileSync, writeFileSync } from 'node:fs';
import { robotsTxt, llmsTxt, agentSkillsIndex } from '@efolusi/meridian/agent';

writeFileSync('out/robots.txt', robotsTxt({ sitemap: 'https://komando.efolusi.com/sitemap.xml' }));
writeFileSync('out/llms.txt', llmsTxt({ name: 'Komando', summary: '…', sections: [/* … */] }));
const skill = readFileSync('skills/komando/SKILL.md'); // from the newest release tag
writeFileSync('out/.well-known/agent-skills/komando/SKILL.md', skill);
writeFileSync(
  'out/.well-known/agent-skills/index.json',
  JSON.stringify(await agentSkillsIndex([{ name: 'komando', content: skill }])),
);
```

## Not here

- Turning HTML into Markdown. Each site writes its `.md` copies from its own page source, then wraps them with `markdownPage`.
- API catalog, MCP server card, A2A card, OAuth metadata, Web Bot Auth. No public API or MCP server exists, so nothing is published.
