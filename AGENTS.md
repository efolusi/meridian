# Rules for coding agents

Meridian is a design system of React components in plain JSX and CSS. This file holds what an agent gets wrong without being told. Setup, the checks and the component contract are in [CONTRIBUTING.md](CONTRIBUTING.md); names, props, tokens and copy in [STYLEGUIDE.md](STYLEGUIDE.md); how the parts fit in [ARCHITECTURE.md](ARCHITECTURE.md); releases in [RELEASING.md](RELEASING.md). To build with Meridian instead of changing it, read [skills/SKILL.md](skills/SKILL.md).

- Never name a local helper component the same as a design-system export (e.g. `Stat`, `Card`, `Divider`) in showcase screens, blocks, cards, or demos — the page runtime resolves JSX identifiers against the DS namespace first and silently hijacks the local. Prefix locals (`KpiCard`, `AuthDivider`, `SectionRow`).
- All icon references must exist in `assets/icons/` (Lucide, 24×24, stroke 2). Add the SVG before using a new name.
- Component source lives in `components/<group>/`; any `.jsx` change there requires recompiling `_ds_bundle.js` — never ship source-only component edits. Showcase `.jsx` is not bundled; its page compiles it, so no recompile. Read `ARCHITECTURE.md` before moving or renaming anything.
- The docs site lives in `site/`; component demos in `site/examples/<group>.jsx` use `// @demo <Component> <Title>` markers — never put that literal marker in prose comments.
- `tokens/{colors,typography,spacing,effects}.css` are vendored from efolusi/design-tokens. Do not edit them here: change design-tokens, tag it, then `node scripts/sync_tokens.mjs <tag>`.
- **Run `npm run check` before every push.** It runs every generator and gate in `checks.yml` (`publish.yml` calls the same script). `npm run check:fix` regenerates first. The Playwright smoke job is the only thing it does not cover, and it says so.
- `site/_smoke.html` renders every demo; run it after demo changes.
- Site copy: system name is **Meridian** (by Efolusi); footer reads "Built by Efolusi. The source code is available on GitHub. Apache-2.0 licensed."
- Never edit a generated file by hand. The table "Generated versus authored" in `ARCHITECTURE.md` names each one and its script.
- A component ships its `.jsx`, `.d.ts`, `.prompt.md` and a specimen in the group's card; change them together.
- Do not number a comment or a page after a private work list. Say what the code does; `scripts/check_tracker_numbers.mjs` fails on such a number.
