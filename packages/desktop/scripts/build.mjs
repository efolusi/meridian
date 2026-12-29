// Builds the shell's web side into web-dist/, the folder Tauri serves (src-tauri/tauri.conf.json, frontendDist).
// Needs the npm build of Meridian first (node scripts/build_npm.mjs at the repository root): the shell takes its
// tokens, fonts and parts from that build, as a product would from the published package. Everything is bundled;
// nothing loads from a CDN, and the licence of every bundled package ships beside it.
import { build } from 'rolldown';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const root = here('../../../');
const dist = `${root}dist/`;
const out = here('../web-dist/');
const modules = `${root}node_modules/`;
const PAGE = pageHtml();

if (!existsSync(`${dist}styles.css`))
  throw new Error('No Meridian npm build: run `node scripts/build_npm.mjs` at the repository root first.');

rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}licenses`, { recursive: true });

await build({
  input: here('../web/main.jsx'),
  resolve: { alias: { '@efolusi/meridian': dist.slice(0, -1) } },
  transform: { define: { 'process.env.NODE_ENV': '"production"' }, jsx: { runtime: 'automatic' } },
  output: { file: `${out}main.js`, format: 'esm', minify: true },
  // Meridian's parts start with 'use client' for server-rendering frameworks; a desktop bundle has no server.
  onLog: (level, log, next) => log.code !== 'MODULE_LEVEL_DIRECTIVE' && next(level, log),
});

for (const f of ['styles.css', 'components.css', 'tokens', 'assets/fonts'])
  cpSync(`${dist}${f}`, `${out}${f}`, { recursive: true });
cpSync(here('../web/shell.css'), `${out}shell.css`);
// The page is written here, not kept as a source file: its links resolve only inside web-dist/.
writeFileSync(`${out}index.html`, PAGE);
cpSync(`${modules}@xterm/xterm/css/xterm.css`, `${out}xterm.css`);
const licenses = {
  'meridian.txt': `${dist}LICENSE`,
  'xterm.txt': `${modules}@xterm/xterm/LICENSE`,
  'xterm-addon-fit.txt': `${modules}@xterm/addon-fit/LICENSE`,
  'react.txt': `${modules}react/LICENSE`,
  'react-dom.txt': `${modules}react-dom/LICENSE`,
};
for (const [name, from] of Object.entries(licenses)) cpSync(from, `${out}licenses/${name}`);
console.log(`web-dist/: built from ${dist}`);

function pageHtml() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Meridian desktop shell</title>
<link rel="stylesheet" href="./styles.css">
<link rel="stylesheet" href="./xterm.css">
<link rel="stylesheet" href="./shell.css">
<script type="module" src="./main.js"></script>
</head>
<body>
<div id="root"></div>
</body>
</html>
`;
}
