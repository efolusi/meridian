---
name: meridian-design
description: Use this skill to generate well-branded interfaces and assets with Meridian, the Efolusi design system, either for production or throwaway prototypes/mocks/etc. Contains essential design guidelines, colors, type, fonts, assets, and ready-made product screens for prototyping.
user-invocable: true
---

Read the repository README.md (at the repo root, one level up from this skill), then DESIGN.md next to it: the design decisions in one page, with the known gaps. For component facts, prefer generated sources over guessing: `llms-full.txt` (every prompt guide, typed interface and token name in one file), `registry.json`, each component's `.prompt.md` and `.d.ts`, or the `@efolusi/meridian-mcp` server when it is installed.
If creating visual artifacts (slides, mocks, throwaway prototypes, etc), copy assets out and create static HTML files for the user to view. If working on production code, you can copy assets and read the rules here to become an expert in designing with this brand.
If the user invokes this skill without any other guidance, ask them what they want to build or design, ask some questions, and act as an expert designer who outputs HTML artifacts _or_ production code, depending on the need.

Quick orientation:
- `styles.css` imports all tokens (`tokens/*.css`); link it and you have the full system.
- Fonts: Bricolage Grotesque (display), Figtree (UI/body), JetBrains Mono (code). Variable WOFF2 lives in `assets/fonts/`, @font-face in `tokens/fonts.css`.
- For bundler projects the same system installs from npm: `npm install @efolusi/meridian`, then `import '@efolusi/meridian/styles.css'` and import components by name. A page that ships only what it uses imports `base.css`, the CSS file beside each component (`@efolusi/meridian/forms/Button.css`) and its icons as glyphs (`import { checkGlyph } from '@efolusi/meridian/icons/check.js'`); see `guidelines/frameworks.md`.
- Palette: Meridian’s coffee ramp runs cream→latte→caramel→cocoa→espresso (`--brand-50…950`), copper (`--accent`) for primary actions, caramel (`--brand-700`) for links and focus in light and a lighter copper in dark, warm sand neutrals for everything else. Hairline borders, near-zero shadows, no gradient as a surface or a fill.
- Components: React primitives in the 13 groups under `components/`, each with a `.prompt.md` for usage.
- Use cases: the `ai/`, `code/`, `files/`, and `data/` groups exist for richer product surfaces: AI workspaces, infrastructure consoles, file tools, and trading/finance dashboards.
- Icons: the curated Lucide SVGs in `assets/icons/`, 2px stroke, rendered via the Icon component or inlined.
- Full screens to copy from (showcases, plain JSX): `showcases/{console,auth,website,docs,agent,infra,trader,tools}/`; page-shell starter in `starters/app-page/`.
- Voice: sentence case, verbs on buttons, "we/you", no emoji. See `guidelines/brand.md` § Content fundamentals.
- Dark mode: `data-theme="dark"` on any subtree; compact density: `data-density="compact"`. Use semantic tokens only (never raw ramp values) and both themes come free.
- Patterns: `guidelines/forms.md` (validation), `guidelines/accessibility.md` (keyboard map, contrast), `guidelines/governance.md` (versioning, contribution), `guidelines/migration.md` (breaking changes, before and after).
- Starters for new pages (copy the whole folder): `starters/{dashboard,auth-page,marketing-page,docs-page,app-page,ai-workspace,crm,finance-ops,service-desk}/`.
- Pre-composed marketing/app sections in `blocks/` (hero, pricing, FAQ, 404, activity feed); copy and adapt.
