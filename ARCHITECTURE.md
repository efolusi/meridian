# Architecture

How Meridian's pieces fit together, what is generated versus authored, and the rules that keep the repository coherent. Read this before moving, renaming, or adding files.

## The shape, and why

```
meridian/
├── styles.css · tokens/ · assets/       # system core — the vendoring API
├── _ds_bundle.js · _ds_manifest.json    # compiler output (generated, committed)
├── registry.json · _adherence.oxlintrc.json · thumbnail.html · index.html
├── components/<group>/                  # the library: lift code from here
├── blocks/                              # pre-composed sections: paste from here
├── showcases/<app>/                     # example apps: see the system in use
├── starters/<journey>/                  # copyable journeys: start a surface here
├── site/                                # the docs website: consumes all of the above
├── packages/{tokens,icons,guard,cli}/    # standalone source workspaces
├── mcp/                                 # independently versioned server workspace
├── guidelines/ · skills/ · scripts/
└── governance docs (README, STYLEGUIDE, CONTRIBUTING, …)
```

Three principles produced this layout:

1. **The root is a contract.** `styles.css`, `tokens/`, and `assets/` are what consumers link when they vendor the folder, and the compiled artifacts (`_ds_bundle.js`, `_ds_manifest.json`, `registry.json`, `_adherence.oxlintrc.json`, `thumbnail.html`) sit beside them. `registry.json` is the source catalog used by compatible registry clients; `site/registry.json` is its byte-identical hosted discovery copy. Consumers, the CDN, and `Icon`'s asset resolution all depend on these paths. They never move.
2. **Shallow beats deep.** Pages resolve the root by counted `../` segments, so every authored page lives at most two directories down. Depth is a bug factory here; keep it flat.
3. **The site consumes, it does not own.** Component, block, and example-app source live in their own directories; `site/` renders them. An earlier layout nested source inside the docs app and buried half the repo six levels deep; it was reverted.

## Workspace boundaries

The private root package orchestrates builds and verification. npm workspaces
cover `packages/*` and `mcp/`: the publicly released tokens, icons, Guard, and CLI packages follow the Meridian release
version, while the server workspace versions independently. Their source
workspace manifests are private so an accidental root-level publish cannot ship
an incomplete package; release builds generate the public package manifests in
`dist/` and `packages/*/dist/`.

The component source intentionally remains at the repository root. That shallow
layout is both a public vendoring contract and the static-site source tree, so
moving it under a package folder would break existing registry files, CDN URLs,
and copied pages. The root is therefore the source workspace for the umbrella
package even though its build output is generated into `dist/`.

`skills/SKILL.md` is Meridian's built-in design-system skill. External design
skills, their lock files, and their runtime metadata do not belong in this
monorepo.

## The pipeline

- Components are plain `.jsx` files styling against semantic tokens only. Each calls `injectEfCss(id, css)` (from `components/runtime/runtime.jsx`: the runtime folder holds the shared helpers) and is compiled by **`scripts/build_bundle.mjs`** into `_ds_bundle.js`, which attaches every export to `window.EfolusiDesignSystem_4ffc3d`. Run `npm install` once, then `node scripts/build_bundle.mjs`.
- **`scripts/build_npm.mjs`** compiles the same sources into the npm package in `dist/` (not committed): one ES module per component with the runtime CSS injection stripped, and the CSS as static files instead. `styles.css` carries every component (`components.css`); `base.css` is the root `styles.css` alone (tokens, fonts, base layer); `tokens.css` leaves out the base layer; `<group>/<Name>.css` is one component, importing the CSS of the components it draws (`scripts/component_css.mjs`). Each icon is a module, `icons/<name>.js` (`scripts/icon_glyphs.mjs`). Components import the glyphs they draw from `components/runtime/glyphs.jsx`, and this build turns each import into the module of that icon. The npm Icon (`scripts/npm/Icon.js`) draws a glyph, or a name only under `IconNames` (`scripts/npm/IconNames.js`, the whole map); it throws on any other name while rendering on the server and in development. The CDN bundle keeps runtime injection and draws a name by fetching it. `lang.js` (`scripts/npm/lang.js`, `@efolusi/meridian/lang`) is the language choice for site middleware, with no React. `agent.js` (`scripts/npm/agent.js`, `@efolusi/meridian/agent`) builds what a site serves to AI agents, with no React.
- Pages load `react`, `react-dom`, and the bundle, then read components off that namespace. `.dc.html` pages additionally use the `x-dc` runtime in `support.js`.
- `Icon` fetches `assets/icons/<name>.svg` relative to the **bundle script's URL**, not the page URL. Root placement of `_ds_bundle.js` is therefore load-bearing.
- React, ReactDOM and Babel come from copies in `site/vendor/`, at the versions pinned in `support.js` (`scripts/vendor_scripts.mjs`, licences in `THIRD_PARTY_NOTICES.md`). The smoke page, the showcases, the component cards and the guideline pages load these copies by path, with the file's sha384. The copyable blocks and starters, and `support.js` itself, keep the pinned CDN URLs, because a consumer copies them without this repo. The browser checks serve those URLs from the copies and refuse any CDN script without one, so CI never waits on a CDN. `scripts/check_cdn_sri.mjs` fails when a copy is missing or its bytes differ from the pin.
- Each starter (and `site/`) carries its own `ds-base.js` (one `base` line pointing at the root) and a copy of `support.js`, so a copied folder works standalone. The copies must stay byte-identical; `scripts/check_runtime_copies.py` enforces that. A patch on this generated file is listed in `site/support-patches.md` and applied to every copy at once.

