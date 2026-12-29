# @efolusi/meridian-desktop

The shared desktop shell for Meridian products on Linux and Windows: a [Tauri 2](https://tauri.app) window that shows Meridian's tokens and parts, with a sidebar, a content area, a theme switch and a guarded terminal view. On macOS the products use Glamor (SwiftUI); there this shell is a development and test seat only.

Workspace source, not published. It is built from the same repository as `@efolusi/meridian`.

## What is in it

| Path | What |
|---|---|
| `web/main.jsx` | The shell: `SideNav`, a header with `SegmentedControl` for the theme (light, dark, system), the terminal view |
| `web/terminal.js` | `createTerminal()`: xterm.js with the guard settings |
| `web/shell.css` | Layout only; every value is a Meridian token |
| `scripts/build.mjs` | Writes `web-dist/`: the page, the bundle, the CSS and fonts from the npm build in `../../dist/`, and the licences |
| `scripts/selftest.mjs` | Starts the built shell and checks its first frame |
| `src-tauri/` | The Rust side: one command, `shell_ready`, and no plugin |

## Pinned versions

| Part | Version | Published |
|---|---|---|
| Rust toolchain (`src-tauri/rust-toolchain.toml`) | 1.99.1 | 2026-10-15 |
| `tauri` crate | =2.13.1 | 2026-12-12 |
| `tauri-build` crate | =2.8.1 | 2026-12-12 |
| `@xterm/xterm` | 6.0.0 | 2025-12-22 |
| `@xterm/addon-fit` | 0.11.0 | 2025-12-22 |

The crates' full tree is in `src-tauri/Cargo.lock`; the npm packages are in the root `package-lock.json`. A bump is its own change, at least 14 days after the release.

## The terminal guard

`createTerminal({ inputFilter, send, onBlocked, theme })` returns `{ term, fit }`.

- **Addons:** `@xterm/addon-fit` only. The image, web-links, clipboard and other addons are not loaded. A new addon is a review decision: add it to `TERMINAL_ADDONS` and to this table.
- **No link opening:** OSC 8 hyperlinks are swallowed and the link handler does nothing.
- **No clipboard write by a program:** OSC 52 is swallowed.
- **No image protocols:** sixel (DCS `q`) and the iTerm2 file protocol (OSC 1337) are swallowed; kitty graphics need the image addon, which is not loaded.
- **No colour queries:** OSC 4, 10, 11 and 12 with `?` are swallowed, so a program cannot read the theme colours. Setting a colour still works.
- **Input filter:** every chunk typed or pasted goes through `inputFilter(data)` first. It returns the text to send, or `null` to drop it. There is no pass-through default: `createTerminal` throws without one.
- **Terminal replies go through the filter too:** xterm answers some queries itself (device attributes, cursor position, DECRQSS). Its public API sends those answers through the same event as typing and does not mark them, so the filter sees them as input. A filter must let them pass, or programs that ask (a shell prompt, an editor) wait for an answer.
- **Bundled:** xterm.js is in `web-dist/main.js` and `web-dist/xterm.css`; nothing loads from a CDN. The CSP allows only `'self'`. Licences ship in `web-dist/licenses/`.

`tests/desktop-terminal.test.jsx` pins each rule.

Tauri's `freezePrototype` is off. xterm.js 6.0.0 sets `toString` on a plain object (its key-code helpers), and that throws once `Object.prototype` is frozen. The page then stays blank. The CSP stays strict: only `'self'` scripts, no `eval`, no remote origin.

`withGlobalTauri` is on, so the IPC object sits on `window` for the one `shell_ready` call. The window has no permission and loads only its own scripts, so the reach is small. A later slice imports `invoke` from `@tauri-apps/api/core` into the bundle and turns the global off; that adds a dependency, so it waits for its own change.

## Build and check

```sh
node scripts/build_npm.mjs                      # at the repository root: Meridian's npm build
node packages/desktop/scripts/build.mjs         # web-dist/
cd packages/desktop/src-tauri && cargo build    # the shell, debug
node ../scripts/selftest.mjs                    # opens the window for a few seconds
npx vitest run tests/desktop-terminal.test.jsx  # at the root: the guard
```

The self test prints `selftest passed: {...}` when the first frame has a resolved token, the `SideNav`, the `SegmentedControl`, the terminal view and a theme.

## Use it in a product

Komando and Zoyya take the shell as their Linux and Windows app:

1. Copy `packages/desktop/` into the product's app repository (until the shell is a published crate and package), and set `productName`, `identifier` and the window title in `src-tauri/tauri.conf.json`.
2. Replace `PLACES` in `web/main.jsx` with the product's places, the same five Glamor shows on the Mac.
3. Give `createTerminal` the product's `inputFilter` and a `send` that writes to the product's shell. Komando's filter is where a typed secret or a forbidden command is stopped before it reaches the shell.
4. Add product commands to `src-tauri/src/main.rs` and only the plugin permissions they need to `src-tauri/capabilities/main.json`. It starts empty.

The local shell behind the terminal (a PTY on Linux, ConPTY on Windows) is the next slice; until then the terminal echoes what is typed.
