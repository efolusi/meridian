# Ecosystem

Meridian is the web half of Efolusi's design stack:

| Repo | Job |
|---|---|
| [efolusi/design-tokens](https://github.com/efolusi/design-tokens) | Shared token names and values; exports for web and native |
| [efolusi/meridian](https://github.com/efolusi/meridian) (this repo) | Web: CSS, React, CDN / npm |
| [efolusi/glamor](https://github.com/efolusi/glamor) | Native: SwiftUI tokens and components for Mac, iPhone and iPad |

Root paths in this repo (`styles.css`, `tokens/`, `assets/`, `components/`, `_ds_bundle.js`, and the other vendoring artifacts listed in [ARCHITECTURE.md](../ARCHITECTURE.md)) do not move. `tokens/{colors,typography,spacing,effects}.css` are vendored from `design-tokens` (pin in `tokens/design-tokens.lock.json`). Change tokens there, then run `node scripts/sync_tokens.mjs <tag>`.

## How Meridian consumes design-tokens

The source of truth is `design-tokens`. Every design-tokens tag is re-vendored here and in Glamor to the same tag before either releases ([rule](https://github.com/efolusi/design-tokens/blob/main/docs/consumers.md#releasing-a-new-version)). `scripts/sync_tokens.mjs <tag>` vendors its `tokens.json` and `tokens/web/{colors,typography,spacing,effects}.css` into this repo and pins them in `tokens/design-tokens.lock.json`. `scripts/build_tokens.py` only writes `tailwind.preset.js`.

How it got there:

1. `design-tokens` adopts the DTCG shape Meridian already emits (`$value`, `$type`, aliases as `{group.leaf}`, modes in `$extensions`). It becomes the authored source.
2. Product-only tokens (Komando terminal, ANSI, resource tints) stay in their product, per `design-tokens/docs/consumers.md`.
3. A generator in `design-tokens` writes `tokens/web/*.css` (same file split as here: colors, typography, spacing, effects).
4. Meridian vendors those files into `tokens/` with a sync script, pinned to a `design-tokens` tag. Root paths do not move; the zero-build CDN page keeps working.
5. A check in `npm run check` fails when vendored `tokens/*.css` differs from the pinned export.