## Generated versus authored

| Path | Written by | Committed because |
|---|---|---|
| `_ds_bundle.js` | `scripts/build_bundle.mjs` | zero-build distribution: pages run from it directly |
| `scripts/size_budget.json` | `scripts/check_size.mjs --update` | the recorded size of the bundle and the packages, which the size gate compares with |
| `components/runtime/glyphs.jsx` | `scripts/icon_glyphs.mjs` | the glyphs the components draw, as values: the CDN bundle and the copy-in registry take it as it is |
| `registry.json`, `site/registry.json`, `site/registry` | `scripts/build_registry.py` | open-schema registry items; any static host can serve them |
| `registry/icons/_svg.js`, `registry/tokens/fonts.css`, `registry/components.css` | `scripts/build_registry.py` | the files registry items install that have no source of their own shape |
| `site/registry.js` | `scripts/build_docs_registry.mjs` | the docs catalogue: props from each `.d.ts`, descriptions kept from the last run |
| `_adherence.oxlintrc.json` | `scripts/build_adherence_rules.mjs`, its inventories by `scripts/sync_manifest.py` | token/prop adherence rules for linting; its public-component inventory is checked against the manifest |
| `site/interfaces.json` | `scripts/build_interfaces.py` | the object shapes the docs show under a component's props |
| `tailwind.preset.js` | `scripts/build_tokens.py` | the Tailwind preset, read from `tokens/` |
| `llms-full.txt` | `scripts/build_llms.py` | the whole system in one file for AI agents |
| `site/nav.json` | `scripts/build_site_nav.mjs` | the page and docs lists of the site search |
| `packages/guard/src/generated/meridian-rules.json` | `scripts/build_guard_rules.mjs` | Guard's component, icon, token, and deprecation contract |
| `site/sizes.json`, `guidelines/bundle-size.md` | `scripts/build_size_table.mjs` | what each component adds to an app |
| `guidelines/tokens.md` | `scripts/build_token_list.mjs` | every token with its light and dark value, from `tokens.json` |
| `browser/theme.js`, `browser/theme.d.ts`, `browser/theme-init.js`, `browser/hashes.json` | `scripts/build_browser.mjs` | plain scripts for sites without React |
| `_ds_manifest.json` | `scripts/sync_manifest.py` (`version`, `components`, `templates`, `cards`, `globalCssPaths`, `tokens`) | machine-readable inventory for tools and agents |

The rows are the list `GENERATED_PATHS` in `scripts/check_all.mjs` plus the manifest, which its own gate checks; `tests/generated-lists.test.mjs` fails when the two differ. `tokens.json` and four files in `tokens/` are not built here: `scripts/sync_tokens.mjs` copies them from design-tokens.

Everything else is authored by hand. Never edit generated files directly — rebuild them. The bundle is reproducible (`node scripts/build_bundle.mjs`), so the "lockstep edit" workaround that this file used to document is retired: there is no longer a situation where a source string must be patched into the artifact by hand.

### The bundle format

The compiler used to live outside this repository, which meant no outside contributor could regenerate `_ds_bundle.js` and CI could only check a hash the artifact reported about itself. `scripts/build_bundle.mjs` now produces it here, and reproduces the historical artifact byte for byte. This is the format, for anyone maintaining or replacing that script.

**File shape.** Line 1 is `/* @ds-bundle: {…} */` carrying `format: 4`, `namespace`, `components` (one entry per exported name, `{name, sourcePath}`, sorted by source path then declaration order), `sourceHashes` (path → first 12 hex of the source's SHA-256, keys sorted by path), `publicHelpers`, `inlinedExternals`, and `unexposedExports`. Then a single IIFE that defines `__ds_ns` (the window global), a private `__ds_scope = {}`, and `__ds_ns.__errors`. Then one unit per source file. Relative imports resolve through `__ds_scope`; the Chart family's bare `recharts` namespace resolves lazily through the optional `window.Recharts` UMD global, while the ESM build retains the real package import. Then an epilogue exposes public components and allowlisted lowercase helpers in declaration order.

**What gets exposed.** A capitalised export from `components/` becomes a public component; a lowercase export is an internal helper and is listed in `unexposedExports` instead, unless it is on the public-helper allowlist (`scripts/public_helpers.mjs`, shared with the npm build). Showcases are not in the bundle: each `showcases/<app>/index.html` loads the bundle and then compiles its own `.jsx` in the browser with Babel standalone. A unit that writes to `window` is a build error, since the namespace is the bundle's only global. Units share `__ds_scope`, so every exported name must be unique across them; the compiler fails the build on a clash.

**Supported module syntax.** Relative imports must be named and unaliased (`import { A, B } from './x.jsx'`, on one line or several); `export function`, `export const`, and `export class` with plain identifiers. Default, namespace, and aliased relative imports, `export { … }` lists, destructured exports, `export default`, and `export *` are build errors, because each of them used to compile cleanly and break only in the browser.

**Unit shape.** Each unit is:

```js
// <repo-relative source path>
try { (() => {
<source compiled with Babel preset "react", imports stripped>
Object.assign(__ds_scope, { <exported names> });
})(); } catch (e) { __ds_ns.__errors.push({ path: "<path>", error: String((e && e.message) || e) }); }
```

Bare imports (`react`) are dropped — React is read off the global. Relative imports are erased and every reference to the imported binding is rewritten to `__ds_scope.<local>` (including JSX identifiers, which become `<__ds_scope.Name>`). A unit that throws is caught and recorded in `__ds_ns.__errors` rather than taking the page down.

**Unit order** is a greedy lexicographic topological sort: repeatedly emit the alphabetically-first file whose relative imports have all been emitted. Today every cross-unit reference resolves inside a function body, so order is not yet load-bearing, but a unit that reads an import at evaluation time (`const MenubarPortal = DropdownMenuPortal`) depends on it, which is why multi-line imports count as edges too.

Two gates protect this. `scripts/check_bundle_hashes.py` is a fast check of the recorded hashes against the sources; `node scripts/build_bundle.mjs --check` is the real one, recompiling from scratch and requiring a byte-identical result. CI runs both.

## The invariants

1. **Bundle lockstep.** Any change to `components/**/*.jsx` requires a matching `_ds_bundle.js` recompile (`node scripts/build_bundle.mjs`). Showcase `.jsx` changes need no recompile; their pages load the source directly. Source-only component edits silently ship stale behaviour; CI blocks them by rebuilding and diffing.
2. **Path depth table.** Root references by location: `blocks/*.html` and `site/*` are one directory down and use `../`; `components/<g>/*.card.html`, `showcases/<p>/*`, and `starters/<j>/*` are two down and use `../../`. When adding a page, copy an existing neighbor and keep its prefix.
3. **Namespace collisions.** Local helpers must never share a name with a DS export (the runtime resolves against the namespace first). See AGENTS.md and STYLEGUIDE.md.
4. **Verification gate.** `site/_smoke.html` must render every registered demo with zero console errors; `scripts/check_contrast.py` and `scripts/check_runtime_copies.py` must pass before any push.
5. **Size budget.** `scripts/size_budget.json` records the size of `_ds_bundle.js` and the npm `dist/`. `scripts/check_size.mjs` allows each one 256 bytes (`TOLERANCE_BYTES`) over its record and fails past that. `scripts/check_entry_size.mjs` holds what one import costs to the same tolerance (`scripts/entry_size_budget.json`): the entries, a page with one component and a page with a Button and three icons, JavaScript and CSS each, and `styles.css`. Growth beyond the tolerance is a decision: run `node scripts/check_size.mjs --update` and commit the new record with the change that caused it.

## Verifying locally

Serve the repo root with any static server and open `index.html` (redirects to `site/DsSite.dc.html`), `site/_smoke.html`, a showcase, and a starter page. There is no build step; if a page is blank, check the browser network tab for a mis-depthed `../` reference first. After editing `_ds_bundle.js`, hard-reload (or `fetch('/_ds_bundle.js', {cache:'reload'})`): browsers heuristically cache the bundle and will happily run stale code while you debug the new code's "failure".
